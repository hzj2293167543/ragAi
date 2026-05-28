export interface KnowledgeAsset {
  id: string
  title: string
  content: string
  tags: string[]
  createdAt: string
}

export interface SearchResult {
  assetId: string
  title: string
  snippet: string
  score: number
}

export interface AskResponse {
  query: string
  results: SearchResult[]
  answer: string
  citations: Array<{ assetId: string; title: string }>
}
