export interface KnowledgeAsset {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
}

export type MatchReason = "title" | "tag" | "content";

export interface SearchResult {
  assetId: string;
  title: string;
  snippet: string;
  score: number;
  rerankScore?: number;
  matchReasons: MatchReason[];
  matchedTerms: string[];
}

export interface AskRerank {
  used: boolean;
  fallbackUsed: boolean;
  fallbackReason?: string;
  latencyMs?: number;
}

export interface AskCitation {
  assetId: string;
  title: string;
  snippet: string;
}

export interface AskRetrieval {
  query: string;
  results: SearchResult[];
  hitCount: number;
}

export interface AskGrounding {
  isGrounded: boolean;
  warnings: string[];
  supportedPhrases: string[];
  missingPhrases: string[];
}

export interface AskExecution {
  llmUsed: boolean;
  fallbackUsed: boolean;
  fallbackReason?: string;
  llmLatencyMs?: number;
  promptChars?: number;
}

export interface AskResponse {
  query: string;
  answer: string;
  citations: AskCitation[];
  retrieval: AskRetrieval;
  rerank: AskRerank;
  grounding: AskGrounding;
  execution: AskExecution;
}
