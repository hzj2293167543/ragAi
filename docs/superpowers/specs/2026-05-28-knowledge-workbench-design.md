# 知识资产问答工作台 — 需求与设计定稿

**日期：** 2026-05-28  
**定位：** 笔试交付（可略超 4 小时）  
**布局：** 单页三栏  
**技术路径：** Vite + React 19 前端 + NestJS 后端

---

## 1. 目标与范围

### 1.1 业务目标

实现可演示的「知识资产 → 检索 Top3 → Agent 回答 + 引用 → Agent Trace」闭环，体现 RAG 链路意识与工程质量。

### 1.2 成功标准

- 8 项题目能力均可操作演示
- Trace 与引用、检索结果**同源同次** `search`
- README 含启动方式、技术取舍、5 道思考题、未完项

### 1.3 非目标（本期）

- 用户登录 / 多租户
- 真实向量数据库、生产级权限
- 资产编辑 / 删除（可选；若不做需在 README 说明）

---

## 2. 需求摘要

### 2.1 功能（P0）

| ID | 功能 | 验收 |
|----|------|------|
| F1 | 知识资产列表 + 3 条种子数据 | 字段符合 `KnowledgeAsset` |
| F2 | 新增资产（Title / Content / Tags） | 提交后列表刷新 |
| F3 | 检索 Top3 | 展示 snippet、score |
| F4 | Agent 问答 | 基于检索生成答案（可 mock） |
| F5 | 引用来源 | 与命中资产标题一致 |
| F6 | Agent Trace | Query / Retrieved / Scores / Final Answer |
| F7 | UI | 清晰三栏；至少部分 Loading / Empty / Error |
| F8 | README | 可运行 + 5 问 + 取舍 |

### 2.2 种子数据

1. **AIOS 平台介绍** — AIOS 是一个面向企业的智能体操作平台，支持知识库、工具调用、工作流编排和多智能体协作。
2. **数字资产知识库** — 数字资产知识库用于沉淀企业文档、业务流程、销售资料、客户案例和产品说明，并支持智能检索和问答。
3. **Agent 工作流** — Agent 可以通过任务拆解、工具调用、上下文记忆和结果校验完成复杂任务，但需要可观测性和权限控制来保证可靠性。

---

## 3. 架构

### 3.1 总体结构

```
ragAidemo/
├── apps/
│   ├── api/          # NestJS
│   └── web/          # Vite + React + TS + Tailwind (+ shadcn/ui)
├── docs/
└── README.md         # 根目录：一键启动说明
```

- **前后端分离**：Web 通过 `VITE_API_BASE_URL` 调用 API（开发环境 Vite proxy 至 `http://localhost:3000`）。
- **共享类型（可选）**：首期可在 `apps/api` 与 `apps/web` 各维护一份相同 interface，避免 monorepo 工具链耗时；有余力再抽 `packages/shared-types`。

### 3.2 NestJS 模块划分

| 模块 | 职责 |
|------|------|
| `AssetsModule` | CRUD（本期：List + Create） |
| `SearchModule` | `search(query) → SearchResult[]`（Top 3） |
| `AskModule` | 编排：search → generateAnswer → 返回 trace 载荷 |
| `StorageModule` | 持久化（见 §3.4，已选 JSON mock 文件） |

