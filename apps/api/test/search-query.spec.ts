import { describe, expect, it } from "vitest";

import { buildSearchTerms, stripQuerySuffixes } from "../src/utils/search-query.js";

describe("search-query", () => {
  it("strips common chinese question suffixes", () => {
    expect(stripQuerySuffixes("数字资产知识库是什么？")).toBe("数字资产知识库");
    expect(stripQuerySuffixes("请问 AIOS 是什么")).toBe("aios");
  });

  it("builds terms including stripped subject", () => {
    const terms = buildSearchTerms("数字资产知识库是什么");
    expect(terms).toContain("数字资产知识库");
  });
});
