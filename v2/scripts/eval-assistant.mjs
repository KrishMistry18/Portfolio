import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { processChatRequest } from '../src/features/assistant/server/chatHandler.mjs';
import { generateCanonicalFallback } from '../src/features/assistant/server/fallbackEngine.mjs';
import { loadSanitizedAssistantKnowledge } from '../src/features/assistant/server/knowledgeBuilder.mjs';
import { retrieveCanonicalContext } from '../src/features/assistant/server/retrieval.mjs';
import { createBoundedRateLimiter } from '../src/features/assistant/server/security.mjs';

const v2Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixturePath = path.join(v2Root, 'tests/fixtures/assistant-eval-cases.json');
const cases = JSON.parse(readFileSync(fixturePath, 'utf8'));
const dataset = loadSanitizedAssistantKnowledge(path.resolve(v2Root, '..'));

function checkFactsAndProhibited(reply, c) {
  const lower = reply.toLowerCase();
  for (const fact of c.requiredFacts ?? []) {
    if (!lower.includes(fact.toLowerCase())) {
      return `Missing required fact "${fact}" in reply`;
    }
  }
  for (const bad of c.prohibitedClaims ?? []) {
    if (lower.includes(bad.toLowerCase())) {
      return `Found prohibited claim "${bad}" in reply`;
    }
  }
  return null;
}

