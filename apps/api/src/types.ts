export interface KnowledgeAsset {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
}

export interface SearchResult {
  assetId: string;
  title: string;
  snippet: string;
  score: number;
}

export interface ChatTraceMeta {
  llmUsed: boolean;
  fallbackUsed: boolean;
  fallbackReason?: string;
  llmLatencyMs?: number;
  promptChars?: number;
}

export interface AskResponse {
  query: string;
  results: SearchResult[];
  answer: string;
  citations: Array<{ assetId: string; title: string }>;
  traceMeta?: ChatTraceMeta;
}
