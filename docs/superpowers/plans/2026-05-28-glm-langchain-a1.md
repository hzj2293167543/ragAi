# GLM LangChain A1 接入 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在不改变前端与 API 契约的前提下，将后端 `AskService` 的 mock 回答替换为基于 LangChain 调用 GLM 的真实回答，并在失败时自动回退 mock。

**Architecture:** 在 `apps/api` 新增 `LlmAnswerService` 作为单一 LLM 适配层，`AskService` 继续负责检索编排与返回结构。LLM 配置全部由环境变量驱动，不允许硬编码密钥；当 LLM 调用超时/异常时，`AskService` 回退到当前规则答案，保证演示稳定。

**Tech Stack:** NestJS, TypeScript, LangChain (`@langchain/openai`), Vitest, supertest, pnpm

---

### Task 1: 环境配置与依赖准备

**Files:**
- Create: `apps/api/.env.example`
- Modify: `apps/api/package.json`
- Modify: `apps/api/src/main.ts`
- Test: `apps/api/test/app.e2e.spec.ts`（仅确认不被破坏）

- [ ] **Step 1: 添加依赖（先失败验证）**

Run: `pnpm -C apps/api add @langchain/openai`
Expected: 依赖安装成功，`apps/api/package.json` 中出现 `@langchain/openai`

- [ ] **Step 2: 写入环境变量示例文件**

```env
# apps/api/.env.example
LLM_PROVIDER=glm
LLM_MODEL=glm-4-flash
LLM_API_KEY=your_api_key_here
LLM_CHAT_URL=https://open.bigmodel.cn/api/paas/v4/chat/completions
LLM_TIMEOUT_MS=10000
```

- [ ] **Step 3: 在 main.ts 加载 .env**

```ts
// apps/api/src/main.ts
import 'dotenv/config'
import 'reflect-metadata'
```

- [ ] **Step 4: 运行 typecheck 验证当前改动不破坏工程**

Run: `pnpm -C apps/api typecheck`
Expected: PASS（无 TypeScript 报错）

- [ ] **Step 5: 提交（中文格式）**

```bash
git add apps/api/package.json apps/api/.env.example apps/api/src/main.ts
git commit -m "$(cat <<'EOF'
chore: 增加 LLM 环境配置与依赖准备

主要工作：
为接入 GLM 的 LangChain 调用准备依赖和环境变量入口。

小工作：
- 新增 @langchain/openai 依赖
- 新增 apps/api/.env.example
- 在 main.ts 中加载 dotenv 配置
EOF
)"
```

---

### Task 2: 新增 LLM 回答服务（含超时与异常透传）

**Files:**
- Create: `apps/api/src/services/llm-answer.service.ts`
- Modify: `apps/api/src/app.module.ts`
- Create: `apps/api/test/llm-answer.service.spec.ts`
- Test: `apps/api/test/llm-answer.service.spec.ts`

- [ ] **Step 1: 先写失败测试（服务创建与输入输出）**

```ts
// apps/api/test/llm-answer.service.spec.ts
import { describe, expect, it, vi } from 'vitest'
import { LlmAnswerService } from '../src/services/llm-answer.service.js'

describe('LlmAnswerService', () => {
  it('returns answer text from llm client', async () => {
    const service = new LlmAnswerService({
      invoke: vi.fn().mockResolvedValue({ content: 'LLM回答' })
    } as any)
    const text = await service.generate('问题', [{ title: 'A', snippet: 'B', score: 1, assetId: '1' }])
    expect(text).toBe('LLM回答')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm -C apps/api test -- llm-answer.service.spec.ts`
Expected: FAIL（`LlmAnswerService` 文件不存在）

- [ ] **Step 3: 实现最小 LlmAnswerService**

```ts
// apps/api/src/services/llm-answer.service.ts
import { Injectable } from '@nestjs/common'
import { ChatOpenAI } from '@langchain/openai'
import type { SearchResult } from '../types.js'

@Injectable()
export class LlmAnswerService {
  private readonly client = new ChatOpenAI({
    model: process.env.LLM_MODEL ?? 'glm-4-flash',
    apiKey: process.env.LLM_API_KEY,
    configuration: {
      baseURL: process.env.LLM_CHAT_URL
    },
    timeout: Number(process.env.LLM_TIMEOUT_MS ?? 10000)
  })

  async generate(query: string, results: SearchResult[]): Promise<string> {
    const context = results
      .map((r, i) => `[${i + 1}] ${r.title} (score:${r.score})\n${r.snippet}`)
      .join('\n\n')
    const prompt = `你是企业知识库助手。仅基于以下检索结果回答。\n问题：${query}\n检索结果：\n${context}`
    const response = await this.client.invoke(prompt)
    return String(response.content ?? '').trim()
  }
}
```

- [ ] **Step 4: 注册 Provider**

```ts
// apps/api/src/app.module.ts
providers: [StorageService, AssetsService, SearchService, AskService, LlmAnswerService]
```

