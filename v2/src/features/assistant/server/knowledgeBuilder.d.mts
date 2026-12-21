export interface AssistantSourceRecord {
  id: string;
  title: string;
  entityType: string;
  href: string;
  supportingFacts: string[];
}

export interface AssistantKnowledgeChunk {
  id: string;
  category: string;
  title: string;
  aliases: string[];
  keywords: string[];
  text: string;
  facts?: Record<string, unknown>;
}

export interface AssistantKnowledgeDataset {
  schemaVersion: string;
  counts: Record<string, number>;
  sourceRegistry: Record<string, AssistantSourceRecord>;
  chunks: AssistantKnowledgeChunk[];
}

export function buildAssistantKnowledgeDataset(
  publicProfile: unknown,
  publicCredentials?: readonly unknown[]
): AssistantKnowledgeDataset;

export function loadSanitizedAssistantKnowledge(repoRoot?: string): AssistantKnowledgeDataset;
