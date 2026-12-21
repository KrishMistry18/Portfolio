import type { AssistantKnowledgeChunk, AssistantKnowledgeDataset } from './knowledgeBuilder';

export interface RetrievalResult {
  intent: string;
  effectiveQuery: string;
  queryTokens: string[];
  chunks: AssistantKnowledgeChunk[];
  sourceIds: string[];
  contextText: string;
  contextBytes: number;
  estimatedTokens: number;
  latencyMs: number;
}

export function normalizeText(value: string): string;
export function tokenizeQuery(query: string): string[];
export function detectSecurityOrPrivacyIntent(query: string): 'prompt-injection' | 'privacy-refusal' | null;
export function classifyIntent(query: string): string;
export function retrieveCanonicalContext(
  dataset: AssistantKnowledgeDataset,
  latestQuery: string,
  history?: readonly { role: string; content: string }[]
): RetrievalResult;
