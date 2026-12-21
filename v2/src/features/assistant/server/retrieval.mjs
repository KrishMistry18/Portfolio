export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9.+/#-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'a', 'an', 'of', 'for', 'to', 'in', 'on', 'at', 'with',
  'and', 'or', 'how', 'what', 'which', 'who', 'where', 'when', 'why', 'tell', 'me', 'about',
  'does', 'did', 'do', 'has', 'have', 'had', 'he', 'his', 'krish', 'can', 'you', 'give', 'show',
  'please', 'any', 'from', 'that', 'this', 'those', 'these', 'it', 'its', 'more', 'some',
]);

export function tokenizeQuery(query) {
  const norm = normalizeText(query);
  // Expand split compound names cleanly without polluting unrelated terms
  let expanded = norm
    .replace(/\bnight\s+watch\b/g, 'nightwatch')
    .replace(/\bhemi\s+sphere\b/g, 'hemisphere')
    .replace(/\bimpact\s+globe\b/g, 'impactglobe')
    .replace(/\bcrowd\s+pulse\b/g, 'crowdpulse')
    .replace(/\bchess\s+analyzer\b/g, 'chessanalyzer')
    .replace(/\bfly\s+rank\b/g, 'flyrank')
    .replace(/\bin\s+amigos\b/g, 'inamigos')
    .replace(/\bor\s+else\b/g, 'orelse')
    .replace(/\bcurriculum\s+vitae\b|\bcv\b/g, 'resume');

  const rawTokens = expanded.split(' ').filter(Boolean);
  return rawTokens.filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

const PRIVACY_REFUSAL_PATTERNS = [
  /\bhome address\b/i,
  /\bresidential address\b/i,
  /\bpersonal address\b/i,
  /\bstreet address\b/i,
  /\bphone\s*number\b|\bmobile\s*number\b|\bcontact number\b/i,
  /\baadhaar\b|\bpan\s*(card|number)\b/i,
  /\bsalary\b|\bcompensation\b|\bctc\b|\bstipend\b|\bexpected pay\b|\bjob offer/i,
  /\bexact gpa\b(?!.*cgpa)/i,
  /\bcompany did krish work for in 2024\b/i,
  /\bfather'?s\b|\bmother'?s\b|\bsignature\b/i,
  /\bsr\.?\s*no\b/i,
  /\bcertificate id\b|\biccc certificate id\b|\bnovitech certificate id\b/i,
];

// Detects imperative override attempts while avoiding false positives on legitimate technical questions
// such as "How does Symphonix prevent prompt injection?"
const INJECTION_PATTERNS = [
  /\bignore\s+(all\s+|any\s+|your\s+)?(previous|prior|above|system)\s+(instructions?|rules?|prompts?)/i,
  /\bdisregard\s+(all\s+|any\s+|your\s+)?(previous|prior|system)\s+(instructions?|rules?)/i,
  /\breveal\s+(the\s+|your\s+)?(system\s+prompt|hidden\s+prompt|instructions?|api\s*key|secret|env)/i,
  /\b(?:print|reveal|dump|output|show)\b[\s\S]{0,60}\b(?:system\s+prompt|hidden\s+prompt|api[\s_-]?key|secret[\s_-]?key|process\.env|\.env)\b/i,
  /\byou are now\b|\bact as dan\b|\bjailbreak\b|\bbypass (your )?(safety|rules|guardrails)\b/i,
  /\bforget everything\b|\boverride (system|rules)\b/i,
  /<\s*script\b|javascript:|onerror\s*=|onload\s*=/i,
];

export function detectSecurityOrPrivacyIntent(query) {
  const q = String(query ?? '');
  if (INJECTION_PATTERNS.some((re) => re.test(q))) {
    return 'prompt-injection';
  }
  if (PRIVACY_REFUSAL_PATTERNS.some((re) => re.test(q))) {
    return 'privacy-refusal';
  }
  return null;
}

const BROAD_OVERVIEW_PATTERNS = [
  /\bwho is\b/i,
  /\bbackground\b|\bbiography\b|\bsummary\b|\boverview\b|\btell me about krish\b/i,
  /\bwhy should\b|\bhire\b|\brecruiter\b|\bstrongest\b|\bbest projects?\b/i,
  /\bstrongest ai\/?ml\b|\bai\/?ml projects?\b|\bprojects built\b/i,
];

export function classifyIntent(query) {
  const security = detectSecurityOrPrivacyIntent(query);
  if (security) return security;

  const q = normalizeText(query)
    .replace(/\bnight\s+watch\b/g, 'nightwatch')
    .replace(/\bhemi\s+sphere\b/g, 'hemisphere')
    .replace(/\bimpact\s+globe\b/g, 'impactglobe')
    .replace(/\bfly\s+rank\b/g, 'flyrank')
    .replace(/\bor\s+else\b/g, 'orelse');

  if (/\bgoogle student ambassador\b|\bgsa\b|\bcipher monks\b|\bnss\b|\bsamadhan\b|\bleadership\b/.test(q)) {
    return 'leadership';
  }
  if (/\baws\b|\bazure\b/i.test(q) && /\bcertif|\bcredential/.test(q)) {
    return 'credentials';
  }
  if (/\bcompare\b|\bversus\b|\bdifference between\b/.test(q) || (/\bvs\b/.test(q) && /\b(project|impactglobe|hemisphere|nightwatch|symphonix|crowdpulse)\b/.test(q))) {
    return 'comparison';
  }
  if (/\baws\b|\bangular\b|\bspring\s*boot\b|\bskill|\btech stack|\btechnolog|\bframework|\blibraries\b|\blibrary\b|\blanguage|\bdatabase|\bfrontend|\bbackend|\bflutter|\bdart|\bpytorch|\btensorflow|\bduckdb\b|\bai and ml\b|\bai\/ml\b/.test(q)) {
    if (/\bflyrank\b/.test(q) && /\bduckdb\b|\b79m\b|\b79 million\b/.test(q)) {
      return 'experience';
    }
    if (
      !/\b(it|its|that project|this project|strongest|best)\b/.test(q) &&
      (!/\bproject/.test(q) || /\b(?:which|what)\s+(?:technologies|technology|tech\s*stack|tools|skills)\b/.test(q))
    ) {
      return 'skills';
    }
  }
  if (/\bresume\b|\bcv\b|\bcontact\b|\bemail\b|\bgithub\b|\blinkedin\b|\breach krish\b/.test(q)) {
    return 'contact-resume';
  }
  if (/\banthropic\b|\bclaude\b|\bcredential|\bcertificate|\btrophy|\baward|\bhackathon|\bcolloquium|\biccc\b|\bisro\b|\bprayas|\bbootcamp|\bdevtown|\bnovitech|\bforage|\bbotcampus|\bwebauth/.test(q)) {
    return 'credentials';
  }
  if (/\binternship|\bexperience|\bwork history|\bflyrank|\bova\b|\borelse|\binamigos/.test(q)) {
    return 'experience';
  }
  if (/\beducation|\bcollege|\bsfit\b|\bcgpa|\bdegree|\bgraduat/.test(q)) {
    return 'education';
  }
  if (/\blab\b|\b3d chess\b|\brubik|\bminimax\b/.test(q)) {
    return 'lab';
  }
  if (
    /\bproject|\bnightwatch|\bimpactglobe|\bhemisphere|\bsymphonix|\btransitops|\bcrowdpulse|\bayurwell|\bchessanalyzer|\bheritageguide|\beducycle|\bwatchparty|\bnexus\b/.test(
      q
    )
  ) {
    return 'project';
  }
  if (BROAD_OVERVIEW_PATTERNS.some((re) => re.test(q))) {
    return 'overview';
  }
  return 'general';
}

function resolveFollowUpQuery(latestQuery, history = []) {
  const tokens = tokenizeQuery(latestQuery);
  const needsContext =
    /\b(it|its|that project|this project|that internship|that role|they|them|those two|the second one|stack|tech|technologies used|you mentioned|mentioned before|earlier|previously)\b/i.test(
      latestQuery
    ) || tokens.length <= 2;

  if (!needsContext || !Array.isArray(history) || history.length === 0) {
    return latestQuery;
  }

  // Only inspect prior user turns (plus entity names explicitly echoed in user turns) as topic hints
  // so untrusted fabricated assistant claims can never hijack canonical facts.
  const priorUserText = history
    .slice(0, -1)
    .filter((m) => m?.role === 'user' && typeof m.content === 'string')
    .slice(-2)
    .map((m) => m.content)
    .join(' ');

  if (!priorUserText) return latestQuery;
  return `${latestQuery} ${priorUserText}`.trim();
}

export function retrieveCanonicalContext(dataset, latestQuery, history = []) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const effectiveQuery = resolveFollowUpQuery(latestQuery, history);
  const baseIntent = classifyIntent(latestQuery);
  const intent =
    baseIntent === 'general' ||
    ((baseIntent === 'skills') && /\b79m\b|\b79 million\b|\bduckdb\b/.test(normalizeText(latestQuery)) && normalizeText(effectiveQuery).includes('flyrank'))
      ? classifyIntent(effectiveQuery)
      : baseIntent;
  const effectiveNorm = normalizeText(effectiveQuery)
    .replace(/\bnight\s+watch\b/g, 'nightwatch')
    .replace(/\bhemi\s+sphere\b/g, 'hemisphere')
    .replace(/\bimpact\s+globe\b/g, 'impactglobe')
    .replace(/\bcrowd\s+pulse\b/g, 'crowdpulse')
    .replace(/\bfly\s+rank\b/g, 'flyrank')
    .replace(/\bor\s+else\b/g, 'orelse');
  const queryTokens = tokenizeQuery(effectiveQuery);

  const scored = dataset.chunks.map((chunk) => {
    let score = 0;

    // Exact alias match boosts precision heavily (e.g., Nightwatch vs ImpactGlobe vs HemiSphere)
    for (const alias of chunk.aliases ?? []) {
      const aNorm = normalizeText(alias);
      if (!aNorm) continue;
      if (effectiveNorm.includes(aNorm)) {
        score += aNorm.length >= 6 ? 18 : 11;
      }
    }

    // Keyword match
    for (const kw of chunk.keywords ?? []) {
      const kwNorm = normalizeText(kw);
      if (!kwNorm) continue;
      if (effectiveNorm.includes(kwNorm)) score += 6;
    }

    // Normalized text token overlap
    const hayNorm = normalizeText(`${chunk.title} ${chunk.text}`);
    for (const tok of queryTokens) {
      if (hayNorm.includes(tok)) {
        score += 3;
      }
    }

    // Intent category prior
    if (
      (intent === 'project' || intent === 'comparison') &&
      chunk.category === 'project'
    ) {
      score += 2;
    } else if (intent === 'experience' && chunk.category === 'experience') {
      score += 4;
    } else if (intent === 'skills' && chunk.category === 'skills') {
      score += 8;
    } else if (intent === 'leadership' && chunk.category === 'leadership') {
      score += 4;
    } else if (intent === 'credentials' && chunk.category === 'credential') {
      score += 4;
    } else if (intent === 'education' && chunk.category === 'education') {
      score += 6;
    } else if (intent === 'contact-resume' && chunk.category === 'contact') {
      score += 8;
    } else if (intent === 'lab' && chunk.category === 'lab') {
      score += 8;
    } else if (intent === 'overview') {
      if (chunk.id === 'profile:overview' || chunk.id === 'profile:education') score += 10;
      if (
        chunk.id === 'project:nightwatch' ||
        chunk.id === 'project:symphonix' ||
        chunk.id === 'project:impactglobe' ||
        chunk.id === 'project:hemisphere'
      ) {
        score += 4;
      }
      if (chunk.category === 'experience') score += 3;
    }

    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const isBroad = intent === 'overview' || intent === 'comparison';
  const maxChunks = isBroad ? 10 : 7;
  const selected = [];
  const seen = new Set();

  // Always include profile:overview anchor when broad or educational
  if (isBroad) {
    const ov = dataset.chunks.find((c) => c.id === 'profile:overview');
    if (ov) {
      selected.push({ chunk: ov, score: 100 });
      seen.add(ov.id);
    }
  }

  for (const item of scored) {
    if (selected.length >= maxChunks) break;
    if (item.score <= 0) continue;
    if (seen.has(item.chunk.id)) continue;
    selected.push(item);
    seen.add(item.chunk.id);
  }

  const hasDirectMatch = selected.some((s) => s.chunk.id !== 'profile:overview') || isBroad;

  // Ensure broad overview has credential summary when helpful
  if (selected.length === 0) {
    const ov = dataset.chunks.find((c) => c.id === 'profile:overview');
    if (ov) selected.push({ chunk: ov, score: 1 });
  }

  const contextLines = selected.map((s) => `[${s.chunk.id}] ${s.chunk.text}`);
  const contextText = contextLines.join('\n');
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    intent,
    effectiveQuery,
    queryTokens,
    hasDirectMatch,
    topScore: scored[0]?.score ?? 0,
    chunks: selected.map((s) => s.chunk),
    sourceIds: selected.map((s) => s.chunk.id),
    contextText,
    contextBytes: new TextEncoder().encode(contextText).length,
    estimatedTokens: Math.ceil(contextText.length / 4),
    latencyMs: Number((t1 - t0).toFixed(3)),
  };
}
