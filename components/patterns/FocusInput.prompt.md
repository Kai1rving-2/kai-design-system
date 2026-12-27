FocusInput 是用于确定当天重点的单行输入模式。
普通字段使用 Input。
```jsx
<FocusInput value={v} onChange={e => setV(e.currentTarget.value)} onConfirm={() => save(v)}
  eyebrow="今天最重要的一件事" prompt="只有一件。" />
```
输入与占位文字均用界面正体，字号跟随页面标题，字重 400，居中排列。一屏只出现一次。
eyebrow / prompt / hint 都是 props，别的产品可以换成自己的问题。
