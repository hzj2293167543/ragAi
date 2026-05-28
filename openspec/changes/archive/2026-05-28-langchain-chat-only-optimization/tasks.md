# Tasks: langchain-chat-only-optimization

## 1. 配置与边界固化
- [x] 更新 `apps/api/.env.example`，明确 `LLM_BASE_URL` 优先规则。
- [x] 更新 `README.md`，写明 Chat-only 优化范围（不做 embedding/向量库）。
- [x] 补充类型定义（trace 元信息）并确认不破坏现有契约。

## 2. LlmAnswerService 的 LangChain 链化
- [x] 将 `LlmAnswerService` 改为 Prompt + ChatModel + OutputParser 结构。
- [x] 保留 baseURL 归一化与 key 缺失处理。
- [x] 新增/完善 `llm-answer.service.spec.ts`。

## 3. AskService 编排与 fallback 稳定性
- [x] 保持检索与引用逻辑不变，仅优化 chat 生成调用路径。
- [x] 增强 fallback 追踪信息（日志或响应扩展）。
- [x] 新增/完善 `ask.service.spec.ts` 覆盖异常路径。

## 4. 验证与收尾
- [x] 执行 `pnpm typecheck && pnpm test && pnpm spellcheck`。
- [x] 若有 active OpenSpec 任务，更新勾选状态。
- [x] 按中文提交规范完成提交。
