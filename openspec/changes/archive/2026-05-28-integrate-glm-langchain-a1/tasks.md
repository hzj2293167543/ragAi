# Tasks: integrate-glm-langchain-a1

## 1. 环境与依赖
- [x] 增加 `@langchain/openai` 依赖。
- [x] 新增 `apps/api/.env.example`，补充 LLM 配置项。
- [x] 在 `apps/api/src/main.ts` 加载环境变量。

## 2. LLM 服务层
- [x] 新建 `apps/api/src/services/llm-answer.service.ts`。
- [x] 在 `AppModule` 注册 `LlmAnswerService` provider。
- [x] 新增 `llm-answer.service.spec.ts` 单测。

## 3. AskService 接入
- [x] 修改 `AskService`，优先调用 LLM 生成答案。
- [x] 实现异常/超时 fallback 到原 mock 答案。
- [x] 保持返回 `AskResponse` 结构不变。
- [x] 新增 `ask.service.spec.ts` 覆盖 fallback 场景。

## 4. 文档与验证
- [x] 更新 `README.md` 的真实 AI 配置与回退说明。
- [x] 执行 `pnpm typecheck && pnpm test && pnpm spellcheck` 并修复问题。
- [x] 按中文规范提交（标题中文 + 主要工作 + 小工作）。
