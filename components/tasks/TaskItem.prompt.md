待办使用 Checkbox 和紧凑的界面正文。完成后保留普通底色，用绿色勾选和删除线提示完成。删除操作可通过悬停、键盘聚焦或触屏访问。
```jsx
<TaskItem text="整理首页草图" done={done} onToggle={toggle} onDelete={remove} />
```
列表容器用 .kai-task-list（1px 缝隙当分隔线）。
