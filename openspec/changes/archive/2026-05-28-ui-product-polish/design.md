# Design: ui-product-polish

## Architecture
- 保持当前单页三栏结构：`知识资产`、`问答`、`Agent Trace`。
- 采用“`shadcn/ui` 基础组件 + Tailwind 原子类”组合方式：
  - `shadcn/ui` 负责基础控件一致性（button/input/textarea/card/alert/label）。
  - Tailwind 原子类负责业务布局与状态细节（文本层级、间距、交互态）。
- 不调整现有数据流：`App` 仍负责状态管理与 API 调用。

## UI Hierarchy Strategy
1. 一级层级：页面标题与全局状态（页头、全局错误）。
2. 二级层级：三栏面板标题与核心操作入口（表单、提交按钮）。
3. 三级层级：结果内容与辅助信息（摘要、标签、分数、说明文案）。
4. 弱化层级：占位提示、次要元信息（小号字体、低对比文本）。

## Component Naming and Structure
- 保留现有组件边界：`App`、`ErrorNotice`、`ErrorBoundary`。
- 新增最小 `components/ui` 基础层，存放 `shadcn/ui` 复制组件。
- 在 `App` 内将主要展示片段按语义拆分（可先函数内分组，必要时再提炼子组件）：
  - `AssetsPanel`
  - `AskPanel`
  - `TracePanel`
- 样式命名优先表达业务语义，避免过度泛化命名影响维护；业务组件不直接散落重复样式。

## State Coverage
- Assets 区：
  - `loadingAssets=true` 显示加载状态。
  - `assets.length===0` 显示空状态。
  - 请求异常通过 `ErrorNotice` + 区域内提示协同呈现。
- Ask 区：
  - `asking=true` 按钮 loading 态 + 结果占位提示。
  - `askResult=null` 显示引导空态。
  - 失败时展示就地错误说明，避免用户只看到顶部错误条。
- Trace 区：
  - 无结果时展示空态说明。
  - 有结果时按 key-value 层级化展示，避免信息堆叠。

## Visual Language
- 风格目标：干净、克制、可用。
- 颜色策略：中性灰阶为主，错误态保持明显但不过饱和。
- 间距策略：统一 4px 基线倍数，保证段落与卡片呼吸感。
- 阴影策略：仅使用轻阴影，避免浮夸层叠。
- 微交互：
  - 按钮 hover/disabled 明确可辨。
  - 输入 focus 态清晰。
  - 卡片 hover 提升轻微反馈。

## Accessibility
- 为输入框补可见标签或 `aria-label`，避免仅依赖 placeholder。
- 保持标题层级顺序（h1 -> h2 -> h3）语义清晰。
- 保证错误提示可感知且文案可理解。

## Testing and Verification
- 维持现有测试基线，重点验证改造后构建与类型无回归。
- 验证 `shadcn/ui` 基础组件接入后无类型与样式冲突。
- 手工走查最小路径：
  1. 新增资产流程
  2. 提问流程（含 loading）
  3. 空数据/异常提示可见性
- 命令验证：
  - `pnpm -C apps/web typecheck`
  - `pnpm -C apps/web test`
  - `pnpm -C apps/web build`
