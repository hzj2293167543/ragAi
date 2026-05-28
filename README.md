# 知识资产问答工作台（Demo）

基于 React 19 + NestJS 的本地原型，用于演示简化 RAG 链路：

- 资产列表
- 新增资产
- 检索 Top3
- 问答与引用
- Agent Trace

## 技术选型

- 前端：React 19 + TypeScript + Vite + axios + TailwindCSS + shadcn/ui（最小接入）
- 后端：NestJS + DTO 校验（class-validator）
- 存储：JSON mock 文件（`apps/api/data/assets.json`）
- 质量：Biome + cspell + Husky + lint-staged + commitlint + commitizen
- 测试：Vitest + supertest
- 包管理与版本：pnpm + Volta

## 目录结构

```text
apps/
  api/    # NestJS API
  web/    # React 19 Web
```

## 启动方式

```bash
pnpm install
pnpm dev
```

默认端口：

- API: `http://localhost:3000`
- Web: `http://localhost:5173`

## 常用脚本

```bash
pnpm typecheck
pnpm test
pnpm lint
pnpm spellcheck
pnpm commit
```

## 真实 AI 配置（可选）

在 `apps/api/.env` 中配置以下变量：

- `LLM_MODEL`
- `LLM_API_KEY`
- `LLM_BASE_URL`（推荐，填服务根地址）
- `LLM_CHAT_URL`（兼容旧字段）
- `LLM_TIMEOUT_MS`

默认实现使用 LangChain 调用 GLM。若 LLM 调用失败或未配置 key，系统会自动回退到 mock 回答，保证 demo 可用。

本项目当前仅优化 Chat 生成层：保留现有检索、引用逻辑，不引入 embedding、向量库或数据库改造。`/ask` 返回可解释结构：`retrieval`（命中证据）、`grounding`（回答支撑度）、`execution`（LLM/fallback 执行信息）。

DeepSeek 适配示例：

```env
LLM_MODEL=deepseek-chat
LLM_API_KEY=your_deepseek_key
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_TIMEOUT_MS=10000
```

## 技术取舍说明

- 选择 JSON 作为存储：无需注册数据库，便于快速运行与演示。
- 默认以 mock 答案兜底，同时支持可选接入真实 LLM，兼顾演示稳定与能力展示。
- 不引入前端路由与 TanStack Query：降低复杂度，聚焦核心功能闭环。

## RAG 离线评测

在 `apps/api` 下执行：

```bash
pnpm -C apps/api eval:retrieval
pnpm -C apps/api eval:rag
```

`eval:retrieval` 输出检索指标（Top3）：

- `precision@3`：Top3 结果里相关资产占比（宏平均）
- `recall@3`：相关资产被 Top3 召回的比例（宏平均）
- `hit_expectation_accuracy`：是否命中与 `expectHit` 预期一致

`eval:rag` 另外输出：

- `grounding_pass_rate`：回答支撑度校验通过率
- `fallback_rate`：fallback 触发比例

评测样例见 `apps/api/data/eval-qa.json`（含 `expectedAssetIds`）。

检索层已做中文优化：**问句尾缀剥离（是什么/请问等）+ 双向子串（query 含标题/标签）**，规则匹配面向 Demo 可解释性，不替代向量检索。

## RAG 链路（当前）

```text
用户问题
  → 规则检索 Top3（retrieval.score）
  → LLM 重排打分（rerankScore，失败则回退 retrieval 顺序）
  → LLM 生成答案（基于重排后的片段）
  → Grounding 支撑度校验
  → 返回 AskResponse（含 retrieval / rerank / execution / grounding）
```

重排由 `LlmRerankService` 一次调用输出 JSON 分数：`[{"assetId":"...","score":0-10}]`，再按 `rerankScore` 降序供生成与展示。

## UI 完成度说明

- 页面采用三栏信息架构（知识资产 / 问答 / Agent Trace），桌面清晰、窄屏可读。
- 基础交互控件统一为 `shadcn/ui` 最小组件层（button/input/textarea/card/alert/label）。
- 已覆盖关键状态：资产区 `loading/empty`，问答区 `idle/loading/error`，Trace 区 `empty/result`。
- 视觉策略保持干净克制：中性灰阶、轻阴影、统一圆角与间距，补充必要 hover/focus/disabled 反馈。

## 未完成事项

- 尚未接入真实向量数据库与 embedding 管道。
- 尚未加入多租户隔离与权限体系。
- 尚未加入生产部署与 CI 流程。

## 如果继续迭代

- 接入向量检索服务（如 pgvector/ES + embedding）。
- 增加多租户字段 `tenantId` 与隔离策略。
- 将 ask 流程拆分为可观测的步骤事件流（更细粒度 Trace）。

## 题目要求回答

### 1) 你如何设计知识资产的数据结构？

采用统一结构：

```ts
type KnowledgeAsset = {
  id: string
  title: string
  content: string
  tags: string[]
  createdAt: string
}
```

其中 `tags` 用于检索加权，`createdAt` 用于排序和审计。

### 2) 你如何实现检索？

实现了轻量规则检索：

- 归一化：小写 + 去标点
- 分词：按空白切分
- 打分：标题命中 > 标签命中 > 正文命中
- 返回：按分数降序 Top3，附 `snippet` 与 `score`

### 3) 如果要接入真实向量数据库，你会怎么改？

- 增加离线/异步 embedding 写入流程
- `SearchService` 从规则检索替换为向量检索（可混合关键词召回）
- 返回结果仍保持 `SearchResult` 统一结构，前端无感切换

### 4) 如果要支持多租户，你会怎么改？

- 资产模型增加 `tenantId`
- 所有查询默认带租户条件
- 写入时由认证上下文注入租户
- 在存储层或数据库层增加租户隔离约束

### 5) 如果这个系统上线到真实 ToB 场景，你最担心的问题是什么？

- 数据权限与隔离不充分导致越权检索
- 模型幻觉带来的业务风险
- 检索链路可观测性不足导致问题难定位
- 数据质量与文档时效性影响回答可信度
