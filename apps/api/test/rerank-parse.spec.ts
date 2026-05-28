import { describe, expect, it } from "vitest";

import { parseRerankScores } from "../src/utils/rerank-parse.js";

describe("parseRerankScores", () => {
  it("parses json array", () => {
    const raw = `[{"assetId":"asset-2","score":9},{"assetId":"asset-1","score":3}]`;
    const map = parseRerankScores(raw, ["asset-1", "asset-2"]);
    expect(map.get("asset-2")).toBe(9);
    expect(map.get("asset-1")).toBe(3);
  });

  it("parses markdown wrapped json and index based rows", () => {
    const raw = '```json\n[{"index":1,"score":9.5},{"index":2,"score":2}]\n```';
    const map = parseRerankScores(raw, ["asset-2", "asset-1"]);
    expect(map.get("asset-2")).toBe(9.5);
    expect(map.get("asset-1")).toBe(2);
  });
});
