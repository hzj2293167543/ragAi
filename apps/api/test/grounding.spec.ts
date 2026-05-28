import { describe, expect, it } from "vitest";

import { checkGrounding } from "../src/utils/grounding.js";

describe("checkGrounding", () => {
  it("marks grounded when phrases appear in evidence", () => {
    const result = checkGrounding("支持知识库与工作流编排", [
      "支持知识库与工作流编排的多智能体能力",
    ]);
    expect(result.isGrounded).toBe(true);
    expect(result.warnings).toHaveLength(0);
  });

  it("allows paraphrased answers when core retrieval terms align", () => {
    const result = checkGrounding(
      "根据检索结果，Agent 是指能够通过任务拆解、工具调用、上下文记忆和结果校验等方式来完成复杂任务的智能体。为了保证其可靠性，Agent 的工作流还需要具备可观测性和权限控制。",
      [
        "Agent 工作流 Agent 可以通过任务拆解、工具调用、上下文记忆和结果校验完成复杂任务，但需要可观测性和权限控制来保证可靠性",
      ],
      ["agent", "任务拆解", "工具调用", "可观测性", "权限控制"],
    );
    expect(result.isGrounded).toBe(true);
    expect(result.warnings).toHaveLength(0);
  });

  it("warns when evidence is empty", () => {
    const result = checkGrounding("任意回答", []);
    expect(result.isGrounded).toBe(false);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("warns when answer is clearly off-topic", () => {
    const result = checkGrounding(
      "今天天气晴朗适合郊游和野餐",
      ["AIOS 支持知识库与工作流编排"],
      ["aios", "知识库"],
    );
    expect(result.isGrounded).toBe(false);
    expect(result.warnings[0]).toContain("关联较弱");
  });
});
