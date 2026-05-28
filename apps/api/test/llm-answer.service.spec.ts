import { beforeEach, describe, expect, it, vi } from "vitest";

import { LlmAnswerService } from "../src/services/llm-answer.service.js";
import type { SearchResult } from "../src/types.js";

describe("LlmAnswerService", () => {
  const sampleResults: SearchResult[] = [
    {
      assetId: "a1",
      title: "测试标题",
      snippet: "测试片段",
      score: 1,
      matchReasons: ["content"],
      matchedTerms: ["测试"],
    },
  ];

  beforeEach(() => {
    process.env.LLM_API_KEY = "test-key";
  });

  it("returns content from llm client", async () => {
    const service = new LlmAnswerService({
      invoke: vi.fn().mockResolvedValue("真实 LLM 回答"),
      stream: async function* () {
        yield "真实 LLM 回答";
      },
    });

    const text = await service.generate("问题", sampleResults);
    expect(text).toBe("真实 LLM 回答");
  });

  it("returns empty string when key missing", async () => {
    process.env.LLM_API_KEY = "";
    const service = new LlmAnswerService({
      invoke: vi.fn().mockResolvedValue("不应被调用"),
      stream: async function* () {},
    });
    const text = await service.generate("问题", sampleResults);
    expect(text).toBe("");
  });

  it("throws when downstream chain fails", async () => {
    const service = new LlmAnswerService({
      invoke: vi.fn().mockRejectedValue(new Error("chain-fail")),
      stream: async function* () {
        yield "";
        throw new Error("chain-fail");
      },
    });
    await expect(service.generate("问题", sampleResults)).rejects.toThrow("chain-fail");
  });
});