### 3.3 API 契约

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/assets` | 列表，按 `createdAt` 降序 |
| `POST` | `/assets` | 新增 `{ title, content, tags: string[] }` |
| `POST` | `/search` | `{ query }` → `{ results: SearchResult[] }` |
| `POST` | `/ask` | `{ query }` → 见下 |

**`POST /ask` 响应：**

```typescript
type AskResponse = {
  query: string;
  results: SearchResult[];
  answer: string;
  citations: { assetId: string; title: string }[];
};
```

前端将 `AskResponse` 映射到右栏 Trace（Query / Retrieved / Scores / Final Answer）。

### 3.4 存储（已确定：JSON mock 文件）

| 方案 | 说明 | 备注 |
|------|------|------|
| **JSON 文件（本期采用）** | `data/assets.json` 读写，启动时写入种子数据（若文件不存在） | 无需注册数据库，运行最方便 |
| SQLite（后续可选） | 后续可替换 `StorageModule` 实现 | 放在 README 演进方案 |

### 3.5 检索与回答（后端实现）

**检索（P0）：**

- 归一化 `title + content + tags`
- 简单分词 / 空格切分 query
- 打分：标题命中加权 > 正文词频 > tags
- 返回 Top 3，`snippet` 为命中句或前 120 字

**回答（P0，mock）：**

- 基于 Top1～2 `content` 抽取/拼接，句式：「根据知识库，…」
- `citations` 来自 results 去重 `title`
- **禁止** Trace 与 `/search` 各算一遍；`AskService` 内只调用一次 `SearchService`

---

## 4. 前端设计（单页三栏）

```
┌──────────────────────────────────────────────────────────────────┐
│ 知识资产问答工作台                                                │
├─────────────────┬────────────────────────┬───────────────────────┤
│ 左 · 知识库      │ 中 · 问答               │ 右 · Agent Trace       │
│ 列表 + 新增表单   │ 输入 / 答案 / 引用 / Top3 │ Query / Hits / Answer │
└─────────────────┴────────────────────────┴───────────────────────┘
```

| 组件 | 说明 |
|------|------|
| `AssetList` / `AssetCard` / `AssetForm` | 左栏 |
| `QAPanel` / `SearchResults` / `AnswerBlock` | 中栏 |
| `AgentTrace` | 右栏，展示最近一次 `POST /ask` 结果 |

**状态：** 列表加载 Skeleton；无资产 Empty；提问 Loading；API 失败 Error toast 或 inline。

### 4.1 前端技术约束（已确定）

- 使用 `React 19` + `TypeScript` + `Vite`
- 不引入前端路由（保持单页实现）
- 不引入 `TanStack Query`（小 demo 以简单可读为优先）
- 使用 `axios` 封装统一 `apiClient`（请求/响应拦截、统一错误处理）
- 增加 `ErrorBoundary` + 统一错误提示组件，避免渲染异常导致白屏

---

## 5. 数据模型

```typescript
type KnowledgeAsset = {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
};

type SearchResult = {
  assetId: string;
  title: string;
  snippet: string;
  score: number;
};
```

---

## 6. 错误处理

| 场景 | API | UI |
|------|-----|-----|
| 校验失败 | `400` + message | 表单字段提示 |
| 无检索命中 | `200` + `results: []` | 中栏提示；Trace 显示空 hits |
| 服务异常 | `500` | Error 状态 + 可重试 |

---

## 7. 测试策略（最小）

- **API 单元测试：** `SearchService`、`AskService`（固定 seed 数据，断言 Top3 与引用）
- **API 冒烟测试（必做）：** `test:api` 使用 `supertest` 覆盖至少 `GET /assets` 与 `POST /ask`
- **前端单元测试：** `vitest` 覆盖核心展示与问答流程组件

---

## 8. 工程规范与本地质量闸门

### 8.1 工具链

- 包管理：`pnpm`
- 版本锁定：`volta`（Node 与 pnpm 版本固定）
- 代码检查/格式化：`biome`
- Git Hook：`husky + lint-staged`
- 提交规范：`commitlint + commitizen`
- 测试：`vitest` + `supertest`

### 8.2 Hook 策略（已确定）

- `pre-commit`：`lint-staged` 仅处理暂存文件，执行 `biome check --write`
- `commit-msg`：执行 `commitlint`
- `pre-push`：强制执行完整 `pnpm typecheck && pnpm test`

### 8.3 必备脚本（最小集合）

- `prepare`：自动安装 husky hooks
- `commit`：统一通过 `pnpm commit` 走 commitizen
- `typecheck`：覆盖前后端（不得只校验 web）
- `test`：统一测试入口（包含 vitest）
- `test:api`：Nest `supertest` 冒烟脚本（至少 `/assets`、`/ask`）

---

## 9. README 必须回答

1. 知识资产数据结构及 Nest 分层  
2. 检索实现方式  
3. 接入向量库的改造点（embedding 管道、`SearchService` 替换）  
4. 多租户（`tenantId` 过滤 + 隔离库/schema）  
5. ToB 上线最担心的问题（权限、幻觉、可观测性、数据隔离）

---

## 10. 实现顺序建议

1. NestJS 脚手架 + Storage + seed + `GET/POST /assets`  
2. `SearchService` + `POST /search`  
3. `AskService` + `POST /ask`  
4. `test:api`（`supertest` 覆盖 `/assets`、`/ask`）  
5. Vite 三栏页面联调  
6. 工程闸门（biome/husky/lint-staged/commitlint/commitizen/volta）  
7. Loading / Empty / Error + README  

---

## 11. 开放项

- [x] 存储：JSON 文件（Owner 已确认）
- [ ] CORS / 端口约定（api:3000, web:5173）
- [ ] 是否本期接真实 LLM（P2，非必须）
