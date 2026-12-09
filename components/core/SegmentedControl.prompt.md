# SegmentedControl

为按钮组提供 `label`，并通过 `options` 定义互斥选项。保留原生 Tab、Enter 和 Space 操作，用 `aria-pressed` 表示选中状态。

非受控模式下，当前值缺失、被移除或禁用时，显示第一个可用选项。受控模式下，调用方在 `options` 变化时负责确保 `value` 对应可用选项。
