# SPEC-002：多端同步修复规格书

> 基于 [调查报告](./investigation-websocket-failure.md)，修复多设备笔记内容同步问题

**关联调查**: investigation-websocket-failure.md
**关联规格书**: [SPEC-001](./SPEC-001-notes-app-mvp.md)
**关联计划**: [PLAN-001](./PLAN-001-cf-deployment-fixes.md)
**状态**: 草案

---

## 1. 问题定义

### 1.1 现象

设备 A 编辑笔记后，设备 B 打开同一条笔记，编辑器为空白。多端之间完全无法同步内容。

### 1.2 根因

两条路径共同导致：

| # | 缺失项 | 说明 |
|---|--------|------|
| ① | sync Worker 未部署 | WebSocket `/api/sync/*` 端点不存在，Yjs 状态无法在客户端与服务端之间传输 |
| ② | 无 REST 回填机制 | 客户端代码没有任何地方从 D1 拉取 `canonical_markdown` 来初始化本地 Y.Doc |

当前数据流：

```
设备 A（写）                               设备 B（读）
  │                                          │
  ├─ Y.Text 更新 ✓                           ├─ y-indexeddb 从 IndexedDB 加载
  ├─ canonical → PUT D1 ✓                    │   └─ 首次打开 → 空 Y.Doc ❌
  └─ ws → DO → D1 ❌ (sync Worker 不存在)     └─ 无 REST 回填逻辑 ❌
```

**结论**：即使 REST API 写入路径通畅，加载路径完全依赖本地 IndexedDB。设备 B 首次打开笔记时永远拿到空文档。

---

## 2. 方案设计

### 2.1 总体思路

分两个阶段修复，先打通基本同步能力，再恢复实时推送。

```
Phase 1（本规格书）: REST 回填 → 打开笔记时从 D1 加载内容
Phase 2（后续）:    WebSocket 实时同步 → 部署 sync Worker + DO
```

### 2.2 Phase 1：REST 回填（本规格书范围）

**核心思路**：在 Y.Doc 初始化完成后，检测内容是否为空，若为空则从 REST API 拉取 `canonical_markdown` 回填。

```
打开笔记
  │
  ├─ y-indexeddb 加载 IndexedDB
  │   ├─ 有本地数据 → 显示 ✓
  │   └─ 无本地数据 → Y.Text 为空
  │       └─ GET /api/notes/:id → canonical_markdown
  │           └─ Y.Text.insert(0, canonical_markdown) ✓
```

**关键设计决策**：

- **以 IndexedDB 为准**。IndexedDB 存储 Yjs 二进制，比 D1 的 `canonical_markdown` 更完整（保留 CRDT 元数据）。本地有数据时绝不覆盖。
- **仅在 Y.Text 为空时回填**。避免覆盖本地未同步的编辑。
- **回填时机**：y-indexeddb 的 `synced` 事件之后。此时 IndexedDB 已完成加载，可以准确判断本地是否有数据。

### 2.3 Phase 2：WebSocket 实时同步（不在本规格书范围）

- 部署 `worker/index.ts` 为独立 Worker
- 补充 `wrangler.jsonc` 的 `durable_objects` binding、migration、`AUTH_TOKEN` 变量
- 配置 `/api/sync/*` 路由转发

Phase 1 完成后，即使没有 Phase 2，用户手动刷新页面也能看到另一个设备的编辑内容。

---

## 3. 详细方案

### 3.1 新增 API：`GET /api/notes/:id`

**文件**：`app/api/notes/[id]/route.ts`（现有文件，新增 GET handler）

```ts
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await authenticate(request))) { ... }
  const db = await getDB();
  const { id } = await params;
  const note = await db
    .prepare("SELECT id, title, canonical_markdown, updatedAt, createdAt FROM notes WHERE id = ?1 AND deleted = 0")
    .bind(id)
    .first();
  if (!note) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "笔记不存在", status: 404 } },
      { status: 404 },
    );
  }
  return NextResponse.json(note);
}
```

### 3.2 客户端 API 函数

**文件**：`lib/api.ts`

```ts
// GET /api/notes/:id
export function fetchNote(id: string) {
  return request<NoteDetailDTO>(`/notes/${id}`);
}
```

### 3.3 Y.Doc 初始化与回填

**文件**：`lib/yjs/provider.ts`

在 `createYjsDoc` 中，doc 创建后监听 `indexeddb` 的 `synced` 事件。完成后检查 Y.Text 是否为空，若为空则从 REST API 回填。

