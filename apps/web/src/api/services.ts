import type { AskResponse, KnowledgeAsset, SearchResult } from "../types";
import { apiClient } from "./client";

export async function getAssets() {
  const { data } = await apiClient.get<KnowledgeAsset[]>("/assets");
  return data;
}

export async function createAsset(payload: {
  title: string;
  content: string;
  tags: string[];
}) {
  const { data } = await apiClient.post<KnowledgeAsset>("/assets", payload);
  return data;
}

export async function searchAssets(query: string) {
  const { data } = await apiClient.post<{ results: SearchResult[] }>("/search", { query });
  return data.results;
}

/** RAG 链路含重排 + 生成两次 LLM，整体可能 >10s */
const ASK_TIMEOUT_MS = 60_000;

export async function askQuestion(query: string) {
  const { data } = await apiClient.post<AskResponse>(
    "/ask",
    { query },
    { timeout: ASK_TIMEOUT_MS },
  );
  return data;
}
