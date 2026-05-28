import { describe, expect, it } from "vitest";

import { macroAverage, precisionAtK, recallAtK } from "../src/utils/retrieval-metrics.js";

describe("retrieval-metrics", () => {
  it("computes precision@k and recall@k", () => {
    const retrieved = ["asset-2", "asset-1", "asset-3"];
    const relevant = ["asset-2"];

    expect(precisionAtK(retrieved, relevant, 3)).toBeCloseTo(1 / 3);
    expect(recallAtK(retrieved, relevant, 3)).toBe(1);
  });

  it("returns perfect scores for empty relevant and empty retrieved", () => {
    expect(precisionAtK([], [], 3)).toBe(1);
    expect(recallAtK([], [], 3)).toBe(1);
  });

  it("averages macro scores", () => {
    expect(macroAverage([1, 0.5, 0])).toBeCloseTo(0.5);
  });
});
