# Tasks: ui-product-polish

## 1. shadcn/ui 最小接入
- [x] 安装并配置 `shadcn/ui` 所需最小依赖与工具函数（`clsx`、`tailwind-merge`、`cva`、`cn`）。
- [x] 建立 `components/ui` 基础组件（`button`、`input`、`textarea`、`card`、`alert`、`label`）。
- [x] 校验基础组件与现有 Tailwind 配置兼容。

## 2. 信息架构与层级重排
- [x] 调整 `App` 结构块顺序与标题样式，强化主次层级。
- [x] 统一面板内文案密度（标题、正文、辅助信息）与间距节奏。
- [x] 优化三栏在小屏下的可读性与折叠顺序。

## 3. 表单与组件可用性增强
- [x] 使用 `shadcn/ui` 基础组件替换核心表单控件与卡片容器。
- [x] 为关键输入补充可见标签/辅助提示，减少仅靠 placeholder 的用法。
- [x] 统一按钮层级（主按钮/次按钮）与交互反馈。
- [x] 优化卡片信息结构（标题、摘要、元信息）避免视觉堆叠。

## 4. 状态覆盖与错误呈现
- [x] 资产区完善 loading/empty 展示样式。
- [x] 问答区补齐 idle/loading/error 至少两类状态的就地呈现。
- [x] Trace 区优化空态与结果态展示，确保信息可扫描。
- [x] 统一错误态为 `Alert` 风格，减少状态样式分裂。

## 5. 视觉与微交互打磨
- [x] 统一中性色调、边框、阴影、圆角和留白规则。
- [x] 增加克制微交互（hover/focus/disabled），提升产品质感。
- [x] 检查全页“干净、克制、可用”一致性，移除粗糙样式点。

## 6. 验证与收尾
- [x] 执行 `pnpm -C apps/web typecheck`。
- [x] 执行 `pnpm -C apps/web test`。
- [x] 执行 `pnpm -C apps/web build`。
- [x] 更新 README 的 UI 完成度说明（如有必要）。
