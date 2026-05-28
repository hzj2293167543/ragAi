# AGENT 全局约束

## 目标
- 本项目用于快速原型验证：知识资产问答工作台（RAG 简化链路）。
- 优先可运行、可演示、可解释，不做过度工程化。

## 技术边界
- 前端：React 19 + TypeScript + Vite + Tailwind CSS。
- 后端：NestJS（REST API）。
- 存储：JSON mock 数据文件（无需数据库注册与连接）。
- 单页应用：不引入前端路由。
- 不引入 TanStack Query，使用 axios 请求层。

## 工程规范
- 包管理与锁定：pnpm + Volta。
- 代码格式与检查：Biome。
- 单词检查：cspell。
- Git 规范：Husky + lint-staged + commitlint + commitizen。
- 测试：Vitest（前端/通用）+ supertest（Nest API 冒烟）。
- pre-push 必须通过：`pnpm typecheck && pnpm test && pnpm spellcheck`。

## 前端要求
- 必须实现统一 `apiClient`（axios）：
  - 基础配置（baseURL、timeout）。
  - 请求/响应拦截。
  - 统一错误对象与错误提示映射。
- 必须实现 `ErrorBoundary` 与统一错误提示组件，防止渲染异常白屏。

## 后端要求
- 必须使用 DTO + class-validator 做接口入参校验。
- 输出结构稳定，可被前端 Trace 区直接消费。
- Ask 链路中只做一次检索，确保 results / citations / trace 同源。

## 交付优先级
- P0：资产列表、资产新增、检索 Top3、问答、引用、Trace、基本状态（Loading/Empty/Error）。
- P1：完善可视化与可维护性（更清晰提示、更稳定错误恢复）。
- 非本期：真实向量库、多租户、复杂权限、生产级部署。

## 文档要求
- README 需说明：
  - 数据结构设计。
  - 检索实现策略。
  - 向量库接入改造思路。
  - 多租户改造思路。
  - ToB 上线风险与关注点。

## OpenSpec 与 Superpowers 执行约束
- 执行任何 `/openspec-*` 指令时，必须先按 superpowers 流程执行。
- 默认顺序：
  1. `using-superpowers`（会话入口与技能检查）
  2. 对应 OpenSpec 技能（如 `openspec-apply-change` / `openspec-archive-change`）
  3. 实施阶段优先使用 `executing-plans` 或 `subagent-driven-development`
- 除非用户明确要求跳过，否则不得绕过 superpowers 工作流直接执行。
- 每次执行前需在对话中明确当前使用的 change 名称与执行技能。
