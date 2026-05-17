# SPEC-003 审计报告

**审计日期**: 2026-05-17

---

## CRITICAL

**C-1 — sticky 与滚动容器分离**

当前 Sheet 中搜索区域和 NoteList 是两个单独的 flex 子项，搜索区域不在滚动容器内，`sticky top-0` 不会生效。

**修复**：将搜索区域移入 `flex-1 overflow-y-auto` 容器内作为 sticky 元素，与 NoteList 共享滚动上下文。搜索结果区域恢复原位。

---

## HIGH

**H-1 — `useScrollHide` 滚动帧 re-render**

每次滚动触发 `setHidden` → 组件重渲染。MVP 可接受，后续可优化为 `useRef` + DOM 直接操作。

---

## 审计结论

一个 CRITICAL 问题（布局结构），修复后方可实现。
