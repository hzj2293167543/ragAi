# Proposal: ui-product-polish

## Why
- 当前页面已可用，但整体仍偏“功能 demo”观感，缺少基础产品完成度。
- 你明确提出 6 条验收方向：布局清晰、层级分明、命名合理、状态覆盖、视觉不粗糙、风格干净克制。
- 需要在不改变后端契约与核心业务逻辑的前提下，提升前端可用性与工程审美。

## What Changes
- 优化页面信息架构与视觉层级，明确主次内容与操作路径。
- 采用 `shadcn/ui + TailwindCSS` 的最小接入方案，统一基础控件风格与交互反馈。
- 规范关键 UI 结构命名与样式组织方式，降低后续维护成本。
- 补齐至少一部分 Loading / Empty / Error 状态，并统一呈现风格。
- 增加克制的微交互（按钮、卡片、输入焦点）以提升产品质感。
- 保持现有 API 调用流程与数据结构不变，仅做前端展示层改进。

## Success Criteria
- 三栏布局在桌面端层级清晰，移动端可读且不拥挤。
- 关键区域（资产、问答、Trace）至少覆盖部分状态：loading/empty/error。
- 核心表单与卡片组件使用 `shadcn/ui` 基础组件（如 button/input/textarea/card/alert）统一风格。
- 表单具备基础可用性：可见标签、清晰提示、可辨识交互反馈。
- 视觉风格统一、留白节奏合理、无粗糙堆砌感。
- `pnpm -C apps/web typecheck && pnpm -C apps/web test && pnpm -C apps/web build` 通过。

## Out of Scope
- 后端接口改造或检索/问答逻辑变更。
- 大规模组件重构（只做最小 `shadcn/ui` 接入，不追求全量替换）。
- 动效、主题、深色模式的完整体系化建设。
