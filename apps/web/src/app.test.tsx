import { describe, expect, it } from "vitest";

import { parseTags } from "./utils/parse-tags";

describe("parseTags", () => {
  it("parses comma separated tags", () => {
    expect(parseTags("a, b, ,c")).toEqual(["a", "b", "c"]);
  });
});
