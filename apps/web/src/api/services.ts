import { apiClient } from './client'
import type { AskResponse, KnowledgeAsset, SearchResult } from '../types'

export async function getAssets() {
  const { data } = await apiClient.get<KnowledgeAsset[]>('/assets')
  return data
}

export async function createAsset(payload: {
  title: string
  content: string
  tags: string[]
}) {
  const { data } = await apiClient.post<KnowledgeAsset>('/assets', payload)
  return data
}

export async function searchAssets(query: string) {
  const { data } = await apiClient.post<{ results: SearchResult[] }>('/search', { query })
  return data.results
}

export async function askQuestion(query: string) {
  const { data } = await apiClient.post<AskResponse>('/ask', { query })
  return data
}
