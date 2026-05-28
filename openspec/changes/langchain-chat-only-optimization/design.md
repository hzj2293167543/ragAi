# Design: langchain-chat-only-optimization

## Architecture
- `SearchService` 继续负责检索；`AskService` 继续编排与 fallback。
- `LlmAnswerService` 负责 LangChain Chat 调用，采用模板化 Prompt 与统一输出解析。
- 不引入 embedding 与向量库，保持现有数据层不变。

## Data Flow
1. `AskService` 执行本地检索，得到 `results`。
2. 将 `query + results` 传入 `LlmAnswerService.generate()`。
3. `LlmAnswerService` 使用 LangChain Chat 链生成答案文本。
4. 失败时回退 mock 文案并记录 fallback 原因。
5. 返回 `AskResponse`（保留 query/results/answer/citations，并新增可选 `traceMeta`）。

## LangChain Scope
- 使用 `ChatPromptTemplate` 组织系统提示与上下文注入。
- 使用 `ChatOpenAI` 对接供应商兼容 API（GLM/DeepSeek）。
- 使用 `StringOutputParser` 统一返回字符串。

## Error Handling
- 缺失 `LLM_API_KEY`：跳过真实调用，直接 fallback。
- 调用异常/超时：记录 `warn` 并 fallback，不返回 500。
- 记录轻量 trace：`llmUsed`、`fallbackUsed`、`fallbackReason`、`llmLatencyMs`、`promptChars`（日志与响应可选字段）。

## Configuration
- `LLM_MODEL`
- `LLM_API_KEY`
- `LLM_BASE_URL`（推荐）
- `LLM_CHAT_URL`（兼容旧字段）
- `LLM_TIMEOUT_MS`

## Testing
- `LlmAnswerService`：正常返回、缺 key、下游报错。
- `AskService`：fallback 场景与响应结构稳定性。
- API 冒烟：`/ask` 结构兼容性保持。
