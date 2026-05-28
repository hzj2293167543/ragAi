# Proposal: langchain-chat-only-optimization

## Why
- 当前项目已接入 LLM，但 Chat 生成层仍可进一步标准化，提升可维护性与可观测性。
- 你明确要求只优化 Chat API，不扩展 embedding、向量检索或数据库。
- 需要在不影响前端主要消费逻辑的前提下迭代。

## What Changes
- 将 `LlmAnswerService` 统一为 LangChain Chat 链式编排（Prompt + Model + Parser）。
- 保留现有检索与引用逻辑；`AskResponse` 增加可选 `traceMeta` 扩展字段（向后兼容）。
- 增加轻量调用追踪（llm 使用、fallback、耗时）并完善测试覆盖。
- 补充配置与文档说明（DeepSeek/GLM 的 baseURL 兼容规则）。

## Success Criteria
- `/ask` 原有字段保持不变，新增可选 `traceMeta` 字段用于调试与观测。
- LLM 正常时返回模型答案；异常时稳定 fallback。
- `pnpm typecheck && pnpm test && pnpm spellcheck` 通过。
- README 对 “Chat-only 优化边界” 说明清晰。

## Out of Scope
- embedding 生成与向量检索。
- 向量数据库（pgvector/qdrant）接入。
- 前端页面结构改造。
