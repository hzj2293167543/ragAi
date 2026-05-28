# 知识资产问答工作台

> 项目结构见文末。

企业数字资产知识库的 **全栈 RAG Demo**：知识录入、规则检索 Top3、LLM 重排与生成、引用来源、Agent Trace（含检索/重排相似度）与回答支撑度校验。

---

## 一、仓库与运行（提交要求 1～3）

### 1. 可运行代码

本仓库为 **pnpm monorepo**，包含完整前后端源码，克隆后安装依赖即可运行，无需自建数据库。


| 包          | 路径         | 职责                           |
| ---------- | ---------- | ---------------------------- |
| `@app/api` | `apps/api` | NestJS：资产 CRUD、检索、`/ask` RAG |
| `@app/web` | `apps/web` | React 19：三栏工作台 UI            |


主要 API：


| 方法   | 路径        | 说明                               |
| ---- | --------- | -------------------------------- |
| GET  | `/assets` | 资产列表                             |
| POST | `/assets` | 新增资产                             |
| POST | `/search` | 仅检索 Top3                         |
| POST | `/ask`    | 完整 RAG（检索 → 重排 → 生成 → grounding） |


数据持久化：`apps/api/data/assets.json`（首次启动无文件时写入种子数据）。

质量：`pnpm test` / `pnpm typecheck` / `pnpm lint` 可通过；`apps/api` 下提供 `eval:retrieval`、`eval:rag` 离线评测脚本。

### 2. README

即本文件，涵盖启动方式、技术取舍、未完成项、迭代计划及五道设计说明。

### 3. 启动方式

**环境**：Node.js 22.15+、pnpm 10.11+（根目录 `package.json` 中 Volta 已锁定版本）。

```bash
# 克隆仓库后，在仓库根目录执行
pnpm install
pnpm dev
```


