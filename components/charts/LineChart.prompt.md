单系列折线图用 2px 趋势线、1px 水平网格与 Inter 等宽数字。末值与刻度右对齐，位置接近时优先保留末值。
```jsx
<LineChart data={weekly} labels={['5月', '8月']}
  annotation={{ index: 7, label: '政策声明日' }} />
```
需要小数或千位分隔符时传 formatValue。用 summary 解释趋势，事件标注保持简短。缺失的样本会断开趋势线。
