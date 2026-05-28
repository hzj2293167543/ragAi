# LangChain Chat-Only 优化 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在保留现有检索与引用链路的前提下，仅用 LangChain 优化 Chat API 生成层，提升提示词可维护性与调用可观测性。

**Architecture:** `SearchService` 继续负责检索；`AskService` 继续负责编排与 fallback；`LlmAnswerService` 改为 LangChain LCEL（`ChatPromptTemplate + ChatOpenAI + StringOutputParser`）实现。返回 `AskResponse` 契约保持不变，前端无需改造。

**Tech Stack:** NestJS, TypeScript, LangChain (`@langchain/openai`), Vitest, supertest, Biome, cspell

---

### Task 1: 固化配置与接口边界（不改业务行为）

**Files:**
- Modify: `apps/api/.env.example`
- Modify: `README.md`
- Modify: `apps/api/src/types.ts`
- Test: `apps/api/test/app.e2e.spec.ts`

- [ ] **Step 1: 明确并补齐环境变量字段说明**

在 `apps/api/.env.example` 中确保存在并注释以下字段：

```env
LLM_MODEL=glm-4-flash
LLM_API_KEY=your_api_key_here
LLM_BASE_URL=https://open.bigmodel.cn/api/paas/v4
LLM_CHAT_URL=
LLM_TIMEOUT_MS=10000
```

- [ ] **Step 2: 在 README 固化“仅 Chat 层优化”约束**

在 `README.md` 的“真实 AI 配置”章节新增说明：

- 保留检索与引用逻辑，不引入 embedding / 向量库
- LangChain 仅用于 Chat API 生成层
- LLM 失败仍 fallback 到 mock

- [ ] **Step 3: 增加最小 Trace 类型（仅 Chat 调用信息）**

在 `apps/api/src/types.ts` 增加：

```ts
export interface ChatTraceMeta {
  llmUsed: boolean
  fallbackUsed: boolean
  fallbackReason?: string
  llmLatencyMs?: number
  promptChars?: number
}
```

不改现有 `AskResponse` 字段，避免前端联调成本。

- [ ] **Step 4: 回归验证**

Run: `pnpm -C apps/api test -- test/app.e2e.spec.ts`  
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add apps/api/.env.example README.md apps/api/src/types.ts
git commit -m "chore: 固化 LangChain Chat 层配置边界" -m "保留现有检索链路并明确 Chat-only 优化约束。"
```

---

### Task 2: 将 LlmAnswerService 改造成 LCEL 链

**Files:**
- Modify: `apps/api/src/services/llm-answer.service.ts`
- Test: `apps/api/test/llm-answer.service.spec.ts`

- [ ] **Step 1: 先写失败测试（验证 prompt 输出和调用路径）**

在 `llm-answer.service.spec.ts` 增加用例：

- 输入 query + results 时能返回字符串
- key 缺失时返回空字符串
- 下游模型抛错时上抛错误（由 AskService 兜底）

- [ ] **Step 2: 运行测试确认有失败用例**

Run: `pnpm -C apps/api test -- test/llm-answer.service.spec.ts`  
Expected: 至少 1 个 FAIL（新用例对应实现未完成）

- [ ] **Step 3: 改造为 LangChain LCEL**

在 `llm-answer.service.ts` 中实现以下结构：

- `ChatPromptTemplate`：系统指令 + 用户问题 + 检索上下文
- `ChatOpenAI`：读取 `LLM_MODEL/API_KEY/BASE_URL/TIMEOUT`
- `StringOutputParser`：统一输出纯文本
- `chain = prompt.pipe(model).pipe(parser)`

并保留：

- `LLM_API_KEY` 缺失直接返回空字符串
- baseURL 归一化（兼容 `LLM_CHAT_URL` 全路径）

- [ ] **Step 4: 运行测试验证通过**

Run: `pnpm -C apps/api test -- test/llm-answer.service.spec.ts`  
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add apps/api/src/services/llm-answer.service.ts apps/api/test/llm-answer.service.spec.ts
git commit -m "feat: 将 LlmAnswerService 升级为 LangChain LCEL 链" -m "使用 PromptTemplate + ChatOpenAI + OutputParser 统一 Chat 调用。"
```

---

### Task 3: AskService 接入轻量 Trace 与稳定 fallback

**Files:**
- Modify: `apps/api/src/services/ask.service.ts`
- Modify: `apps/api/test/ask.service.spec.ts`
- Test: `apps/api/test/ask.service.spec.ts`

- [ ] **Step 1: 增加失败测试（fallback 原因可观测）**

在 `ask.service.spec.ts` 增加：

- LLM 抛错时仍返回 mock 答案
- 返回对象中具备 trace meta（如 `fallbackUsed`）

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm -C apps/api test -- test/ask.service.spec.ts`  
Expected: FAIL（trace 字段尚未接入）

- [ ] **Step 3: 在 AskService 增加调用耗时与 fallback 元信息**

实现规则：

- 调用前记录 `start = Date.now()`
- 成功：`llmUsed=true, fallbackUsed=false, llmLatencyMs`
- 失败：`llmUsed=false, fallbackUsed=true, fallbackReason`
- 无论成功失败，`citations/results` 逻辑不变

如不改 `AskResponse`，可先在日志中输出结构化 trace；如你决定允许扩展响应，再将 `traceMeta` 加入响应。

- [ ] **Step 4: 运行测试**

Run: `pnpm -C apps/api test -- test/ask.service.spec.ts`  
Expected: PASS

- [ ] **Step 5: 提交**

```bash
git add apps/api/src/services/ask.service.ts apps/api/test/ask.service.spec.ts
git commit -m "feat: 增强 AskService 的 fallback 与调用可观测性" -m "在保持接口契约不变下补充 Chat 调用链路追踪信息。"
```

---

### Task 4: 全量验证与 OpenSpec 同步

**Files:**
- Modify: `openspec/changes/<active-change>/tasks.md`（若有 active change）
- Modify: `README.md`（如需补充最终行为说明）

- [ ] **Step 1: 运行全量验证**

Run: `pnpm typecheck && pnpm test && pnpm spellcheck`  
Expected: 全部 PASS

- [ ] **Step 2: 更新 OpenSpec 任务勾选**

将对应 change 的 `tasks.md` 中已完成项改为 `- [x]`，并补一句行为确认：

- 保持检索链路
- LangChain 仅用于 Chat API 生成层
- fallback 生效

- [ ] **Step 3: 最终提交（中文格式）**

```bash
git add .
git commit -m "feat: 完成 LangChain Chat-only 流程优化" -m "在不引入 embedding 与向量库的前提下，完成检索+Chat 生成链路优化与可观测性补强。"
```

---

## 自检

- 覆盖性：已覆盖你确认的约束（只做 Chat API，不做 embedding/vector DB）。
- 风险点：若 `LLM_BASE_URL` 填错，会触发 fallback；需在日志中保留错误摘要便于排查。
- 兼容性：前端不需改接口；已有 `/ask` 调用保持可用。

