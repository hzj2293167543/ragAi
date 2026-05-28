import { describe, expect, it, vi } from "vitest";

import type { AssetsService } from "../src/services/assets.service.js";
import { SearchService } from "../src/services/search.service.js";

const seedAssets = [
  {
    id: "asset-1",
    title: "AIOS 平台介绍",
    content:
      "AIOS 是一个面向企业的智能体操作平台，支持知识库、工具调用、工作流编排和多智能体协作。",
    tags: ["aios", "平台", "智能体"],
    createdAt: "2026-05-28T00:00:00.000Z",
  },
  {
    id: "asset-2",
    title: "数字资产知识库",
    content:
      "数字资产知识库用于沉淀企业文档、业务流程、销售资料、客户案例和产品说明，并支持智能检索和问答。",
    tags: ["知识库", "数字资产", "检索"],
    createdAt: "2026-05-28T00:00:00.000Z",
  },
  {
    id: "asset-3",
    title: "Agent 工作流",
    content:
      "Agent 可以通过任务拆解、工具调用、上下文记忆和结果校验完成复杂任务，但需要可观测性和权限控制来保证可靠性。",
    tags: ["agent", "工作流", "可观测性"],
    createdAt: "2026-05-28T00:00:00.000Z",
  },
];

describe("SearchService", () => {
  it("returns matchReasons and matchedTerms for hits", async () => {
    const assetsService = {
      list: vi.fn().mockResolvedValue([seedAssets[0]]),
    };

    const service = new SearchService(assetsService as unknown as AssetsService);
    const results = await service.search("AIOS 能力");

    expect(results.length).toBeGreaterThan(0);
    expect(results[0]?.matchReasons.length).toBeGreaterThan(0);
    expect(results[0]?.matchedTerms.length).toBeGreaterThan(0);
  });

  it("matches chinese definition question via suffix strip and bidirectional title", async () => {
    const assetsService = {
      list: vi.fn().mockResolvedValue(seedAssets),
    };

    const service = new SearchService(assetsService as unknown as AssetsService);
    const results = await service.search("数字资产知识库是什么");

    expect(results[0]?.assetId).toBe("asset-2");
    expect(results[0]?.matchReasons).toContain("title");
  });

  it("returns empty for unrelated query", async () => {
    const assetsService = {
      list: vi.fn().mockResolvedValue(seedAssets),
    };

    const service = new SearchService(assetsService as unknown as AssetsService);
    const results = await service.search("xyzabc 完全不相关");

    expect(results).toHaveLength(0);
  });
});
