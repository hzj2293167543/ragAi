# Design: integrate-glm-langchain-a1

## Architecture
- 在 `apps/api` 增加 `LlmAnswerService`，封装 LangChain 调用 GLM。
- `AskService` 保持编排职责：检索 -> 生成答案 -> 返回引用与 trace 数据。
- 所有 LLM 参数通过环境变量读取，不在代码中存放密钥。

## Data Flow
1. `AskService.ask(query)` 获取检索结果（保持现有逻辑）。
2. 若有检索结果，调用 `LlmAnswerService.generate(query, results)`。
3. 若 LLM 成功，使用 LLM 文本作为 `answer`。
4. 若 LLM 超时/异常，记录告警并回退到原 mock 答案。
5. 返回原 `AskResponse` 契约，不改前端调用方式。

## Error Handling
- LLM 调用超时、网络错误、鉴权错误：`warn` 日志 + fallback。
- 当配置缺失时，不中断接口：直接 fallback，并输出可定位日志。
- fallback 文案与当前 mock 策略一致，保证行为可预测。

## Configuration
- `LLM_MODEL`
- `LLM_API_KEY`
- `LLM_CHAT_URL`
- `LLM_TIMEOUT_MS`

## Testing
- `LlmAnswerService` 单测：成功返回文本。
- `AskService` 单测：LLM 异常时 fallback。
- API 冒烟测试继续覆盖 `/ask` 基本行为（结构不变）。
