# SPEC-003：笔记列表标题栏滚动隐藏

**关联规格书**: [SPEC-001](./SPEC-001-notes-app-mvp.md)
**状态**: 草案

---

## 1. 问题

移动设备上笔记列表的搜索和新建按钮区域（标题栏）固定在顶部，向下滚动查看笔记条目时占据宝贵的垂直空间。

```
初始状态                        滚动后（期望）
┌─────────────────────┐         ┌─────────────────────┐
│ 🔍 [搜索]  [+ 新建] │ ← 可见  │  (隐藏)              │
├─────────────────────┤         ├─────────────────────┤
│ 笔记 1              │         │ 笔记 1              │
│ 笔记 2              │         │ 笔记 2              │
│ 笔记 3              │         │ 笔记 3              │
│ ...                 │         │ ...                 │
```

---

## 2. 方案

### 2.1 方案选择

采用方案 A：`position: sticky` + 滚动方向判断。监听滚动方向，向下滚时标题栏向上滑出（`-translate-y-full`），向上滚时滑回（`translate-y-0`）。CSS transform 硬件加速，不影响布局回流。

### 2.2 设计决策

- **仅 sticky + transform**，不改变 `position: static` 或 `display: none`，避免列表内容突跳
- **方向判定**：依赖 `useRef` 记录上一次 `scrollTop`，每次 `onScroll` 与之比较
- **同一个滚动容器**：标题栏必须与笔记列表项位于同一 `overflow-y-auto` 容器内，`sticky top-0` 才能生效
- **移动端优先**：桌面端可做可不做，本规格书仅覆盖移动端的 Sheet 面板

### 2.3 实现

#### 新增 hook：`useScrollHide`

**文件**：`hooks/use-scroll-hide.ts`

```ts
'use client';

import { useRef, useState, useCallback } from 'react';

export function useScrollHide() {
  const prevScrollRef = useRef(0);
  const [hidden, setHidden] = useState(false);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const curr = e.currentTarget.scrollTop;
    if (curr <= 0) {
      setHidden(false);
    } else {
      setHidden(curr > prevScrollRef.current);
    }
    prevScrollRef.current = curr;
  }, []);

  return { hidden, handleScroll };
}
```

**关键逻辑**：
- `scrollTop <= 0` → 已到顶部，标题栏始终显示
- `scrollTop > 上次值` → 向下滚动，隐藏
- `scrollTop <= 上次值` → 向上滚动，显示

#### 修改 `app/notes/layout.tsx`

移动端 Sheet 中的布局结构调整：将标题栏移入 `overflow-y-auto` 滚动容器内，与 NoteList 共享滚动上下文。

**当前结构**：
```tsx
<div className="flex flex-col h-full">
  <div className="p-3 space-y-3"> … 标题栏（不滚动）</div>
  <div className="flex-1 overflow-y-auto"> … NoteList</div>
  <nav>…</nav>
</div>
```

**修改后**：
```tsx
<div className="flex flex-col h-full relative">
  <div className="flex-1 overflow-y-auto" onScroll={handleScroll}>
    <div className={`sticky top-0 z-10 bg-background transition-transform duration-200 ${
      hidden ? '-translate-y-full' : 'translate-y-0'
    }`}>
      <div className="p-3 space-y-3">
        <SearchInput value={mobileSearchQuery} onChange={setMobileSearchQuery} />
        <Button className="w-full" onClick={() => { createNote.mutate(); setMobileSheetOpen(false); }}>
          <Plus className="size-4 mr-1.5" /> 新建笔记
        </Button>
      </div>
    </div>
    {mobileDisplayNotes.map((note) => (
      <NoteListItem
        key={note.id}
        note={note}
        active={note.id === activeId}
        onClick={() => {
          setMobileSheetOpen(false);
          router.push(`/notes/${note.id}`);
        }}
      />
    ))}
  </div>
  <nav className="border-t border-border p-2 space-y-1 shrink-0">
    <Button variant="ghost" className="w-full justify-start text-sm h-11" asChild>
      <a onClick={() => setMobileSheetOpen(false)} href="/trash"><Trash2 className="size-4 mr-2" /> 回收站</a>
    </Button>
    <Button variant="ghost" className="w-full justify-start text-sm h-11" asChild>
      <a onClick={() => setMobileSheetOpen(false)} href="/settings"><Settings className="size-4 mr-2" /> 设置</a>
    </Button>
  </nav>
</div>
```

**关键点**：
- 标题栏与笔记列表项在同一 `overflow-y-auto` 容器内，`sticky top-0` 生效
- 标题栏的 sticky 容器维持 `bg-background` 背景，`z-10` 防止笔记项穿透
- 导航栏(`nav`)在滚动容器外，不随列表滚动

---

## 3. 变更清单

| 文件 | 操作 | 说明 |
|------|------|------|
| `hooks/use-scroll-hide.ts` | 新增 | 滚动方向判定 hook |
| `app/notes/layout.tsx` | 修改 | Sheet 中标题栏添加 sticky + transform |

预计新增代码量：~25 行。

---

## 4. 验收标准

- [ ] 移动端 Sheet 中，向下滚动笔记列表时标题栏向上滑出隐藏
- [ ] 向上滚动时标题栏滑回显示
- [ ] 滚动到顶部时标题栏保证可见
- [ ] 搜索输入和新建按钮在隐藏后重新出现时功能正常
- [ ] 桌面端 Sidebar 行为不变
