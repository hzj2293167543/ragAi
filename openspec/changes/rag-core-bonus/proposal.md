# Proposal: rag-core-bonus

## Why
- 当前 Demo 可运行，但 RAG 链路在面试场景下缺少“可解释、可验证、可演进”表达。
- 需要在不接入向量库的前提下，强化检索解释、回答支撑度与 Trace 可讲述性。

## What Changes
- 重构 `/ask` 响应为可解释对象（retrieval / grounding / execution）。
- `SearchService` 输出命中证据（matchReasons）。
- `AskService` 增加轻量 grounding 校验与统一组装。
- 前端 Trace 升级为四步步骤视图。
- 增加最小离线评测集与 `eval:rag` 脚本。

## Success Criteria
- `/ask` 可解释“为什么命中、回答是否被引用支撑、失败如何回退”。
- 前端 Trace 展示 Query / Retrieval / Generation / Grounding 四步。
- `pnpm -C apps/api eval:rag` 可输出 hit率、grounding通过率、fallback比例。

## Out of Scope
- 真实向量库与 embedding 管道。
- 多租户与鉴权体系。
