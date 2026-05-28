import { describe, expect, it, vi } from "vitest";

import { AskService } from "../src/services/ask.service.js";
import type { LlmAnswerService } from "../src/services/llm-answer.service.js";
import type { SearchService } from "../src/services/search.service.js";

describe("AskService", () => {
  it("falls back to mock answer when llm throws", async () => {
    const searchService = {
      search: vi.fn().mockResolvedValue([
        {
          assetId: "asset-1",
          title: "标题",
          snippet: "这是片段",
          score: 1,
        },
      ]),
    };
    const llmAnswerService = {
      generate: vi.fn().mockRejectedValue(new Error("timeout")),
    };

    const service = new AskService(
      searchService as unknown as SearchService,
      llmAnswerService as unknown as LlmAnswerService,
    );
    const response = await service.ask("测试问题");
    expect(response.answer).toContain("根据知识库");
    expect(response.citations.length).toBe(1);
    expect(response.traceMeta?.fallbackUsed).toBe(true);
    expect(response.traceMeta?.fallbackReason).toContain("timeout");
  });
});
