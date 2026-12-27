# kai-design-system

KAI Design System 为 React 产品、静态 React 原型和原生 HTML 提供组件、样式与行为配方，并选择性吸收 REA × Claude 交互模式。

## 4.5.0 · 阅读与数字

[每周笔记示例](https://github.com/Kai1rving-2/kai-design-system/blob/main/ui_kits/weekly-notes/index.html) 把长文、专注时长、图表与待办放在同一页。已有项目可以使用[跨项目同步提示词](https://github.com/Kai1rving-2/kai-design-system/blob/main/docs/sync-v4.5.md)。

字重保持三档，**400 阅读、500 操作、600 抓重点**。一屏先看重点，再看内容，最后看辅助信息。

| 用途 | 入口 | 排版 |
| --- | --- | --- |
| 页面与区块标题 | `.kai-title`、`.kai-heading` | 28 / 600 与 20 / 600，手机页面标题收至 24 |
| 长文与笔记 | `.kai-prose`、`NotesArea` 或 `.kai-notes` | 16px、行高 28px、字距 0.02em。正文的相邻直接子段落间距 20px，编辑框保留真实换行 |
| 短摘要、列表和操作 | `ReadingCard`、`TaskItem`、`Button` | 保持原有紧凑密度。已完成的任务用勾选与删除线区分 |
| 主要指标 | `StatCard`、`.kai-number` | Inter 比例数字，单位和变化量降低一级。`.kai-number` 只设置字体与数字宽度 |
| 表格、图表、时间和计数 | `.kai-tabular`、`DataTable` 右对齐列 | Inter 等宽数字，避免数值变化时左右跳动 |
| 代码与机器标识 | `.kai-code`、`--font-mono` | DM Mono，适合逐字符核对 |
| 英文编辑标题 | `.kai-editorial` | Newsreader 400，`em` 使用真实斜体。中文标题沿用界面字体 |

`StatCard` 自动识别数字与普通十进制字符串。金额、百分比等带格式的主值传 `numeric`。纯数字项目名可用 `numeric={false}` 保留文字层级。

```jsx
<StatCard label="本周专注" value={14} sub="小时" delta="较上周 +2.3h" />
<StatCard label="收入" value="12,345.67" sub="元" numeric />
<StatCard label="当前项目" value="分歧提取器" delta="进行中" />
```

`styles.css` 一次引入本地拉丁字体和样式。中文优先使用设备上的 PingFang SC，仓库不分发苹方。请在装有苹方的设备上核对中文实字形。升级时同步 `fonts/`、`tokens/`、组件与样式入口，并检查产品自己的字体覆盖。

## 独行侠模板 · 换电脑使用

- [在线预览 A/B/C 配色](https://kai1rving-2.github.io/kai-design-system/designs/mavericks-colors/)
- [安装与跨电脑使用说明](https://github.com/Kai1rving-2/kai-design-system/blob/main/docs/cross-machine-mavericks.md)
- [可独立安装的 kai-mavericks Skill](https://github.com/Kai1rving-2/kai-design-system/blob/main/skills/kai-mavericks/SKILL.md)：包含三套主题、字体、运行库与模板，默认 B 午夜蓝，不依赖本机绝对路径。

在另一台电脑的 Codex 中可以说：

```text
请用 skill-installer 安装 https://github.com/Kai1rving-2/kai-design-system/tree/main/skills/kai-mavericks
```

也可以在终端安装。

```sh
npx skills add https://github.com/Kai1rving-2/kai-design-system/tree/main/skills/kai-mavericks --skill kai-mavericks
```

安装后调用 `$kai-mavericks`，例如「用 B 午夜蓝模板做一个项目工作台」。维护者运行 `npm run build` 更新可移植资源，`npm run skill:check` 校验资源与源码一致。

## 4.4.0 · 字重与层级

- 字重由两档扩展为三档：**400 读 · 500 操作 · 600 抓重点**（`--weight-strong`），并新增语义角色 token：`--weight-heading`、`--weight-emphasis`、`--weight-label`。
- 中文 serif 标题（`--weight-display`）从 300 提至 400，避免中文回落宋体时变成宋体 Light 发虚；全局浅底移除 `-webkit-font-smoothing: antialiased`，仅深色面通过 `.kai-on-dark` 开启。
- 新增 `Lead 17px`（`.kai-lead`）与标题内强调（`.kai-em`）；`b, strong` 默认使用 `--weight-emphasis`。
- `--text-2` 加深至 `#50555b`（页面底对比度 7.0:1），与 `--text-3`（`#6b7077`）拉开清晰层级。
- 新增 `tests/typography-hierarchy.test.cjs` 守护字重角色、对比度与浅底平滑设置，示例与 UI Kit 同步对齐。

## 4.3.0-rea.7 · 跨项目复用

- 主按钮支持完整 action 状态颜色与 focus token；Dallas 的三套主题从一份 JSON 生成 CSS/RGB，并验证必要文字和 action 对比度。
- 新增 `FilterChip`、`SegmentedControl`、`StatusBadge`，同步公开原生 HTML 类名与异步、新鲜度反馈配方。
- 图表支持容器内可读布局，预览从源卡片重新生成；产品复制与原型导入记录各自的消费模式与资源来源。
- [原生 HTML 起点](https://github.com/Kai1rving-2/kai-design-system/blob/main/examples/html-controls/index.html) 可直接离线打开，展示筛选、互斥选项、表单、持续错误和恢复；所有操作均为本地合成示例。

### 选择消费方式

| 使用场景 | 接入方式 | 行为归属 |
| --- | --- | --- |
| React 产品 | 从 `index.js` 导入组件、从 `styles.css` 导入样式；使用对应 TypeScript 声明 | 组件保证原生语义；产品负责请求、权限、取消和数据事实 |
| 静态 React 原型 | 本地 React runtime、浏览器 `_ds_bundle.js` 与样式；交付时可预编译页面 JSX | 原型负责真实/示例状态的区分 |
| 原生 HTML | `styles.css`、公共类名、语义化 HTML 和本地行为脚本 | 页面负责 disabled、aria-busy、字段关联、错误恢复及状态同步 |

原生 HTML 是一等接入路径，不要求加载 React、bundle 或 CDN。CSS 提供外观；加上 `.is-pending` 本身不能阻止键盘提交。静态页面同样可以使用原生 HTML，按产品已有技术栈选择。

### 主题与公共控件

action 角色为 `--action-bg` / `--action-fg`、`--action-hover-bg` / `--action-hover-fg`、`--action-pressed-bg` / `--action-pressed-fg`，焦点为 `--focus-ring`。未显式设置时，组件沿用 graphite、graphite-deep、text-inverse 与 accent；局部主题直接在其根容器覆盖。pressed 默认统一使用 graphite-deep，避免组件内硬编码颜色。

`scripts/theme-utils.mjs` 提供 `resolveTheme(baseColors, overrides)`、`validateTheme(colors, requiredKeys, name)` 和 `themeRule(selector, colors, colorScheme)`。先合并颜色、校验，再生成完整 CSS 与 RGB 通道。`designs/mavericks-colors/themes.json` 是 Dallas 唯一配色来源，运行 `node scripts/themes.mjs` 生成 `themes.css`；`npm run theme:check` 检查生成一致性，必要文字/action 配对至少 4.5，focus 对 page/surface 至少 3。主题必须连同 hover、pressed 和前景一起验证，不能只替换一颗 accent。

```tsx
<FilterChip selected={selected} count={3} onClick={toggle}>账号</FilterChip>
<SegmentedControl label="时间范围" value={range} onValueChange={setRange}
  options={[{ value: 'hour', label: '小时' }, { value: 'day', label: '天' }]} />
<StatusBadge tone="success">已经完成</StatusBadge>
```

`FilterChip` 透传原生 button 属性，`selected` 映射到 `aria-pressed`，`count` 为数值。`SegmentedControl` 接收 options、受控 value 或 defaultValue，是互斥操作按钮组，不冒充 Tabs。`StatusBadge` 支持 neutral / info / success / warning / error，是静态状态文字；异步公告由外围流程负责。

HTML 使用 `.kai-filter-chip[aria-pressed]`、`.kai-filter-chip-count`、`.kai-segmented > .kai-segmented-option[aria-pressed]`、`.kai-status-badge[data-tone]`。异步动作采用真实 `button.disabled` 与 `aria-busy`，`.kai-async-feedback[data-state="error"]` 保留错误及重试；`.kai-data-freshness[data-state="live|stale|error"]` 展示事实状态，产品提供真实时间和来源。

### 升级范围

主题契约、控件、HTML 配方、图表、生成与复制检查统一由设计系统维护；Dallas 使用主题和控件，CLIProxy 使用原生 HTML 配方。账号请求竞争、取消、接口错误和 key 操作由 CLIProxy 修复；球队色值与版式留在 Dallas。设备采集、课程题库及其他业务规则不会进入 Core。已归档的旧项目 `kai-design-system-v4` 保持独立，消费方可按需要迁移。

## 快速开始

- GitHub Pages 根地址自动进入预览。本机可直接用浏览器打开 `index.html` 或 `preview.html`。[在线体验设计系统](https://kai1rving-2.github.io/kai-design-system/)
- React 18/19 项目可运行 `npm install github:Kai1rving-2/kai-design-system`，然后参考下方「生产接入」的导入示例。此包未发布到 npm。
- 安装根 Skill 可运行 `npx skills add https://github.com/Kai1rving-2/kai-design-system --skill kai-design-system`。

本地开发与验证需要 Node.js。构建会生成预览与组件入口。

```sh
git clone https://github.com/Kai1rving-2/kai-design-system.git
cd kai-design-system
npm install
npm run build
npm run check
npm test
```

`preview.html`、`examples/html-controls/` 和 `skills/kai-mavericks/` 都可离线运行。直接打开单文件预览 `preview.html`，或打开 `examples/html-controls/index.html` 使用仓库内的 `styles.css`。单独安装 `skills/kai-mavericks/` 后，通过本地 HTTP 打开生成的 Mavericks 模板。`ui_kits/` 页面与 `components/` 下的 `*.card.html` 是编入 `preview.html` 的源卡片。其中的 JSX 卡片在作为原始 HTML 单独打开时通过 CDN 加载 React、ReactDOM 和 Babel。

> 许可：本项目代码采用 MIT（见 `LICENSE`），所附字体仍采用 OFL 1.1（见 `fonts/LICENSE.txt` 与 `fonts/OFL.txt`），第三方说明见 `THIRD_PARTY_NOTICES.md`。注明来源不能代替遵守各自的许可证。

`kai-design-system` 源于已归档的 `kai-design-system-v4`，沿用其视觉骨架、排版与 KAI 文案语气，并选择性借鉴 [open-claude-ui](https://github.com/Caho1/open-claude-ui) 的交互结构。这里的「REA」指对参考实现进行拆解、验证和再设计。

### 圆角与符号 · 本版的视觉修订

- 圆角按尺度分工：输入框、标签等小框使用 `--radius-sm: 8px`；普通按钮使用 `--radius-control: 10px`；Surface、卡片和状态框使用 `--radius-md: 12px`。图标按钮为圆形、至少 `44px` 点击区域。保留 `1px` 边框与零装饰阴影。
- 下划线输入、表格分隔线、引言竖线等是内容结构，不套圆角。整块内容的圆角只描绘真实边界，不给每一层嵌套都画框。
- 新增 `Icon`：统一 `24×24` 画布、默认 `18px`、`1.75px` 圆头线条，使用 `currentColor` 跟随语义。`Button` 提供 `leadingIcon` / `trailingIcon`，`IconButton` 必须有具体的 `aria-label`。
- 符号帮助扫读，但不代替重要文字。添加、检索、重试、完成、失败等有明确含义时使用；`spark` 只留给少数 Signature 时刻。预览中的 **Core · Button 与 Link** 和 **符号语言** 可直接对照。

### 框的层级与图标提示

`Surface` 提供三种外观：`outline` 是默认的外层边界，`soft` 用浅底色表达内层分组，`plain` 不画框也不额外加 padding。避免连续嵌套带边框的容器；结果列表通常用文字层级与分隔线。`IconButton` 在鼠标悬停和键盘 `focus-visible` 时显示与 `aria-label` 一致的文字提示；靠近屏幕边缘可设 `tooltipAlign="start"` 或 `"end"`。触屏的重要操作仍应使用带可见文字的按钮。

```jsx
<Surface variant="outline">
  <Surface variant="soft">补充说明</Surface>
  <Surface variant="plain">用分隔线组织结果</Surface>
</Surface>
<IconButton aria-label="刷新结果" tooltipAlign="end" icon={<Icon name="refresh" />} />
```

预览中 [**Core · Surface 层级**](https://github.com/Kai1rving-2/kai-design-system/blob/main/components/core/surface-hierarchy.card.html) 展示三种外观；[**研究流程 · 状态与层级**](https://github.com/Kai1rving-2/kai-design-system/blob/main/ui_kits/research-flow/index.html) 把检索、处理中、结果、失败恢复放进同一页。示例只使用本地资料，不连接检索服务。

### 工作台首页 · 从组件到页面

[`工作台首页`](https://github.com/Kai1rving-2/kai-design-system/blob/main/ui_kits/studio-home/index.html) 的导航现在指向索引、项目、笔记和关于四个真实页内区块；主行动进入可用的本地检索区，检索支持关键词、分类、结果跳转和无结果后的清除筛选。`NavLink` 的选中态跟随页内地址并使用 `aria-current="location"`，浏览器前进/后退也会更新；窄屏导航换行、表单纵排，键盘操作保留原生链接与提交语义。这个页面仍是示例，不连接外部资料。

### 本版新增的三个可选做法

| 场景 | KAI 实现 | 使用原则 |
|---|---|---|
| 中文输入确认 | `FocusInput` 在 IME 组合输入时忽略 Enter，并保留调用方的 `onKeyDown` / composition handlers | 避免选字误提交；只有真正的 Enter 才调用 `onConfirm` |
| 可检查的过程 | `ProcessDisclosure` 展示 idle / running / success / error，详情可由用户收起，失败时可提供重试 | 产品负责真实执行、错误事实和重试安全性；组件不内置模拟流程 |
| 连续新增的内容 | `StreamViewport` 在读者位于底部附近时跟随新增内容；读者上滚后保持位置并显示返回最新内容的按钮 | 由产品传入 `updateKey`；适用于日志、活动流、生成内容，不强制用于所有页面 |

交互预览见 [`preview.html`](https://github.com/Kai1rving-2/kai-design-system/blob/main/preview.html) 中的 **REA × Claude · 交互借鉴**；源卡片为 [`components/patterns/rea-interactions.card.html`](https://github.com/Kai1rving-2/kai-design-system/blob/main/components/patterns/rea-interactions.card.html)。新模式都是 Pattern，不是 Core。它们尊重 v4 的 Quiet Base、1px 边框、graphite 行动、blue 焦点和 green 完成。

参考实现分别是 `open-claude-ui/code-examples/RichComposerWithMentions.tsx`、`useClaudeScrollPinning.ts`、`ScrollFadeContainer.tsx` 和 `McpToolDecisionCard.tsx`。本版只提取组合输入保护、滚动控制及过程状态的思路，代码和产品语义按 KAI 重写。

---

# KAI Design System v4.3 · 澄明 · 笃定 · 斜光

一套个人设计系统。主张仍然只有一句话：**设计是一种照顾。**

v4 回答的问题变了。v3 在回答「我喜欢什么」——于是把喜欢的海色、暖底、衬线、mono、诗句、斜光、极轻大字同时常开；单独看每一个都成立，组合起来却在说「看，我在设计」。v4 回答的是：

> **底层非常安静，细节非常讲究，个性只在少数地方出现。**

高级感恰恰来自：第一眼没意识到它设计了很多东西。

**来源：** v3（`../kai-design-system-v3/`，含 v2 文档、v11 展示页、Planner）是这套系统的母体；v4 是对它的一次 **subtractive redesign**——先把所有特色拿掉，确认剩下的部分好用，再一件一件加回来，只有答案是非常明确的「需要」才加。方法论参考了 Apple HIG（品牌让位于内容、系统字体用于正文与小字号 UI、颜色承担语义）与 OpenAI 设计原则（功能性、清晰、亲和）。

---

## 两层结构（v4 的宪法）

> **Neutral is the structure. Blue is the character. Green is the breath.**
> **中性是骨架，蓝色是性格，绿色是呼吸。**

### Quiet Base · 90% 的界面

尽可能没有性格。背景、文字、按钮、输入框、列表、导航、表格、表单——极其稳定、清楚、自然。Sans（Inter 与设备中文字体）、中性色、1px 边框、4px 间距。这一层唯一的任务是**消失**。

### Signature · 10% 的时刻

这里才允许：Serif、斜体、steel blue、深色引言卡、诗句、斜光、64px 的字。判断一个元素的不再是「它应该怎么更 KAI」，而是——

> **这里真的需要 KAI 出声吗？**

只要答案不是非常明确的「需要」，就不加。主色出现的次数越少，每次出现越有分量。

### 颜色的三角色（每次用色前问三句）

```text
这个页面首先应该干净、利落吗？   → 用 neutral（骨架）
这里需要表达 KAI 本身的身份吗？  → 用 blue（性格）
这里需要让界面松下来、自然一点吗？→ 才用 green（呼吸）
```

**KAI 没有 Primary Color。** v4.2 起 blue 不再承担 primary action——主行动按钮是 graphite 近黑（行动是骨架动作，用骨架的颜色）。blue 只负责：identity（wordmark、图表数据线、品牌时刻）、selected、focus、少量 link。绿色负责 fresh / success / completion。不这样压住，blue 就会重演 teal 的膨胀史。

气质溯源：**黑武士**负责结构（干练、克制、硬朗、低噪音），**独行侠蓝**负责性格（冷静、可靠、灰里带蓝，不是体育品牌的鲜蓝），**绿色清新**负责呼吸（少量、偏灰偏自然）。三个词比「主色/辅色」更有用。

---

## 三把量尺（v4 释义）

这三个词仍然不出现在界面上，但它们的意思被重新校准：

### 澄明 — 没有多余的视觉声音

不只是信息层级干净，是整个页面不再时刻宣告「我是暖色设计、我是 teal 设计」。检查：把页面截图变灰，它是否依然好用？

### 笃定 — 所有东西都像它本来就应该在那里

不是「必须 1px、必须 0 圆角」的教条，而是每个决定都站得住：4px 间距骨架、两级边框、零阴影。结构自己站得住，所以装饰有资格缺席。

### 斜光 — 冷静的系统里，偶尔有人性的温度

不再是页面上永远存在的一束渐变光。它可以是一句文案、一点 blue、一个 serif 标题、一段留白——甚至什么都没有。CSS 效果变成了设计原则。

---

## CONTENT FUNDAMENTALS · 语气（v4 不变，它是这套系统的灵魂）

**不警告，不邀功，不归咎用户。**

- 空状态是陪伴：「这里还什么都没有 / 还没关系，每件事都有它开始的时候。」
- 完成不说「成功！」，说「已经保存了，不用担心。」
- 错误先陈述事实和恢复动作。加载提示用界面正体，技术 ID 用 DM Mono，日期与进度读数用 Inter。
- **事实性失败例外（v4.2）——Truth → Recovery → Tone**：删除失败、网络失败、数据可能丢失时，先说发生了什么（「没有删掉」），再说用户怎么办（「内容还在，可以再试一次」），最后才是 KAI 的语气。温和不能代替事实；`--danger` 砖红为这类时刻保留。
- 标签用具体动词：「检索」「继续阅读」「开始第一个项目」。
- v4 语气纪律：**Sans 正体承载告知，斜体只留给 serif 签名**——toast、表单提示不再用斜体抒情。
- 不用 emoji。`○`、`→`、`↗` 保留为文字中的标点式符号；操作可用 `Icon` 的语义线性图标，并配具体动词。

## VISUAL FOUNDATIONS

- **颜色（Foundation · 骨架）**：`--page #f7f7f5`、`--surface #ffffff`（**纯白被平反**：卡片与输入用白）、`--sunken #f0f1f2`、边框两级 `#e6e8ea / #d3d7db`、文字四级冷中性 `#1f2124 / #50555b / #6b7077 / #b6b9be`（仅装饰）。text-2 比 text-3 深一级（对比度≥ 1.3 倍），说明文字和元信息不再糊成一片。文字没有色相，只有深浅。
- **颜色（Blue · 性格）**：唯一身份色 `--accent #315a75`（steel blue），一个 token 三用——白字底 7.4:1、彩字（白底 7.4:1）、选中与焦点。只负责 identity / selected / link（少量）/ focus / 品牌时刻。`--accent-deep #294b61`、`--accent-wash #e7edf1`。
- **颜色（Graphite · 行动）**：`--graphite #24272b`（白字 15:1）承担 primary button——**KAI 没有 Primary Color**。
- **颜色（Danger · 事实）**：`--danger #a0524a` 砖红，只留给事实性失败（删除失败、网络失败、数据可能丢失）。它可以几年不出现，但系统必须有这个能力。温度色 `--warm-600 #80651e` 仅 warm toast。
- **颜色（Green · 呼吸）**：`--fresh #4f806b` / `--fresh-deep #3f6753` / `--fresh-wash #e3ece7`。绿色不再是品牌主色，是 freshness accent：**完成态归绿**（任务勾选、进度线）、恢复、成功、自然场景。它不表达身份，只让界面松下来——所以它珍贵。
- **字体**　日常界面用 `--font-ui`（Inter 与设备中文字体），数字用 `--font-number`（Inter）。英文编辑标题用 `--font-editorial`（Newsreader）。原有引言和诗句保留 `--font-serif`（Source Serif 4 与系统衬线字体）。`--font-mono`（DM Mono）仅用于代码和机器标识。
- **Type Roles**　页面标题 28 / 600，区块标题 20 / 600，导语 17，长文 16，界面正文 15，短摘要 14，操作 13 / 500，辅助信息 12。英文编辑标题按场景使用 36–64px、400。优先使用 `--weight-heading`、`--weight-emphasis`、`--weight-label`、`--weight-text`。浅底保持系统默认渲染，深色面可用 `.kai-on-dark`。
- **重点与层级**（v4.4）：一屏只有一个第一眼焦点，最多三层：标题 → 导语/关键结论 → 说明。关键词用 **字重 + 颜色双通道**（`<strong>` 默认 600；标题内强调词用 `.kai-em` = accent + 600），不要只染蓝；不要把 `b/strong` 压回 500。关键事实（答案、结果、数值）用 `--text-1` 或 accent，说明文字才用 `--text-2`；标题下第一段用 Lead 17（`.kai-lead`）而不是 14px 灰字。自检：截图转灰、眨眼 1 秒，能否说出这一屏在问什么、答案在哪？
- **斜光 → 品牌时刻**：`.kai-moment` opt-in。编辑性页面（工作台首页）点灯，工具页（Planner）不点。判断：这一页是不是在替你说话？
- **边框与阴影**：容器默认 1px 两级灰，禁装饰性投影。层级靠边框深浅与底色；定位/状态 halo 可作为产品的明确例外。
- **圆角**：小框 8px、按钮 10px、主要容器 12px，图标按钮为 44px 圆形。只有完整边界的元素才套圆角；线性分隔与签名引言维持直线。
- **符号**：图标默认 18px、1.75px 圆头线条，继承文字颜色。行动图标与文字同行；单独图标操作需明确的无障碍名称。
- **动效**：通用入场仅透明度/500ms，不占用 transform，结束后不保留动画属性；最多交错 0.24s；hover 只变颜色；**v3 的「CTA 上移 1px」特权废除**——安静的界面不表演。
- **排版节奏**：断行、诗句分割线、竖线引用块保留，但全部归入 Signature 层——出现在编辑性内容里，不是每个页面的义务。

## INTERACTION · 状态合同（v4.2）

按组件的原生语义回答适用状态，不允许只有「快乐路径」。静态 Tag 不承担 selected；可选择行为由 Checkbox 等原生控件提供：

| 状态 | 所有交互组件 | 备注 |
|---|---|---|
| default | ✓ | |
| hover | ✓ | 只变底色/边框色/文字色；链接不用下划线 |
| pressed (`:active`) | ✓ | primary 加深一档、secondary 落 border-1 |
| focus-visible | ✓ | 原生焦点可见；表单 2px accent 外描边 |
| disabled | ✓ | opacity 0.4 |
| pending | 异步动作 | `<Button pending>`：native disabled + aria-busy，保留 Sans；仅加 CSS 类不构成行为保障 |
| selected | 可选择的组件 | NavLink active、Checkbox checked、任务勾选 |
| error / success | 表单 | Field 契约：label / help / error / required / aria-describedby 全关联 |

Links：`TextLink`（行内，blue + 中字重；hover 浅底；内链 → / 外链 ↗）、`NavLink`（常态中性、选中态圆角浅底）、`BackLink`（← 自带）。不用下划线表达跳转；键盘焦点保留清晰外描边。
页内区块导航传 `aria-current="location"`；普通页面导航沿用默认的 `"page"`。

## CORE 与 PATTERNS（v4.2）

- **基础组件**：Button/链接、Field/Input/Textarea/Select/Checkbox、IconButton、Surface、InlineFeedback 等，提供不包含业务名词的契约。图表属于可选专用组件，并非每个产品必须继承。
- **模式**：FocusInput、NotesArea、ReadingCard、SideCard、签名引言、TaskItem 都带场景观点；为保持兼容，旧文件路径不变，manifest 的 layer 明确标记。AsyncState / ConfirmAction / ToastHost 管理展示与交互，数据请求、权限、删除后果和幂等仍由产品提供。

## RESPONSIVE · 移动端

| 规则 | 标准 |
|---|---|
| 触控目标 | ≥ 44px（`pointer: coarse` 自动放大按钮/输入/任务行） |
| 输入字号 | 16px，防 iOS 聚焦缩放 |
| hover 补偿 | 「× 删除」等悬停操作在触屏常显 |
| 断点 | ≤760px 塌单栏；≤480px 收紧内边距 |
| 字号塌缩 | 只动 Display/Title 档；Body 以下不动 |

## DATA-VIZ · 图表语言

| 元素 | 标准 |
|---|---|
| 趋势线与柱子 | 趋势线 2px，柱子平涂，默认用 `--accent` |
| 网格 | 1px `--border-1`，只有水平线 |
| 系列 | 至多三系列；超过就拆图 |
| 标注 | 用 Inter 等宽数字。末值与刻度右对齐，空间不足时优先显示末值。窄屏柱状图降低标注密度，保留所有有效柱子 |
| 注释 | 事件用 1px 竖线和界面正体文字，时间标签留在底部 |
| 填充 | 无阴影、无渐变；折线下方允许 accent-wash 平涂 |

组件：`SparkLine / LineChart / BarChart / DataTable`。

## v4 Changelog（subtractive redesign）

以下保留早期版本的设计记录。当前字体和数字规则见页首 4.5.0。

1. **两层结构入宪**：Quiet Base 90% / Signature 10%；设计问题从「怎么更 KAI」变成「这里需要 KAI 出声吗」。
2. **颜色减法**：teal 十档 → 单一 accent 三 token（accent/deep/wash）；stone 十二档 → 四级中性文字 + 两级边框；**删除「不用纯白」教条**，Surface 用白。
3. **字体减法**：UI 默认语言改为系统 Sans（中英皆然），DM Sans 退役；Serif 收缩为签名（hero/引言/编辑内容）；Mono 收缩为纯数据——按钮、标签、toast 全部归还 Sans。
4. **Type Roles 取代字号标尺**：8 个角色各司其职；10/11px UI 字砍掉，Label 从 11px mono 大写 → 13px sans 句子大小写。
5. **68/200 降级**：hero 不再是默认，Editorial Display 44（品牌页 64/250）取而代之，普通页面 Title 28/500。
6. **斜光 → 品牌时刻**：`.kai-moment` opt-in，工具页默认不点灯。
7. **动效减法**：入场位移 14→10px，废除 CTA 上移特权；UI 斜体全部撤除，斜体只属于 serif 签名。
8. **CJK 优先**：以 PingFang SC 为先建立 UI 排版，Latin 跟随——修复 v3 中西混排的 x-height 与字面率错位感。

### v4.1 · 三角色颜色结构

9. **颜色从「一个主色」变成「三种分工」**：中性是骨架，蓝色是性格，绿色是呼吸（Neutral is the structure. Blue is the character. Green is the breath.）。teal 退役，accent 改为 steel blue `#315a75`（对比度 7.4:1，比原 teal 更高）；新增 freshness green `#4f806b`，**完成态（勾选、进度）归绿**；中性系转冷（黑武士骨架）。每次用色前问三句：干净利落→neutral，表达身份→blue，松一口气→green。

### v4.2 · Hardening

10. **无主色化**：blue 卸下 primary action；主行动按钮改 graphite `#24272b`（白字 15:1）。**KAI 没有 Primary Color**——不压住，blue 就会重演 teal 的膨胀史。
11. **v3 残留清扫**：demo 里的 `variant="ghost"`、「hover 上移 1px」文案、规范文字里的 teal 提法全部清除；README / 组件 API / demo 三者口径一致。
12. **状态合同**：default / hover / pressed / focus-visible / disabled / pending（+selected / error / success）全组件覆盖；新增 `TextLink` / `NavLink` / `BackLink`。
13. **Field 契约**：Input / Select 补齐 label 关联、help、error、required、aria-describedby、aria-invalid。
14. **Toast 语义化**：role="status" + aria-live，支持动作按钮与关闭；新增 danger 温度。
15. **错误文案原则**：Truth → Recovery → Tone——温和不能代替事实，`--danger #a0524a` 为事实性失败保留。
16. **Core / Patterns 分层**：FocusInput 降级为 Pattern（KAI 产品模式，非通用控件）。
17. **圆角实验**：原 v4 曾对照硬边与柔面。本变体根据使用反馈采用小框 8px、按钮 10px、主要容器 12px；对照卡展示 8/12/16px 的容器效果，仍不加装饰阴影。

## Index

```
styles.css                    全局入口（唯一需要链接的文件）
fonts/                        Inter、Newsreader、Source Serif 4、DM Mono 本地 WOFF2（OFL）
tokens/                       colors / typography / spacing / motion / base
components/components.css     全部组件类（.kai-*）
components/core/              Button · Icon · IconButton · Surface · TextLink · NavLink · BackLink
                              FilterChip · SegmentedControl · StatusBadge
components/forms/             Field · Input · Textarea · Select · Checkbox · NotesArea（可选模式）
components/content/           Tag · VerseDivider · Blockquote · StatCard · ReadingCard · SideCard
components/feedback/          InlineFeedback · Toast · ToastDark · EmptyState
components/tasks/             TaskItem · ProgressLine
components/charts/            SparkLine · LineChart · BarChart · DataTable
components/patterns/          FocusInput · AsyncState · ConfirmAction · ToastHost
                              ProcessDisclosure · StreamViewport
guidelines/                   规范卡（两层结构 / 三角色 / Type Roles / 图表语言 / 实验……）
ui_kits/weekly-notes/         每周笔记（长文、图表与任务组合）
ui_kits/studio-home/          工作台首页（品牌页示范：kai-moment 点亮）
ui_kits/daily-planner/        今日 Planner（工具页示范：全安静）
ui_kits/daily-planner-mobile/ Planner 移动版（390 触控）
ui_kits/research-flow/        检索流程（Surface 层级、Tooltip、状态恢复）
preview.html                  单文件全系统预览（构建产物）
```

## v4.3 · 消费与行为契约

90/10 是品牌强调原则。长文可独立启用阅读排版。数字、时间和操作提示使用 Inter 与设备中文字体，代码与机器 ID 使用 DM Mono。必要的小字号文本在 page/surface 上的目标对比度至少 4.5:1，text-4 仍只作装饰。

### 生产接入

包入口为 `index.js`，对应 `index.d.ts`；推荐由 Vite 等现代 bundler 消费。样式入口仍为 `styles.css`。`_ds_bundle.js` 是供浏览器演示使用的全局 React bundle，不是生产模块入口。React 18/19 为 peer dependency。

```tsx
import { Button, Input, Textarea, InlineFeedback } from 'kai-design-system';
import 'kai-design-system/styles.css';
// Button 默认 type="button"；表单提交必须显式传 type="submit"。
<Button type="submit" pending={saving}>保存</Button>
<Input label="名称" help="帮助" error={error} value={name} onChange={onChange} />
```

MapLibre 或 Canvas 等需要在 JavaScript 中读取色值时，可使用 `import { colorTokens, colorChannels } from 'kai-design-system/tokens'`。

原生属性、ref 与自定义 className 受类型检查。Input/Select/Textarea 的 className/style 保持 v4.2 的 **Field 外层**含义，`controlClassName` 指向原生控件。Field 合并描述 ID，只引用真实呈现的内部提示；error 暂时替代 help。

仅导入 CSS 的项目仍需自己实现 disabled、busy、标签关联等行为；不能把 `.is-pending` 当作键盘操作保障。使用组件可自动获得这些契约。静态 Tag 不用于选择；布尔字段用 Checkbox，筛选切换用 FilterChip。

### 可追踪复制

不需要 npm 发布也可采用受控复制：

```sh
npm run build
node scripts/vendor.mjs /path/to/product/src/styles/kai
node scripts/vendor.mjs /path/to/product/src/styles/kai --check
```

原型副本使用 `node scripts/export-prototype.mjs /path/to/project/_ds/kai-design-system --mode static-react`；原生 HTML 原型选择 `--mode html`。追加 `--check` 比较快照与当前源。首次接管既有原型时，用 `--adopt-from /path/to/verified-original-source` 逐文件校验原来源；不要直接覆盖来源不明或被手改的资源。该路径为原型生成消费提示与资源快照，产品模块复制仍使用 vendor。

生成 `.kai-source.json` 记录版本与逐文件哈希。后续同步会拒绝覆盖消费端被手改的 vendored 文件；产品覆盖放在独立 app.css 中。修改 `tokens/colors.json` 后构建，CSS、JS 和类型会同步生成；MapLibre/Canvas 的适配由产品使用 JS token 完成。不要再手工复制 hex。

### 组合规则

- `Surface` 只负责表面、边框和 padding；`outline` 外框、`soft` 内层、`plain` 无框。宿主决定位置、滚动、宽高、modal/non-modal 和焦点。非模态地图面板不加焦点陷阱；模态场景另行验证。
- `.kai-title/.kai-heading/.kai-body/.kai-caption` 提供文本组合；`.kai-stack/.kai-actions` 提供最小布局。产品仍决定密度和页面结构。
- 760px 下 display/editorial 收缩，480px 下 title 和 page padding 收缩；Body 不缩小。coarse pointer 下普通输入/textarea 至少 16px，独立小操作按 44px 命中区处理；行内文本链接不强制变成大按钮。
- `InlineFeedback` 的 info/success/warning/error 描述事实；文案先事实再恢复。Toast 保留旧 temp 别名兼容；中性完成通知可使用 gentle，不强制每次完成都用绿色。
- `ToastHost` 的 error/warning 持续至用户关闭，其他通知默认 5 秒，鼠标悬停、焦点进入、页面隐藏时暂停。需要用户操作的失败不能只放短暂通知。
- `AsyncState` 不拉取数据；`ConfirmAction` 不决定能否删除。产品负责无空间、权限、部分保存、重试和事务语义。

### 维护检查

```sh
npm run build
node scripts/export-prototype.mjs designs/mavericks-colors/_ds/kai-design-system --mode static-react
npm run release:check
```

第二步刷新仓库内配色示例的受管副本。最后一步检查产物、类型、测试、主题、模板与该副本的一致性。

build 从源组件/类型生成入口、manifest、bundle、颜色 token 并刷新预览的公共 CSS 和组件 bundle。类型契约交给 TypeScript；adherence 仅保留可确信的规则，不再误拒绝原生属性。

离线审查可设 `KAI_TOOLCHAIN_ROOT=/path/to/existing/react-project` 借用已有 React/TypeScript/esbuild（或 Vite 内置 esbuild）；通常在系统目录安装 package.json 的开发依赖即可。构建不读取账号或环境凭据。