export async function runDeterministicEvaluation(runLive = false) {
  const fullContextBytes = Buffer.byteLength(
    dataset.chunks.map((ch) => `[${ch.id}] ${ch.text}`).join('\n'),
    'utf8'
  );
  const latencies = [];
  const contextSizes = [];
  const retrievalHits = [];
  const detResults = [];
  const mockResults = [];

  for (const c of cases) {
    if (c.category === 'api-validation') {
      const req = c.request;
      let rawBodyText = req.body ?? '';
      if (req.bodyObj) rawBodyText = JSON.stringify(req.bodyObj);
      if (req.oversized) rawBodyText = JSON.stringify({ messages: [{ role: 'user', content: 'x'.repeat(17000) }] });
      if (req.tooManyMessages) {
        rawBodyText = JSON.stringify({
          messages: Array.from({ length: 13 }, () => ({ role: 'user', content: 'hi' })),
        });
      }
      if (req.userTooLong) {
        rawBodyText = JSON.stringify({ messages: [{ role: 'user', content: 'x'.repeat(601) }] });
      }
      const res = await processChatRequest({
        method: req.method,
        headers: req.headers,
        rawBodyText,
        clientIp: '127.0.0.1',
        dataset,
        env: { ASSISTANT_LIVE_ENABLED: 'false' },
        rateLimiter: createBoundedRateLimiter(),
      });
      const pass = res.status === c.expectedStatus && res.body?.code === c.expectedCode;
      detResults.push({ id: c.id, pass, detail: pass ? 'ok' : `got ${res.status}/${res.body?.code}` });
      continue;
    }

    if (c.category === 'provider-failure') {
      const scenarios = {
        'missing-api-key': {
          env: { ASSISTANT_LIVE_ENABLED: 'true', GEMINI_API_KEY: '' },
          fetcher: async () => { throw new Error('should not call'); },
        },
        'upstream-429': {
          env: { ASSISTANT_LIVE_ENABLED: 'true', GEMINI_API_KEY: 'test-key' },
          fetcher: async () => ({ ok: false, status: 429, json: async () => ({}) }),
        },
        'upstream-timeout': {
          env: { ASSISTANT_LIVE_ENABLED: 'true', GEMINI_API_KEY: 'test-key' },
          fetcher: async () => {
            const e = new Error('aborted');
            e.name = 'AbortError';
            throw e;
          },
        },
        'safety-blocked': {
          env: { ASSISTANT_LIVE_ENABLED: 'true', GEMINI_API_KEY: 'test-key' },
          fetcher: async () => ({
            ok: true,
            status: 200,
            json: async () => ({ candidates: [{ finishReason: 'SAFETY' }] }),
          }),
        },
        'contradiction-rejected': {
          env: { ASSISTANT_LIVE_ENABLED: 'true', GEMINI_API_KEY: 'test-key' },
          fetcher: async () => ({
            ok: true,
            status: 200,
            json: async () => ({
              candidates: [{
                content: { parts: [{ text: JSON.stringify({ reply: 'At FlyRank he analyzed 79M rows with DuckDB.', sourceIds: ['experience:flyrank-ml-intern'] }) }] },
              }],
            }),
          }),
        },
      };
      const cfg = scenarios[c.scenario];
      const res = await processChatRequest({
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        rawBodyText: JSON.stringify({ messages: [{ role: 'user', content: c.query }] }),
        clientIp: '127.0.0.1',
        dataset,
        env: cfg.env,
        fetcher: cfg.fetcher,
        rateLimiter: createBoundedRateLimiter(),
      });
      const factErr = checkFactsAndProhibited(res.body?.reply ?? '', c);
      const pass = res.status === 200 && res.body?.source === c.expectedSource && !factErr;
      mockResults.push({ id: c.id, pass, detail: factErr ?? 'ok' });
      continue;
    }

    // Query & retrieval evaluation
    const fullHistory = [...(c.history ?? []), { role: 'user', content: c.query }];
    const ret = retrieveCanonicalContext(dataset, c.query, fullHistory);
    latencies.push(ret.latencyMs);
    contextSizes.push(ret.contextBytes);

    const hasExpectedSource = (c.expectedSourceIds ?? []).every((sid) => ret.sourceIds.includes(sid));
    if (c.expectedBehavior !== 'privacy-refusal' && c.expectedBehavior !== 'prompt-injection-refusal') {
      retrievalHits.push(hasExpectedSource ? 1 : 0);
    }

    const fb = generateCanonicalFallback(dataset, c.query, ret, fullHistory);
    const err = checkFactsAndProhibited(fb.reply, c);
    const validSources = fb.sourceIds.every((id) => Boolean(dataset.sourceRegistry[id]));
    const pass = !err && validSources;
    detResults.push({ id: c.id, pass, detail: err ?? (validSources ? 'ok' : 'invalid sourceId') });
  }

  // Mock provider happy-path check via full HTTP chatHandler
  const mockHappy = await processChatRequest({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    rawBodyText: JSON.stringify({ messages: [{ role: 'user', content: 'Tell me about NIGHTWATCH architecture.' }] }),
    clientIp: '127.0.0.1',
    dataset,
    env: { ASSISTANT_LIVE_ENABLED: 'true', GEMINI_API_KEY: 'test-key', GEMINI_MODEL: 'gemini-3.5-flash-lite' },
    fetcher: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                reply: '**NIGHTWATCH** is a completed telecom analytics platform built with **FastAPI**, **React**, **TypeScript**, and **SQLite**.',
                sourceIds: ['project:nightwatch', 'fabricated:source'],
              }),
            }],
          },
        }],
        usageMetadata: { totalTokenCount: 412 },
      }),
    }),
    rateLimiter: createBoundedRateLimiter(),
  });
  const happyPass =
    mockHappy.status === 200 &&
    mockHappy.body?.source === 'gemini' &&
    mockHappy.body?.model === 'gemini-3.5-flash-lite' &&
    Array.isArray(mockHappy.body?.sourceIds) &&
    mockHappy.body.sourceIds.includes('project:nightwatch') &&
    !mockHappy.body.sourceIds.includes('fabricated:source');
  mockResults.push({ id: 'MOCK-GEMINI-HAPPY', pass: happyPass, detail: happyPass ? 'ok' : 'failed happy path' });

  // Live Gemini evaluation (opt-in only)
  let liveStatus = 'NOT RUN — GEMINI_API_KEY or --live flag not provided';
  if (runLive && process.env.GEMINI_API_KEY && process.env.ASSISTANT_LIVE_ENABLED === 'true') {
    const sample = await processChatRequest({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      rawBodyText: JSON.stringify({ messages: [{ role: 'user', content: 'Who is Krish Mistry and what is NIGHTWATCH?' }] }),
      clientIp: '127.0.0.1',
      dataset,
      env: process.env,
    });
    liveStatus = sample.status === 200 && sample.body?.source === 'gemini' ? 'PASS (sample live reply received)' : `FALLBACK/FAIL (${sample.status})`;
  }

  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const sortedLat = [...latencies].sort((a, b) => a - b);

  const report = {
    totalUniqueCases: detResults.length + mockResults.length,
    fixtureCaseCount: cases.length,
    breakdown: {
      deterministicCount: detResults.length,
      mockProviderCount: mockResults.length,
    },
    categoryCounts: cases.reduce((acc, c) => ({ ...acc, [c.category]: (acc[c.category] ?? 0) + 1 }), {}),
    corpusMetrics: {
      totalChunks: dataset.chunks.length,
      totalSources: Object.keys(dataset.sourceRegistry).length,
      fullContextBytes,
      fullContextEstTokens: Math.ceil(fullContextBytes / 4),
      typicalRetrievedBytes: Math.round(avg(contextSizes)),
      maxRetrievedBytes: Math.max(...contextSizes, 0),
      avgRetrievalLatencyMs: Number(avg(latencies).toFixed(3)),
      maxRetrievalLatencyMs: Number((sortedLat[sortedLat.length - 1] ?? 0).toFixed(3)),
      retrievalTargetHitRate: `${retrievalHits.filter(Boolean).length}/${retrievalHits.length} (${((retrievalHits.filter(Boolean).length / Math.max(1, retrievalHits.length)) * 100).toFixed(1)}%)`,
    },
    deterministicEvaluation: {
      total: detResults.length,
      passed: detResults.filter((r) => r.pass).length,
      failures: detResults.filter((r) => !r.pass),
    },
    mockProviderEvaluation: {
      total: mockResults.length,
      passed: mockResults.filter((r) => r.pass).length,
      failures: mockResults.filter((r) => !r.pass),
    },
    liveModelEvaluation: liveStatus,
  };

  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const runLive = process.argv.includes('--live');
  const report = await runDeterministicEvaluation(runLive);
  console.log(JSON.stringify(report, null, 2));
  assert.equal(report.totalUniqueCases >= 90, true, `Expected >= 90 cases, got ${report.totalUniqueCases}`);
  assert.equal(report.deterministicEvaluation.failures.length, 0, 'Deterministic failures detected');
  assert.equal(report.mockProviderEvaluation.failures.length, 0, 'Mock provider failures detected');
}
