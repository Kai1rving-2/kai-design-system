文章卡展示标签、日期、标题、导语与短摘要。提供真实的 readHref 后才显示阅读链接。
```jsx
<ReadingCard tag="量化研究" date="2026.05.17" title="标题"
  lead={<>首句在此断行，<br />让读者停住。</>} readTime="约 12 分钟">
  摘要正文……
</ReadingCard>
```
标题为界面正体 20 / 600，导语 17px，短摘要 14px。日期与时长用 Inter 等宽数字。进入全文后用 `.kai-prose`。readLabel 使用具体动词，不用 `#` 充当目标。
