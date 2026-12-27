# KAI × Dallas · 配色探索 01

以 KAI Design System 为基础的三版配色预览。

## 打开

在项目根目录运行 `python3 -m http.server 4311 --directory designs`，打开 http://localhost:4311/mavericks-colors/index.html 。运行库、拉丁字体与组件均已本地化。中文优先使用设备上的苹方。

- A 冷银蓝：#2468B4 主蓝、#132A46 海军蓝、#B9C9DA 冷银、#F2F6FB 冰白。
- B 午夜蓝：#0E1B2D 页面、#15253A 表面、#78B2F5 高亮蓝、#234F84 品牌蓝底。
- C 钢蓝银：#3C6B8B 钢蓝、#1D3448 深蓝、#AABAC6 银灰、#EEF0F1 银白。

三版使用相同内容与原模板 Button、Input、Checkbox、BarChart。三套配色共用 KAI 4.5 排版。英文编辑标题使用 Newsreader，主指标使用 Inter 比例数字，图表和日期使用 Inter 等宽数字，代码与机器标识保留 DM Mono。深色版将行动按钮改成浅银底、深色字，维持对比度。图表均为演示数据。

支持：并排比较、单版放大、自由画布、复制色值、组件交互。收藏是临时演示状态，不跨刷新保存。配色探索尚未生成生产主题包；确认方向后再同步全量 token、状态与文档。

## 跨电脑调用

已提供可独立安装的 `skills/kai-mavericks/`，自带本地字体、React/Babel、设计资源与三套主题，默认 B 午夜蓝。[安装与调用说明](../../docs/cross-machine-mavericks.md)。模板在本地 HTTP 下运行，不依赖原作者目录或外部 CDN；自由画布在普通浏览器中的改动不承诺跨刷新保存。

rea.7 的主题改为 `themes.json` 单源生成 `themes.css`，并采用 FilterChip、SegmentedControl、StatusBadge；必要次级文字、按钮状态和紧凑图表已经校验。此前的静态样例描述不能代替生产业务实现。

## 设计来源

源设计系统为仓库根目录的 `kai-design-system`。从仓库根目录运行 `node scripts/export-prototype.mjs designs/mavericks-colors/_ds/kai-design-system --mode static-react` 更新受管原型资源。三版颜色是本次原创候选，不声明为官方球队色值。

## 验证

rea.7 已检查 390px 页面无水平溢出，图表标签实际为 11px，选中项 hover 配色保持可读；三套主题自动校验文字、action、focus 及 wash 配对。源码与独立 Skill 资源另有一致性与隔离目录实例化回归。
