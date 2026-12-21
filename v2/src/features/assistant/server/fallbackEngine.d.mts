import type { AssistantKnowledgeDataset } from './knowledgeBuilder';
import type { RetrievalResult } from './retrieval';

export interface FallbackReplyResult {
  reply: string;
  sourceIds: string[];
  securityRefusal?: boolean;
}

export function generateCanonicalFallback(
  dataset: AssistantKnowledgeDataset,
  latestQuery: string,
  retrieval: RetrievalResult,
  history?: readonly { role: string; content: string }[]
): FallbackReplyResult;
