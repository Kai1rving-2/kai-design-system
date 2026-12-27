统计卡用小标签说明主值。主要数字用 Inter 比例数字，单位用 13px 正文，变化量用等宽数字。项目名使用 20px 标题。多张卡可放在 `.kai-stat-stack` 中。
```jsx
<div className="kai-stat-stack">
  <StatCard label="当前项目" value="分歧提取器" delta="进行中" />
  <StatCard label="本周专注" value={14} sub="小时" delta="较上周 +2.3h" />
  <StatCard label="收入" value="12,345.67" numeric sub="元" />
</div>
```
数字和普通十进制字符串自动突出。金额、百分比等格式化数值传 `numeric`。纯数字项目名传 `numeric={false}`。保留原值与单位，不在组件内重写业务格式。
