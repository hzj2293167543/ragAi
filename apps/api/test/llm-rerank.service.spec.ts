import { ChatPromptTemplate } from "@langchain/core/prompts";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LlmRerankService } from "../src/services/llm-rerank.service.js";
import type { SearchResult } from "../src/types.js";

describe("LlmRerankService", () => {
  it("rerank prompt escapes json braces for langchain template", async () => {
    const prompt = ChatPromptTemplate.fromMessages([
      ["system", '只输出 JSON：[{{"assetId":"id","score":8.5}}]'],
      ["human", "问题：{query}\n候选：{candidates}"],
    ]);
    const messages = await prompt.formatMessages({ query: "test", candidates: "asset-2" });
    expect(messages[0]?.content).toContain('{"assetId":"id","score":8.5}');
  });

  const sampleResults: SearchResult[] = [
    {
      assetId: "asset-2",
      title: "数字资产知识库",
      snippet: "用于沉淀企业文档",
      score: 3,
      matchReasons: ["title"],
      matchedTerms: ["数字资产"],
    },
    {
      assetId: "asset-1",
      title: "AIOS 平台介绍",
      snippet: "支持知识库",
      score: 6,
      matchReasons: ["title"],
      matchedTerms: ["aios"],
    },
  ];

  beforeEach(() => {
    process.env.LLM_API_KEY = "test-key";
  });

  it("reranks by llm scores", async () => {
    const service = new LlmRerankService({
      invoke: vi.fn().mockResolvedValue(
        JSON.stringify([
          { assetId: "asset-2", score: 9.5 },
          { assetId: "asset-1", score: 4 },
        ]),
      ),
    });

    const { results, meta } = await service.rerank("数字资产知识库是什么", sampleResults);
    expect(meta.used).toBe(true);
    expect(results[0]?.assetId).toBe("asset-2");
    expect(results[0]?.rerankScore).toBe(9.5);
  });

  it("falls back to retrieval order when key missing", async () => {
    process.env.LLM_API_KEY = "";
    const service = new LlmRerankService({
      invoke: vi.fn(),
    });
    const { results, meta } = await service.rerank("test", sampleResults);
    expect(meta.fallbackUsed).toBe(true);
    expect(results[0]?.rerankScore).toBe(sampleResults[0]?.score);
  });
});
