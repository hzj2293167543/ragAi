# Proposal: integrate-glm-langchain-a1

## Why
- 当前 `AskService` 使用规则拼接的 mock 答案，无法体现真实 LLM 能力。
- 需要在不改前端与 API 契约的前提下接入真实 AI，提升演示说服力。
- 需保持 demo 稳定：外部 LLM 失败时仍可用。

## What Changes
- 新增 LangChain + GLM 的回答服务层（`LlmAnswerService`）。
- `AskService` 从“纯 mock”改为“优先 LLM，失败回退 mock”。
- 增加环境变量配置入口（不写死 key）。
- 增加对应单测与文档说明。

## Success Criteria
- `POST /ask` 返回结构不变。
- LLM 正常时返回真实模型答案。
- LLM 失败时自动回退 mock，接口不报 500。
- `pnpm typecheck && pnpm test && pnpm spellcheck` 通过。

## Out of Scope
- 接入 web_search。
- 多模型路由与策略切换。
- 前端 UI 结构改造。