> `createYjsDoc` 被 `retainYjsDoc` / `releaseYjsDoc` 包装调用（60s 延迟销毁），回填逻辑在首次创建 doc 时触发一次，后续缓存命中时不再重复执行。

```ts
export function createYjsDoc(noteId: string): Y.Doc {
  const cached = docCache.get(noteId);
  if (cached) return cached.doc;

  const doc = new Y.Doc();
  const indexeddb = new IndexeddbPersistence(`yjs-${noteId}`, doc);

  let provider: WebsocketProvider | null = null;
  const token = getToken();
  if (token) {
    provider = new WebsocketProvider(
      getWsBase() + '/api/sync',
      noteId,
      doc,
      { params: { token } },
    );
  }

  docCache.set(noteId, { doc, provider, indexeddb });

  // 回填逻辑：IndexedDB 空时从 D1 拉取 canonical_markdown
  indexeddb.whenSynced.then(() => {
    const ytext = doc.getText('content');
    if (ytext.length > 0) return;                 // 本地有数据，不覆盖
    return fetchNote(noteId).then((note) => {
      if (note.canonical_markdown) {
        doc.transact(() => {
          ytext.insert(0, note.canonical_markdown);
        });
      }
    }).catch(() => {
      // 离线或 API 不可用 — 静默降级，保留空白编辑器
    });
  });

  return doc;
}
```

**关键点**：
- `indexeddb.whenSynced` 返回 Promise，在 IndexedDB 完成加载后 resolve，之后才能准确判断本地是否有数据
- `ytext.length > 0` 保证不覆盖本地已有数据
- `doc.transact()` 保证回填操作被 y-indexeddb 持久化
- 回填失败静默降级（无网络时空白编辑器，联网后可刷新重试）

### 3.4 新增 `NoteDetailDTO` 类型

**文件**：`lib/types.ts`

`NoteDTO` 用于列表，包含 `excerpt`（前 100 字摘要）而非完整正文。需要新增一个独立类型用于 `fetchNote` 的返回值：

```ts
export interface NoteDetailDTO {
  id: string;
  title: string;
  canonical_markdown: string;
  updatedAt: string;
  createdAt: string;
}
```

---

## 4. 变更清单

| 文件 | 操作 | 说明 |
|------|------|------|
| `app/api/notes/[id]/route.ts` | 修改 | 新增 GET handler |
| `lib/api.ts` | 修改 | 新增 `fetchNote` 函数 |
| `lib/types.ts` | 修改 | 新增 `NoteDetailDTO` 接口 |
| `lib/yjs/provider.ts` | 修改 | 新增 `whenSynced` 监听 + 回填逻辑 |

预计新增代码量：~50 行。

---

## 5. 边界情况

| 场景 | 行为 |
|------|------|
| 设备 A 离线编辑后联网 | IndexedDB 有数据 → 不触发回填，`handleCanonicalFlush` 将最新内容 PUT 到 D1 |
| 设备 B 首次打开已有笔记 | IndexedDB 为空 → 触发回填，从 D1 加载 |
| 设备 B 离线时首次打开 | 回填请求失败 → 空白编辑器，联网后刷新页面触发回填 |
| IndexedDB 数据比 D1 旧 | IndexedDB 有数据 → 不触发回填，保留本地版本（后续可通过 WebSocket sync 解决冲突） |
| 设备 A 和设备 B 同时编辑 | Phase 1 不解决冲突；各设备独立保存到 D1，后保存者覆盖。Phase 2 通过 CRDT 解决 |

---

## 6. 验收标准

- [ ] 设备 A 新建笔记并编辑内容，设备 B 打开同一条笔记，编辑器显示设备 A 的内容
- [ ] 设备 A 编辑已有笔记，设备 B 刷新页面后看到最新内容
- [ ] 本地 IndexedDB 已有数据的笔记不被回填覆盖
- [ ] 离线环境下首次打开笔记不崩溃（空白编辑器降级）
- [ ] `GET /api/notes/:id` 鉴权正常（无 token 返回 401）
- [ ] 现有功能无回归（新建笔记、编辑、删除、回收站恢复）

---

## 7. 后续工作

- **Phase 2**：部署 sync Worker（`worker/index.ts` + DO），实现 WebSocket 实时双向同步
- Phase 2 完成后，DO 的 `Y.encodeStateAsUpdate` 推送将替代 REST 回填作为首选初始化路径，REST 回填保留为降级兜底
