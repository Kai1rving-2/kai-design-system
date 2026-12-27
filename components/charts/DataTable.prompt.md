数字列设置 `align` 为 `right`，单元格使用 Inter 等宽数字和右对齐。机器标识可用 `<code className="kai-code">`。
```jsx
<DataTable columns={['轮次', '特征', 'AUC']} align={{ 特征: 'right', AUC: 'right' }}
  rows={[['第 4 轮', '48', '0.812']]} />
```
窄屏先核对长数值和列宽。必要时为表格单独提供横向滚动区域。
