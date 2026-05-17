# SPEC-002 审计报告

**审计对象**: [SPEC-002-sync-fix.md](./SPEC-002-sync-fix.md)
**审计日期**: 2026-05-17
**状态**: 待修复

---

## 审计摘要

| 级别 | 数量 |
|------|------|
| CRITICAL | 2 |
| HIGH | 1 |
| MEDIUM | 1 |
| LOW | 1 |

---

## 审计发现

### CRITICAL

#### C-1 — `fetchNote` 返回类型与 DTO 不匹配

**位置**：规格书 §3.2（`lib/api.ts`）、§3.4（`lib/types.ts`）

**问题**：规格书指定 `fetchNote` 返回 `NoteDTO`，但 `NoteDTO`（`types.ts:13-20`）的字段是 `excerpt`（`substr(canonical_markdown, 1, 100)` 的别名），而非 `canonical_markdown`。`GET /api/notes/:id` 返回的 SQL 字段为 `canonical_markdown`（全文本），类型不兼容。规格书 §3.3 中 `note.canonical_markdown` 在 TypeScript 严格模式下会编译失败。

**影响**：TypeScript 编译报错，阻塞 CI。

**修复方向**：新增 `NoteDetailDTO` 接口（含 `canonical_markdown`，不含 `excerpt`、`deleted`），`fetchNote` 使用新类型。

---

#### C-2 — 未考虑 `fix/data-integrity-and-yjs-lifecycle` 分支的重构

**位置**：规格书 §3.3（`lib/yjs/provider.ts`）

**问题**：规格书基于 `main` 分支的 `provider.ts`，引用 `createYjsDoc` / `destroyYjsDoc`。PR #2（`fix/data-integrity-and-yjs-lifecycle`）已合入 `main`，该分支将 `provider.ts` 重构为 `retainYjsDoc` / `releaseYjsDoc` 模式，`createYjsDoc` 已改为私有函数且签名可能变化。按当前规格书实现会产生合并冲突或逻辑断裂。

**影响**：合并冲突，或回填逻辑落在已重构的代码路径之外。

**修复方向**：规格书应注明回填逻辑放置在 `retainYjsDoc` 内部（或其所调用的内部 `createYjsDoc`），明确与 retain/release 模式的结合点。

---

### HIGH

#### H-1 — 手动 Promise 模式冗余，`whenSynced` 更简洁

**位置**：规格书 §3.3（`lib/yjs/provider.ts`）

**问题**：y-indexeddb 实例已内置 `whenSynced: Promise<IndexeddbPersistence>` 属性。规格书使用手动构造 Promise + `once('synced')` 模式，代码冗余。

**当前写法**（~5 行）：
```ts
await new Promise<void>((resolve) => {
  if (indexeddb.synced) resolve();
  else indexeddb.once('synced', resolve);
});
```

**建议写法**（1 行）：
```ts
await indexeddb.whenSynced;
```

**影响**：代码冗余，不阻塞功能。

**修复方向**：替换为 `await indexeddb.whenSynced`。

---

### MEDIUM

#### M-1 — `ytext.insert(0, ...)` 无长度上限保护

**位置**：规格书 §3.3（`lib/yjs/provider.ts`）

**问题**：极端场景下（数 MB markdown），单次 `doc.transact` 插入大量文本可能触发 IndexedDB 事务大小限制。当前使用场景为个人笔记，文本量通常不大，实际风险低。

**影响**：极端场景下事务失败，被 try/catch 静默捕获，用户看到空白编辑器。

**修复方向**：MVP 可暂不处理；后续可加入分块插入或大小检查。

---

### LOW

#### L-1 — 回填期间无 loading 提示

**位置**：规格书 §3.3（`lib/yjs/provider.ts`）

**问题**：回填请求在飞行期间，用户会短暂看到空白编辑器。Phase 1 可暂不处理。

**影响**：用户体验有短暂白屏，不影响功能。

**修复方向**：后续加入骨架屏或加载指示器。

---

## 审计结论

规格书总体设计合理，REST 回填方案是最小改动打通多端同步的正确选择。**C-1、C-2、H-1 必须在进入实现阶段前修复**。M-1、L-1 可在后续迭代中处理。
