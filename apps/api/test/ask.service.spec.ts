import { describe, expect, it, vi } from "vitest";

import { AskService } from "../src/services/ask.service.js";
import type { LlmAnswerService } from "../src/services/llm-answer.service.js";
import type { LlmRerankService } from "../src/services/llm-rerank.service.js";
import type { SearchService } from "../src/services/search.service.js";
import type { MatchReason, SearchResult } from "../src/types.js";

const sampleResult: SearchResult = {
  assetId: "asset-1",
  title: "标题",
  snippet: "这是片段",
  score: 1,
  rerankScore: 8,
  matchReasons: ["content"] satisfies MatchReason[],
  matchedTerms: ["测试"],
};

describe("AskService", () => {
  it("falls back to mock answer when llm throws", async () => {
    const searchService = {
      search: vi.fn().mockResolvedValue([{ ...sampleResult, rerankScore: undefined }]),
    };
    const llmRerankService = {
      rerank: vi.fn().mockResolvedValue({
        results: [sampleResult],
        meta: { used: true, fallbackUsed: false },
      }),
    };
    const llmAnswerService = {
      generate: vi.fn().mockRejectedValue(new Error("timeout")),
      generateStream: async function* () {
        yield "";
        throw new Error("timeout");
      },
    };

    const service = new AskService(
      searchService as unknown as SearchService,
      llmRerankService as unknown as LlmRerankService,
      llmAnswerService as unknown as LlmAnswerService,
    );
    const response = await service.ask("测试问题");

    expect(response.answer).toContain("根据知识库");
    expect(response.rerank.used).toBe(true);
    expect(response.execution.fallbackUsed).toBe(true);
  });

  it("returns grounded response when llm succeeds", async () => {
    const searchService = {
      search: vi.fn().mockResolvedValue([sampleResult]),
    };
    const llmRerankService = {
      rerank: vi.fn().mockResolvedValue({
        results: [sampleResult],
        meta: { used: true, fallbackUsed: false },
      }),
    };
    const llmAnswerService = {
      generate: vi.fn().mockResolvedValue("这是片段的详细说明"),
      generateStream: async function* () {
        yield "这是片段的详细说明";
      },
    };

    const service = new AskService(
      searchService as unknown as SearchService,
      llmRerankService as unknown as LlmRerankService,
      llmAnswerService as unknown as LlmAnswerService,
    );
    const response = await service.ask("AIOS 能力");

    expect(response.execution.llmUsed).toBe(true);
    expect(response.grounding.isGrounded).toBe(true);
  });
});
