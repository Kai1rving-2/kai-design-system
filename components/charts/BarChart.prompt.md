柱状图用强调色平涂，Inter 等宽数字标在柱子外侧，负数在基线下方。
```jsx
<BarChart data={[{ label: '一', value: 2.1 }, { label: '二', value: 3.4 }]} />
```
窄屏按可用宽度减少标签，保留所有有效柱子。长数值可用 formatValue 指定格式，用 summary 提供简短说明。时间序列优先用 LineChart。