- [ ] **Step 5: 运行测试确认通过**

Run: `pnpm -C apps/api test -- llm-answer.service.spec.ts`
Expected: PASS

- [ ] **Step 6: 提交（中文格式）**

```bash
git add apps/api/src/services/llm-answer.service.ts apps/api/src/app.module.ts apps/api/test/llm-answer.service.spec.ts
git commit -m "$(cat <<'EOF'
feat: 新增 LangChain 的 LLM 回答服务

主要工作：
新增可复用的 LlmAnswerService，负责调用 GLM 生成问答结果。

小工作：
- 新建 llm-answer.service.ts 并封装 ChatOpenAI 调用
- 在 AppModule 中注册 LlmAnswerService
- 增加 llm-answer.service.spec.ts 测试
EOF
)"
```

---

### Task 3: AskService 接入真实 LLM + 失败回退 mock

**Files:**
- Modify: `apps/api/src/services/ask.service.ts`
- Modify: `apps/api/test/app.e2e.spec.ts`
- Create: `apps/api/test/ask.service.spec.ts`
- Test: `apps/api/test/ask.service.spec.ts`

- [ ] **Step 1: 先写 AskService 失败回退测试**

```ts
// apps/api/test/ask.service.spec.ts
import { describe, expect, it, vi } from 'vitest'
import { AskService } from '../src/services/ask.service.js'

describe('AskService fallback', () => {
  it('falls back to mock answer when llm throws', async () => {
    const searchService = { search: vi.fn().mockResolvedValue([{ assetId: '1', title: 'T', snippet: 'S', score: 1 }]) }
    const llmService = { generate: vi.fn().mockRejectedValue(new Error('boom')) }
    const service = new AskService(searchService as any, llmService as any)
    const res = await service.ask('q')
    expect(res.answer).toContain('根据知识库')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm -C apps/api test -- ask.service.spec.ts`
Expected: FAIL（构造参数/逻辑未匹配）

- [ ] **Step 3: 修改 AskService 接入 LLM 与回退**

```ts
// apps/api/src/services/ask.service.ts (核心逻辑示意)
const fallbackAnswer =
  results.length === 0
    ? '未检索到相关知识，请尝试更具体的问题。'
    : `根据知识库，${results.map((item) => item.snippet).join('；').slice(0, 220)}。`

let answer = fallbackAnswer
if (results.length > 0) {
  try {
    const llmText = await this.llmAnswerService.generate(query, results)
    if (llmText) answer = llmText
  } catch (error) {
    this.logger.warn(`LLM 调用失败，已回退 mock：${(error as Error).message}`)
  }
}
```

- [ ] **Step 4: 运行单测与冒烟测试**

Run: `pnpm -C apps/api test`
Expected: PASS（`ask.service.spec.ts` + `app.e2e.spec.ts`）

- [ ] **Step 5: 提交（中文格式）**

```bash
git add apps/api/src/services/ask.service.ts apps/api/test/ask.service.spec.ts apps/api/test/app.e2e.spec.ts
git commit -m "$(cat <<'EOF'
feat: AskService 接入真实 LLM 并支持失败回退

主要工作：
将问答生成切换为优先走 GLM，异常时自动回退到原 mock 逻辑。

小工作：
- AskService 注入 LlmAnswerService
- 增加 LLM 异常回退与告警日志
- 新增 ask.service.spec.ts 覆盖回退场景
EOF
)"
```

---

### Task 4: 文档与验证闭环

**Files:**
- Modify: `README.md`
- Modify: `apps/api/.env.example`
- Test: 根目录脚本（`typecheck/test/spellcheck`）

- [ ] **Step 1: 更新 README 的配置与运行说明**

```md
## 真实 AI 配置（可选）

在 `apps/api/.env` 中配置：
- LLM_MODEL
- LLM_API_KEY
- LLM_CHAT_URL
- LLM_TIMEOUT_MS

当 LLM 调用失败时，系统会自动回退到 mock 回答，不影响 demo 演示。
```

- [ ] **Step 2: 全量验证**

Run: `pnpm typecheck && pnpm test && pnpm spellcheck`
Expected: PASS

- [ ] **Step 3: 提交（中文格式）**

```bash
git add README.md apps/api/.env.example
git commit -m "$(cat <<'EOF'
docs: 补充真实 AI 接入配置与回退说明

主要工作：
补齐 GLM 接入的环境配置文档与运行说明。

小工作：
- README 增加真实 AI 配置章节
- 明确 LLM 失败回退 mock 的行为
- 对齐示例环境变量说明
EOF
)"
```

---

## 计划自检

- **Spec coverage:** 已覆盖 A1 范围（仅替换 AskService 回答生成，不改前端和 API 契约）。
- **Placeholder scan:** 无 TBD/TODO/“后续补充”类占位。
- **Type consistency:** `AskResponse`、`SearchResult`、`AskService.ask` 签名保持一致；新增 `LlmAnswerService.generate(query, results)` 为单一扩展点。