| 服务  | 地址                                             | 说明                |
| --- | ---------------------------------------------- | ----------------- |
| Web | [http://localhost:5173](http://localhost:5173) | Vite；`/api` 代理至后端 |
| API | [http://localhost:3000](http://localhost:3000) | NestJS            |


**LLM 配置**（复制 `apps/api/.env.example` 为 `.env`，填入 Key，**勿提交仓库**）：

```env
LLM_MODEL=deepseek-chat
LLM_API_KEY=your_key
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_TIMEOUT_MS=30000
```

说明：

- 默认 `POST /ask/stream`（SSE）：检索 → LLM 重排 → **流式生成** → Grounding；亦保留 `POST /ask` 一次性 JSON。
- 未配置 `LLM_API_KEY` 或调用失败时：**重排**回退为检索分，**生成**回退为 mock，页面仍可完整演示。
- 前端 `/ask` 超时 60s。

Top3 先出、答案稍后：中间还有一次 **LLM 重排**（界面会提示「正在重排…」）；向量粗排会快很多，本 Demo 用 LLM 打分便于 Trace 展示。

自测：提问「数字资产知识库是什么」→ 看中栏 Top3/答案与右栏 Trace。

**常用命令**：

```bash
pnpm typecheck
pnpm test
pnpm -C apps/api eval:retrieval
pnpm -C apps/api eval:rag
```

---

## 二、技术取舍说明（提交要求 4）


| 取舍     | 选择                           | 理由                       | 代价             |
| ------ | ---------------------------- | ------------------------ | -------------- |
| 存储     | JSON 文件                      | 零数据库依赖，克隆即跑，适合Demo即运行    | 无事务、并发写弱、难建索引  |
| 检索     | 分词 + 规则相似度                   | 可解释（命中字段、匹配词可在 Trace 展示） | 语义泛化弱于向量       |
| 生成     | LangChain + OpenAI 兼容 API    | 易切换 DeepSeek/GLM 等       | 依赖 Key         |
| RAG 链路 | 检索 + LLM 重排 + 生成 + Grounding | 贴近真实 RAG，且 Trace 可讲述     | 延迟与成本高于纯 mock  |
| 稳定性    | 全链路 fallback                 | 无 Key 也能演示完整 UI          | 无 Key 时非真实模型效果 |
| 前端     | 单页三栏，无路由/React Query         | 聚焦闭环，降低工程量               | 功能扩展需再拆分       |
| 响应结构   | `AskResponse` 多字段            | 引用与 Trace 同源，避免不一致       | 响应体较大          |


未采用：向量库、多租户、用户体系、文档上传解析。

---

## 三、未完成事项（提交要求 5）

1. **向量检索**：无 embedding 生成与向量库存储；检索相似度为规则加权分，非 cosine。
2. **多租户与权限**：无 `tenantId`、RBAC、审计日志。
3. **生产化**：无 Docker/K8s、限流、监控告警、完整 CI 发布流水线。
4. **产品细节**：新增资产无按钮级 Loading。
5. **评测覆盖**：已有 `eval-qa.json` 与脚本，但未接入 CI 门禁。

---

## 四、如果继续迭代（提交要求 6）

**阶段 1 — 检索质量**

- 资产写入后异步 embedding，接入 pgvector / Qdrant。
- `SearchService` 内向量 ANN + 可选规则混合召回；**保持 `SearchResult` 类型不变**。
- 扩充 `eval-qa.json`，CI 跑 precision@3 / recall@3 回归。

**阶段 2 — 企业能力**

- `KnowledgeAsset` 增加 `tenantId`；JWT 注入；读写/检索/ask 强制租户过滤。
- 资产级 ACL；操作审计。

**阶段 3 — 体验与可观测**

- Trace 按 step 实时更新（检索/重排事件已推送）；可选跳过重排以降低首字延迟。
- traceId、各步耗时、token 成本；OpenTelemetry。
- 历史会话、点踩反馈、文档上传与切块入库。

---

## 五、设计说明（README 必答 1～5）

### 1. 你如何设计知识资产的数据结构？

**原则**：字段少、语义清晰、便于检索加权与后续扩展（`tenantId`、`embedding`），且与题目建议的 `SearchResult` 对齐。

**持久化实体 `KnowledgeAsset`**（`apps/api/data/assets.json`）：

```ts
type KnowledgeAsset = {
    id: string // UUID，新增时生成
    title: string // 标题，检索权重最高
    content: string // 全文；展示 snippet、供生成与 grounding
    tags: string[] // 标签，检索加权与运营分类
    createdAt: string // ISO8601，列表按时间倒序
}
```

**检索命中单元 `SearchResult`**（返回给前端与 `/ask` 内部传递）：

```ts
type SearchResult = {
    assetId: string
    title: string
    snippet: string // content 前 120 字
    score: number // 检索相似度（规则加权分）
    rerankScore?: number // 重排相似度（LLM 0～10）
    matchReasons: ('title' | 'tag' | 'content')[]
    matchedTerms: string[] // 命中的检索词，便于解释
}
```

**问答聚合 `AskResponse`**（一次 `/ask` 返回，驱动中栏与 Trace）：

```ts
type AskResponse = {
    query: string
    answer: string
    citations: { assetId; title; snippet }[]
    retrieval: { query; results: SearchResult[]; hitCount: number }
    rerank: { used; fallbackUsed; fallbackReason?; latencyMs? }
    grounding: { isGrounded; warnings; supportedPhrases; missingPhrases }
    execution: { llmUsed; fallbackUsed; fallbackReason?; llmLatencyMs? }
}
```

**新增资产流程**：前端表单 → `POST /assets` → `CreateAssetDto` 校验 → `AssetsService.create` 写 JSON → 下次检索自动可见，无需单独建索引。

---

### 2. 你如何实现检索？

**方案**：题目允许的 **「简单分词 + 相似度评分」**（实现于 `search-query.ts` + `search.service.ts`），**不是** embedding 向量库。

**（1）问句预处理**

- `normalize`：小写、去标点。
- `stripQuerySuffixes`：去掉「是什么」「请问」等，得到 **subject**。
- `buildSearchTerms`：空白分词 + subject 入词表。

**（2）逐资产打分**

对每个检索词用 `containsTerm`（子串包含）判断：


| 命中位置    | 每个 term 加分 |
| ------- | ---------- |
| title   | +3         |
| tag     | +2         |
| content | +1         |


**subject 主题匹配**（额外）：

- 问句/subject 与 title 双向包含：+5 或 +4。
- 与 tag 包含：+3。

**（3）排序输出**

- 保留 `score > 0` 的记录。
- 按 `score` 降序，取 **Top3**。
- 附带 `matchReasons`、`matchedTerms`。

**（4）与 UI 的关系**

- 界面 **「检索相似度」** = 上述 `score`。
- 配置 LLM 后，`LlmRerankService` 对 Top3 再打 **0～10 重排相似度**（`rerankScore`），失败则用检索分顶替。

**API**：`POST /search` 仅检索；`POST /ask` 内嵌同一检索后再重排与生成。

**与纯关键词匹配的区别**：不仅是命中/不命中，而是 **多字段加权累加的相关性分数** 用于排序。

---

### 3. 如果要接入真实向量数据库，你会怎么改？

**（1）数据层**

- 写入/更新资产时，异步调用 embedding API，得到 `vector`。
- 存 pgvector（`embedding vector` 列）或 Qdrant / ES `dense_vector`。
- 可选：保留原文与 metadata（`assetId`、`title`、`tenantId`）。

**（2）检索层（只改 `SearchService` 内部）**

- 在线：query → embedding → ANN 召回 TopK（如 20）。
- **混合检索**（推荐）：向量 TopK ∪ 现有规则 TopK，RRF 或加权融合。
- 将 cosine 映射为 `SearchResult.score`，或增加 `vectorScore` 字段，前端契约可渐进扩展。

**（3）重排与生成**

- 保留 `LlmRerankService` 作精排；或换 cross-encoder / 专用 rerank 模型。
- `AskService` 编排不变。

**（4）工程**

- 索引重建脚本、embedding 模型版本号。
- 用现有 `eval:retrieval` 对比规则 vs 向量 **precision@3、recall@3**。

**（5）前端**

- 仍消费 `AskResponse`；Trace 可增加「向量相似度」展示。

---

### 4. 如果要支持多租户，你会怎么改？

**（1）模型**

```ts
type KnowledgeAsset = {
    // ...existing fields
    tenantId: string
}
```

**（2）认证**

- 登录后 JWT / Session 携带 `tenantId`（及 `userId`、角色）。
- Nest Guard 解析后放入请求上下文，**禁止**客户端 body 覆盖 `tenantId`。

**（3）数据访问**

- `AssetsService.list/create`、`SearchService.search`、`AskService.ask` 全部加 `WHERE tenantId = :current`。
- 向量库：metadata filter 或每租户独立 collection。

**（4）存储与索引**

- 关系库：`(tenantId, createdAt)` 复合索引。
- 对象存储路径：`/{tenantId}/...`。

**（5）合规**

- 跨租户访问审计；管理员「代管」需显式授权与日志。

---

### 5. 如果这个系统上线到真实 ToB 场景，你最担心的问题是什么？

1. **权限与越权**
  知识库含合同、客户、定价等敏感信息；检索、引用、日志任一环节未带租户/角色过滤，会导致 **跨租户或越权泄露**，是 ToB 红线。
2. **幻觉与合规**
  LLM 可能编造政策或数字；需 **强制引用**、低置信拒答、人工复核流程，以及对外免责声明。
3. **检索质量与文档时效**
  规则或向量索引过期、文档未同步，会出现答非所问；需版本管理、增量索引、坏案监控（本项目 Grounding / eval 是雏形，量产需加强）。
4. **可观测与排障**
  一次 `/ask` 含检索、重排、生成多步；无 traceId、分步耗时、token 成本时，客户投诉难以定位，SLA 无法保障。
5. **成本、延迟与稳定性**

     双 LLM 调用带来 10s+ 延迟与费用，上线后应用 向量粗排（ANN）+ 专用 rerank 模型精排 + 单次 LLM 生成，避免当前 Demo 中「两次通用 LLM 调用」带来的延迟与成本；并配合缓存、熔断与降级策略保障稳定性。

1. **入库数据质量**

     标题/标签/正文不规范会直接拉低规则分或向量召回；需入库校验、运营治理与抽检。

---

## 六、功能与界面摘要

- **布局**：顶栏 + 三栏（知识资产 | 问答 | Agent Trace）。
- **状态**：资产 Loading/Empty；问答 Loading/Empty/Error；Trace Empty/结果。
- **相似度**：中栏 Top3 与 Trace 展示「检索相似度」「重排相似度」。

```text
用户问题 → 规则检索 Top3 → LLM 重排 → LLM 生成 → Grounding → AskResponse
```

无 `LLM_API_KEY` 时：重排回退检索分，生成回退 mock。

---

## 七、项目结构

```text
ragAidemo/
├── apps/
│   ├── api/
│   │   ├── data/
│   │   │   ├── assets.json
│   │   │   └── eval-qa.json
│   │   ├── scripts/
│   │   │   ├── eval-retrieval.ts
│   │   │   └── eval-rag.ts
│   │   ├── src/
│   │   │   ├── controllers/     # assets、search、ask
│   │   │   ├── dto/
│   │   │   ├── services/      # storage、assets、search、llm-*、ask
│   │   │   ├── utils/         # search-query、grounding、rerank-parse
│   │   │   ├── types.ts
│   │   │   └── main.ts
│   │   └── test/
│   └── web/
│       ├── src/
│       │   ├── app.tsx
│       │   ├── api/
│       │   ├── components/ui/
│       │   └── utils/
│       └── vite.config.ts
├── openspec/
├── scripts/
├── package.json
├── biome.json
└── README.md
```

**常用入口**：`ask.service.ts`、`search.service.ts`、`apps/web/src/app.tsx`。