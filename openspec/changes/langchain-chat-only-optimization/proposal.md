# Proposal: langchain-chat-only-optimization

## Why
- 当前项目已接入 LLM，但 Chat 生成层仍可进一步标准化，提升可维护性与可观测性。
- 你明确要求只优化 Chat API，不扩展 embedding、向量检索或数据库。
- 需要在不影响前端和现有接口契约的前提下迭代。

## What Changes
- 将 `LlmAnswerService` 统一为 LangChain Chat 链式编排（Prompt + Model + Parser）。
- 保留现有检索、引用与 `AskResponse` 返回结构。
- 增加轻量调用追踪（llm 使用、fallback、耗时）并完善测试覆盖。
- 补充配置与文档说明（DeepSeek/GLM 的 baseURL 兼容规则）。

## Success Criteria
- `/ask` 的接口结构与前端调用保持兼容。
- LLM 正常时返回模型答案；异常时稳定 fallback。
- `pnpm typecheck && pnpm test && pnpm spellcheck` 通过。
- README 对 “Chat-only 优化边界” 说明清晰。

## Out of Scope
- embedding 生成与向量检索。
- 向量数据库（pgvector/qdrant）接入。
- 前端页面结构改造。
