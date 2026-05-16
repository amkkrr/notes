# 📋 SPEC-001：笔记应用 MVP · 技术规格书

**关联决策文档**: [决策记录链接](https://www.notion.so/fed42eefc5014c0a85d85e9e50af919b)
**UI 设计规范**: [设计规范链接](https://www.notion.so/0e897f43559e4bc38dd7f70b1a24c7ce)

> 版本：1.0 · 最后更新：2026-05-16
> 状态：草案

---

## 1. 项目概述

### 1.1 目标

构建一个**面向个人使用**的轻量级笔记 Web 应用（PWA），以纯文本 / Markdown 为内容形态，支持**多端实时同步**与**离线编辑**，基于 CRDT（Yjs）实现自动合并。

### 1.2 核心约束

| 约束 | 说明 |
|------|------|
| 使用场景 | 仅个人使用，不支持多人协作与权限模型 |
| 内容形态 | 纯文本 / Markdown，**MVP 不做富文本** |
| 同步方式 | CRDT（Yjs）+ WebSocket 实时同步，Durable Objects 做 room 服务 |
| 离线能力 | 断网可查看与编辑；联网后自动同步收敛 |
| 运行环境 | MVP 全量 Cloudflare（Pages + Workers + Durable Objects + D1） |
| 鉴权 | 预共享 token，WebSocket 握手即鉴权 |
| 界面语言 | 中文 |
| 设计规范 | 严格遵循前端 UI 设计规范（OKLCH 调色板、shadcn/ui、Lucide 图标等） |

### 1.3 不在范围内（MVP）

- 富文本编辑器（块编辑器、所见即所得）
- 端到端加密（E2EE）
- 多人协作与复杂权限模型
- 附件 / 图片上传（R2 后续引入）
- 邮箱 / OAuth 登录
- 云端 revision 历史
- 标签 / 文件夹层级组织

---

## 2. 技术栈

| 层级 | 选型 | 说明 |
|------|------|------|
| 框架 | Next.js (App Router) + React + TypeScript | strict 模式 |
| 适配器 | @opennextjs/cloudflare | Next.js → Cloudflare Workers |
| CRDT | Yjs + y-indexeddb + y-websocket | 离线持久化 + 实时同步 |
| 编辑器 | CodeMirror 6 + y-codemirror.next | Markdown 编辑 + Yjs 绑定 |
| 状态管理 | TanStack Query (React Query) | 笔记列表等异步数据 |
| URL 状态 | nuqs | 笔记 ID、搜索词、视图模式 |
| 本地存储 | IndexedDB（idb + y-indexeddb） | 离线优先 |
| 云端数据库 | Cloudflare D1 (SQLite) | 元数据 + canonical_markdown |
| 实时同步 | Cloudflare Durable Objects | WebSocket room，noteId = roomId |
| 部署 | Cloudflare Pages | 静态资源 + Workers |
| UI 组件 | shadcn/ui | 严格遵循 UI 设计规范 |
| 样式 | Tailwind CSS v4 | OKLCH 调色板 |
| 图标 | Lucide React | 线性 1.5 线宽 |
| 字体 | Inter（正文）+ JetBrains Mono（等宽） | tabular-nums |
| 暗色模式 | next-themes | 跟随系统 + 手动切换 |
| Toast | Sonner | 桌面 top-right、移动 top-center |
| PWA | Serwist | 离线缓存策略 |

---

## 3. 数据模型

### 3.1 D1 表结构（云端）

```sql
-- 笔记表
CREATE TABLE notes (
  id          TEXT PRIMARY KEY,           -- UUID
  title       TEXT NOT NULL DEFAULT '',   -- 从正文首行派生
  canonical_markdown TEXT NOT NULL DEFAULT '', -- 迁徙/搜索基准
  updatedAt   TEXT NOT NULL,              -- ISO 8601，客户端实时保存时更新
  createdAt   TEXT NOT NULL,              -- ISO 8601
  deleted     INTEGER NOT NULL DEFAULT 0  -- 0/1 软删除
);

-- 索引
CREATE INDEX notes_deleted_updatedAt ON notes (deleted, updatedAt);
CREATE INDEX notes_updatedAt ON notes (updatedAt);
```

**字段说明**：

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | TEXT | 是 | UUID，主键，客户端生成 |
| `title` | TEXT | 是 | 用于列表/搜索；MVP 默认从正文首行派生 |
| `canonical_markdown` | TEXT | 是 | Yjs doc 导出的纯文本，作为迁徙与搜索的基准数据面 |
| `updatedAt` | TEXT | 是 | ISO 8601，排序与增量拉取依据 |
| `createdAt` | TEXT | 是 | ISO 8601 |
| `deleted` | INTEGER | 是 | 软删除标记，0 = 正常，1 = 已删除 |

> **可选派生字段**：`excerpt`（TEXT）— 前 N 字摘要，用于列表性能与预览。MVP 是否引入视性能而定。

### 3.2 IndexedDB 结构（本地）

```typescript
// Yjs 持久化（y-indexeddb 自动管理）
// Store name: yjs-{noteId}
// 存储内容: Yjs doc snapshot + pending updates 队列

// 笔记元数据（手动管理，用于列表渲染）
interface LocalNoteMeta {
  id: string;                    // 与 D1 notes.id 一致
  title: string;                 // 派生自正文首行
  excerpt: string;               // 前 100 字摘要
  updatedAt: string;             // ISO 8601
  createdAt: string;             // ISO 8601
  deleted: boolean;              // 软删除
  syncStatus: 'synced' | 'pending' | 'local_only';
}
```

### 3.3 Yjs Doc 结构

```typescript
// 每篇笔记对应一个 Y.Doc
const ydoc = new Y.Doc();

// 正文内容：单个 Y.Text
const ytext = ydoc.getText('content');
// ytext 直接绑定到 CodeMirror 6
```

- **一篇笔记 = 一个 Y.Doc = 一个 Durable Object room**
- Y.Text 为 Yjs 的 CRDT 文本类型，支持并发插入/删除的自动合并
- CodeMirror 6 通过 `y-codemirror.next` 绑定，编辑操作直接映射为 Yjs 操作

---

## 4. 同步架构

### 4.1 整体架构

```
┌──────────────────────────────────────────────────────────┐
│  浏览器 A（离线优先）                                      │
│  ┌──────────┐   ┌──────────────┐   ┌──────────────────┐ │
│  │ CodeMirror│──▶│ Y.Doc (内存)  │──▶│ y-indexeddb      │ │
│  │ 编辑器    │◀──│ + y-codemirror│   │ (离线持久化)      │ │
│  └──────────┘   └──────┬───────┘   └──────────────────┘ │
│                         │ Yjs updates (Uint8Array)       │
└─────────────────────────┼────────────────────────────────┘
                          │ WebSocket
                ┌─────────▼──────────┐
                │  Durable Object     │
                │  (noteId = roomId)  │
                │  ┌───────────────┐  │
                │  │ Y.Doc (服务端) │  │
                │  │ 广播 updates   │  │
                │  └───────┬───────┘  │
                └──────────┼──────────┘
                           │ 定期 flush
                ┌──────────▼──────────┐
                │  Cloudflare D1       │
                │  notes 表            │
                │  (canonical_markdown)│
                └─────────────────────┘
```

### 4.2 Durable Object Room 服务

| 职责 | 说明 |
|------|------|
| Room 标识 | `noteId` = `roomId`，一篇笔记一个 Durable Object 实例 |
| WebSocket 管理 | 接受连接、鉴权（握手阶段验证 token）、维护活跃连接列表 |
| Update 广播 | 收到客户端 Yjs update → 广播给同 room 其他客户端 |
| 服务端 Y.Doc | 维护权威 Y.Doc 副本，用于新客户端同步初始状态 |
| Canonical 写入 | 定期（或连接断开时）将 Y.Doc 导出为文本，写入 D1 `canonical_markdown` |
| 空闲回收 | 无活跃连接后，flush 到 D1 → Durable Object 自动休眠 |

### 4.3 同步流程

**连接时**：

```
客户端打开笔记
→ 从 IndexedDB 加载本地 Y.Doc snapshot（立即可编辑）
→ 建立 WebSocket 连接到 Durable Object
→ 握手鉴权（Authorization: Bearer <token>）
→ 交换 Yjs sync step 1 / step 2
→ 本地与服务端 Y.Doc 自动合并（CRDT 无冲突）
→ 进入实时同步模式：本地编辑 → update → WebSocket → 广播
```

**离线时**：

```
断网检测 → WebSocket 断开
→ 编辑操作继续写入本地 Y.Doc
→ y-indexeddb 持久化 pending updates 队列
→ UI 状态提示切换为 "Offline"
```

**恢复连接时**：

```
网络恢复 → 重建 WebSocket 连接
→ 重新握手鉴权
→ Yjs sync protocol 自动交换 diff
→ 离线期间的所有 updates 自动合并（CRDT 保证收敛）
→ UI 状态提示切换为 "Saved"
```

### 4.4 Canonical Markdown 写入策略

- **写入方**：客户端导出并写入 D1（作为可迁徙的 canonical 数据面）
- **触发时机**：
  - 编辑停顿后（debounce 2s）
  - 切换笔记 / 关闭页面前（`beforeunload`）
  - Durable Object 连接断开时（服务端兜底 flush）
- **写入内容**：`ytext.toString()` → D1 `canonical_markdown` 字段
- **title 派生**：取 `canonical_markdown` 首行（去除 `# ` 前缀），截断至 100 字符

---

## 5. API / WebSocket 接口设计

### 5.1 鉴权

| 项目 | 说明 |
|------|------|
| 鉴权方式 | 预共享 token（环境变量 `AUTH_TOKEN`） |
| 传递方式 | HTTP: `Authorization: Bearer <token>`；WebSocket: 握手 URL 参数或首条消息 |
| 校验位置 | Workers / Durable Object 入口，失败直接拒绝（401 / WebSocket close 4001） |
| 后续升级 | 如需多用户 / 跨设备更顺滑登录，再升级为邮箱 / OAuth |

### 5.2 REST API（Cloudflare Workers）

> 所有接口需在请求头 `Authorization: Bearer <token>` 中传递 token。

**笔记列表**

```
GET /api/notes?since={ISO8601}&deleted=0
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `since` | ISO 8601 | 否 | 增量拉取：仅返回 `updatedAt > since` 的记录 |
| `deleted` | 0 \| 1 | 否 | 默认 0（仅未删除） |

**响应 200**：

```json
{
  "notes": [
    {
      "id": "uuid-1",
      "title": "会议纪要",
      "excerpt": "今天讨论了...",
      "updatedAt": "2026-05-16T10:30:00Z",
      "createdAt": "2026-05-10T08:00:00Z",
      "deleted": 0
    }
  ]
}
```

> 列表接口**不返回** `canonical_markdown` 正文，仅返回元数据 + 摘要。

**创建笔记**

```
POST /api/notes
Content-Type: application/json

{
  "id": "uuid-1",
  "title": "",
  "canonical_markdown": "",
  "createdAt": "2026-05-16T10:30:00Z",
  "updatedAt": "2026-05-16T10:30:00Z"
}
```

**更新 Canonical Markdown**

```
PUT /api/notes/:id/canonical
Content-Type: application/json

{
  "title": "会议纪要",
  "canonical_markdown": "# 会议纪要\n\n今天讨论了...",
  "updatedAt": "2026-05-16T10:35:00Z"
}
```

**软删除 / 恢复**

```
PATCH /api/notes/:id
Content-Type: application/json

{ "deleted": 1 }
```

**搜索**

```
GET /api/notes/search?q={keyword}
```

- 搜索范围：`title` + `canonical_markdown`
- 排序：按 `updatedAt` 倒序
- MVP 使用 D1 `LIKE` 查询，不追求高级分词

**错误响应格式**：

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Note does not exist",
    "status": 404
  }
}
```

### 5.3 WebSocket 接口（Durable Objects）

**连接**

```
wss://{host}/api/sync/{noteId}?token={auth_token}
```

**消息协议**（二进制）：

| 消息类型 | 方向 | 内容 |
|----------|------|------|
| Yjs sync step 1 | 双向 | Yjs 同步协议消息（`y-protocols/sync`） |
| Yjs sync step 2 | 双向 | Yjs 同步协议消息 |
| Yjs update | 双向 | 编辑增量（`Uint8Array`） |
| Awareness | 双向 | 光标位置等意识信息（MVP 可忽略，仅个人使用） |

**连接生命周期**：

```
握手 → token 校验
  ├─ 失败 → close(4001, "Unauthorized")
  └─ 成功 → sync step 1/2 交换
           → 进入实时模式
           → 心跳 ping/pong (30s)
           → 断开时 flush → D1
```

---

## 6. 前端架构

### 6.1 路由结构

```
/                    → 重定向到 /notes
/notes              → 笔记列表 + 编辑器（双栏 / 移动端单栏）
/notes/:id          → 打开指定笔记
/notes/new          → 新建笔记
/trash              → 已删除笔记（软删除回收站）
/settings           → 设置（token 配置、主题、关于）
```

### 6.2 组件树

```
App (ThemeProvider, QueryClientProvider)
├── Layout
│   ├── Sidebar (桌面端常驻，移动端 Drawer)
│   │   ├── SearchInput (搜索框)
│   │   ├── NewNoteButton
│   │   ├── NoteList
│   │   │   └── NoteListItem × N (标题 + 摘要 + 时间)
│   │   └── NavLinks (回收站 · 设置)
│   └── Main
│       ├── NotesPage
│       │   ├── EditorToolbar (保存状态 · 字数统计)
│       │   └── MarkdownEditor (CodeMirror 6 + Yjs)
│       ├── TrashPage
│       │   ├── TrashNoteList
│       │   └── RestoreButton / PermanentDeleteButton
│       └── SettingsPage
│           ├── TokenInput
│           ├── ThemeToggle
│           └── AboutSection
├── SyncStatusIndicator (全局：Saving / Saved / Offline)
└── Toaster (Sonner)
```

### 6.3 状态管理策略

| 数据 | 存储位置 | 管理方式 |
|------|----------|----------|
| 笔记正文 | Y.Doc (内存) + IndexedDB (y-indexeddb) | Yjs + CodeMirror 绑定 |
| 笔记列表元数据 | IndexedDB + D1 | TanStack Query（本地优先，后台同步） |
| 当前笔记 ID | URL path | nuqs / Next.js params |
| 搜索词 | URL search params | nuqs |
| 同步状态 | 内存 (React state) | WebSocket 连接状态 + Yjs 事件 |
| Auth token | localStorage | 直接读写 |
| UI 偏好（暗色模式） | Cookie + localStorage | next-themes |

### 6.4 关键 Hooks

```typescript
// 笔记列表
useNotes()           // 本地 IndexedDB 列表 + 后台 D1 增量同步
useNoteSearch(query)  // 搜索（本地 + D1 LIKE）

// 单篇笔记 Yjs
useYjsDoc(noteId)     // 创建/加载 Y.Doc，绑定 y-indexeddb
useYjsSync(noteId)    // WebSocket 连接 + y-websocket provider
useYjsText(ydoc)      // 获取 Y.Text，绑定 CodeMirror

// 同步状态
useSyncStatus()       // 'connecting' | 'connected' | 'offline' | 'saving' | 'saved'

// CRUD
useCreateNote()       // 新建笔记（本地 + D1 + 跳转）
useDeleteNote()       // 软删除
useRestoreNote()      // 恢复
```

---

## 7. 页面详细设计

### 7.1 笔记列表 + 编辑器（主界面）

**桌面端布局（双栏）**：

```
┌──────────────────────────────────────────────────────────────────┐
│ 顶部栏: [☰] Notes                            [● Saved] [🌙]   │
├──────────────────┬───────────────────────────────────────────────┤
│ 侧边栏 (280px)    │ 编辑器区域                                    │
│                   │                                              │
│ ┌──────────────┐ │ # 会议纪要                                    │
│ │ 🔍 搜索笔记...│ │                                              │
│ └──────────────┘ │ 今天讨论了关于笔记软件重写的几个要点：            │
│                   │                                              │
│ [+ 新建笔记]      │ ## 1. 同步方案                                 │
│                   │ 最终选定 CRDT/Yjs 路线，配合 Durable Objects     │
│ ┌──────────────┐ │ 做 WebSocket room 服务...                      │
│ │ 会议纪要      │ │                                              │
│ │ 今天讨论了关于│ │                                              │
│ │ 5 分钟前      │ │                                              │
│ ├──────────────┤ │                                              │
│ │ 技术选型      │ │                                              │
│ │ Next.js + Yjs│ │                                              │
│ │ 2 小时前      │ │                                              │
│ ├──────────────┤ │                                              │
│ │ 周末待办      │ │                                              │
│ │ 1. 买菜 2. 打│ │                                              │
│ │ 昨天          │ │ ──────────────────────────────────────────── │
│ └──────────────┘ │ 248 字 · Markdown                             │
│                   │                                              │
│ ──────────────── │                                              │
│ 🗑 回收站        │                                              │
│ ⚙ 设置          │                                              │
└──────────────────┴───────────────────────────────────────────────┘
```

**移动端布局（单栏）**：

- 默认显示笔记列表（全屏）
- 点击笔记 → 全屏编辑器（顶部返回箭头）
- 搜索框 sticky 在列表顶部
- 新建按钮使用 FAB（右下角悬浮按钮，`size-14 rounded-full shadow-lg`）

**移动端 — 列表视图**：

```
┌──────────────────────┐
│ [☰] Notes    [●] [🌙]│
├──────────────────────┤
│ ┌──────────────────┐ │
│ │ 🔍 搜索笔记...    │ │  ← sticky 顶部
│ └──────────────────┘ │
│                      │
│ ┌──────────────────┐ │
│ │ 会议纪要          │ │
│ │ 今天讨论了关于... │ │
│ │ 5 分钟前          │ │
│ ├──────────────────┤ │
│ │ 技术选型          │ │
│ │ Next.js + Yjs... │ │
│ │ 2 小时前          │ │
│ ├──────────────────┤ │
│ │ 周末待办          │ │
│ │ 1. 买菜 2. 打扫  │ │
│ │ 昨天              │ │
│ └──────────────────┘ │
│                      │
│                 ┌──┐ │
│                 │＋│ │  ← FAB 悬浮按钮
│                 └──┘ │
└──────────────────────┘
```

**移动端 — 编辑视图**：

```
┌──────────────────────┐
│ [←] 会议纪要   [● 已保存]│
├──────────────────────┤
│                      │
│  # 会议纪要           │
│                      │
│  今天讨论了关于笔记   │
│  软件重写的几个要点： │
│                      │
│  ## 1. 同步方案       │
│  最终选定 CRDT/Yjs   │
│  路线，配合 Durable  │
│  Objects 做 WebSocket│
│  room 服务...        │
│                      │
│ ──────────────────── │
│  128 字 · Markdown    │
└──────────────────────┘
```

### 7.2 笔记列表项

```typescript
// 桌面端列表项
<div className="px-3 py-3 cursor-pointer hover:bg-muted/50 border-b border-border">
  <div className="text-sm font-medium truncate">会议纪要</div>
  <div className="mt-1 text-[13px] text-muted-foreground line-clamp-2">
    今天讨论了关于笔记软件重写的几个要点...
  </div>
  <div className="mt-1.5 text-xs text-muted-foreground">5 分钟前</div>
</div>
```

- 选中项：`bg-muted` 背景 + 左侧 `border-l-2 border-primary`
- 排序：按 `updatedAt` 倒序（最新编辑在最上面）
- 标题为空时显示 "无标题笔记" (`text-muted-foreground italic`)

### 7.3 编辑器

- **CodeMirror 6** 作为编辑器内核，通过 `y-codemirror.next` 绑定 Yjs
- Markdown 语法高亮（非预览模式，所见即所写）
- 字体：正文使用 `Inter`；代码块 / inline code 使用 `JetBrains Mono`
- 编辑器区域全高（`flex-1 overflow-y-auto`），内边距 `px-6 py-4 md:px-8 md:py-6`
- 底部工具栏：字数统计（`text-xs text-muted-foreground`）

### 7.4 保存状态指示器

- 位置：顶部栏右侧
- 状态与样式：

| 状态 | 显示 | 色点 |
|------|------|------|
| Saving | `保存中...` | `bg-amber-500 animate-pulse` |
| Saved | `已保存` | `bg-emerald-500` |
| Offline | `离线` | `bg-zinc-400` |
| Connecting | `连接中...` | `bg-amber-500 animate-pulse` |
| Error | `同步失败` | `bg-rose-500` |

### 7.5 搜索

- 搜索范围：标题 + 正文（`canonical_markdown`）
- 排序：按 `updatedAt` 倒序
- 搜索输入框：`<Input>` + Lucide `Search` 图标，`placeholder="搜索笔记..."`
- 搜索模式：输入 debounce 300ms → 先搜本地 IndexedDB → 再搜 D1（结果合并去重）
- 结果高亮：在标题和摘要中高亮匹配词
- 空搜索结果：空状态提示（Search 图标 + "没有找到匹配的笔记"）

### 7.6 回收站

- 显示 `deleted = 1` 的笔记，按删除时间倒序
- 列表项结构与主列表一致，但添加操作按钮：
  - **恢复**（`<Button variant="outline" size="sm">`）
  - **永久删除**（`<Button variant="destructive" size="sm">`）
- 永久删除需 AlertDialog 确认（S 档 `sm:max-w-sm`）
- 空回收站：空状态提示（Trash2 图标 + "回收站是空的"）

### 7.7 设置页面

```
┌────────────────────────────────────────────────┐
│  设置                                          │
│                                                │
│  ── 鉴权 ──                                    │
│  Token                                         │
│  ┌──────────────────────────────────┐           │
│  │ ••••••••••••••••                 │  👁       │
│  └──────────────────────────────────┘           │
│  连接到 Cloudflare Workers 后端使用。            │
│  [保存]                                        │
│                                                │
│  ── 外观 ──                                    │
│  主题: [系统] [浅色] [深色]                      │
│                                                │
│  ── 关于 ──                                    │
│  版本: 1.0.0                                    │
│  笔记数量: 42                                   │
│  本地存储占用: 2.3 MB                            │
│                                                │
│  ── 危险操作 ──                                 │
│  [清除本地数据] ← Destructive 按钮               │
│  ⚠️ 清除后本地离线数据将丢失                      │
└────────────────────────────────────────────────┘
```

### 7.8 空状态（首次使用）

```typescript
<div className="flex flex-col items-center justify-center py-12 md:py-16 space-y-3">
  <FileText className="size-12 text-muted-foreground" />
  <div className="text-base font-semibold">还没有笔记</div>
  <div className="text-sm text-muted-foreground">创建第一篇笔记开始使用</div>
  <Button>新建笔记</Button>
</div>
```

---

## 8. 关键交互流程

### 8.1 首次使用流程

```
打开页面 → 检查 localStorage 中的 token
→ 无 token → 跳转 /settings，提示输入 token
→ 有 token → 加载笔记列表
  → 本地 IndexedDB 为空 → 从 D1 全量拉取 → 写入 IndexedDB
  → 本地有数据 → 先渲染本地数据 → 后台增量同步 D1
→ 列表为空 → 空状态提示
→ 列表非空 → 默认选中第一条笔记 → 加载编辑器
```

### 8.2 创建笔记流程

```
点击「新建笔记」
→ 客户端生成 UUID
→ 创建新 Y.Doc + Y.Text
→ y-indexeddb 持久化空文档
→ POST /api/notes 创建 D1 记录
→ 路由跳转 /notes/:id
→ 编辑器聚焦
→ 建立 WebSocket 连接到 Durable Object
```

### 8.3 编辑笔记流程

```
用户在 CodeMirror 中输入
→ y-codemirror.next 将编辑映射为 Yjs 操作
→ Y.Doc 更新（内存）
→ y-indexeddb 持久化到 IndexedDB
→ y-websocket 发送 update 到 Durable Object
→ Durable Object 广播给其他客户端（如有）
→ UI 状态: Saving → Saved
→ debounce 2s 后：导出 canonical_markdown → PUT /api/notes/:id/canonical
```

### 8.4 离线编辑 → 恢复流程

```
网络断开
→ WebSocket 断开 → UI 状态切换为 "Offline"
→ 继续编辑 → Y.Doc 操作写入 IndexedDB（y-indexeddb 自动）
→ 网络恢复
→ 重建 WebSocket → 握手鉴权
→ Yjs sync protocol 自动交换 diff
→ 离线 updates 与服务端合并（CRDT 无冲突）
→ UI 状态: Connecting → Saved
→ flush canonical_markdown 到 D1
```

### 8.5 搜索流程

```
用户在搜索框输入关键词
→ debounce 300ms
→ 先从本地 IndexedDB 搜索 title + excerpt（即时结果）
→ 并发：GET /api/notes/search?q=keyword（D1 全文搜索）
→ 合并结果，去重（以 id 为准），按 updatedAt 排序
→ 渲染匹配列表，高亮关键词
→ 清空搜索框 → 恢复完整列表
```

### 8.6 删除笔记流程

```
用户在笔记列表右键 / 长按 → 「删除」
→ 本地标记 deleted = true
→ PATCH /api/notes/:id { deleted: 1 }
→ 从主列表移除，进入回收站
→ Toast: "已移至回收站" + [撤销] 按钮（3s）

回收站 → 永久删除：
→ AlertDialog 确认 → DELETE 请求 → 从 D1 + IndexedDB 彻底移除
```

---

## 9. 离线持久化细节

| 存储内容 | 位置 | 说明 |
|----------|------|------|
| Yjs doc snapshot | IndexedDB（y-indexeddb 自动管理） | 每个 noteId 一个 store |
| Pending updates 队列 | IndexedDB（y-indexeddb 自动管理） | 离线期间增量操作 |
| 笔记元数据列表 | IndexedDB（手动管理） | title、excerpt、updatedAt、syncStatus |
| 最近 N 个快照 | IndexedDB | 本地 revision，用于回滚/恢复（MVP: N=10） |

- **快照策略**：每次 canonical_markdown 写入 D1 前，保存一份到本地 `revisions` store
- **回滚 UI**：MVP 暂不提供 UI（后续迭代），但数据层预留
- **存储上限**：不主动限制；Yjs 本身有压缩机制（gc: true）

---

## 10. 性能要求

| 指标 | 目标 | 度量方式 |
|------|------|----------|
| 首屏加载 (FCP) | < 1.5s | Lighthouse CI，Fast 3G |
| 可交互 (TTI) | < 3s | Lighthouse CI，Fast 3G |
| 本地笔记打开 | < 200ms | 从列表点击到编辑器可输入 |
| 同步延迟 | < 500ms | 编辑到另一端可见（正常网络） |
| 离线切换 | < 100ms | 断网后编辑器无感知延迟 |
| 搜索响应（本地） | < 100ms | IndexedDB 查询 |
| 单篇笔记上限 | ≥ 100,000 字符 | CodeMirror + Yjs 不卡顿 |
| 笔记总数 | ≥ 1,000 篇 | 列表渲染流畅（虚拟列表兜底） |

---

## 11. 安全策略

| 项目 | 策略 |
|------|------|
| 鉴权 | 预共享 token，WebSocket 握手阶段校验，失败直接拒绝连接 |
| 传输 | HTTPS 强制，HTTP 重定向 |
| Token 存储 | localStorage（MVP），仅个人使用设备 |
| Token 显示 | 输入框默认 `type=password` • 眼睛图标切换 |
| CSP | 严格 Content-Security-Policy |
| E2EE | MVP 不做，后续迭代 |

---

## 12. 验收用例

### 用例 1：新建并编辑笔记

1. 输入 token → 进入主界面
2. 点击「新建笔记」→ 编辑器打开空文档
3. 输入 Markdown 内容 → 左侧列表实时更新标题和摘要
4. 状态指示器：Saving → Saved
5. ✅ 通过标准：笔记内容持久化到 IndexedDB + D1

### 用例 2：多端同步

1. 设备 A 编辑笔记，输入「Hello」
2. 设备 B 打开同一篇笔记
3. 设备 B 在末尾输入「 World」
4. 两端均显示「Hello World」
5. ✅ 通过标准：无冲突自动合并，延迟 < 500ms

### 用例 3：离线编辑与恢复

1. 打开笔记，断开网络
2. 状态切换为 "Offline"
3. 继续编辑笔记（输入多段文字）
4. 恢复网络
5. 状态切换为 "Saved"，D1 中 canonical_markdown 更新
6. ✅ 通过标准：离线期间编辑无丢失

### 用例 4：搜索笔记

1. 存在 10 篇笔记，其中 3 篇包含「会议」
2. 搜索框输入「会议」
3. 结果列表显示 3 篇匹配笔记，关键词高亮
4. 点击结果 → 跳转到对应笔记
5. ✅ 通过标准：结果正确，响应 < 300ms

### 用例 5：软删除与恢复

1. 删除一篇笔记 → Toast "已移至回收站"
2. 主列表中不再显示
3. 进入回收站 → 该笔记可见
4. 点击「恢复」→ 笔记回到主列表
5. ✅ 通过标准：删除和恢复正常，数据一致

### 用例 6：永久删除

1. 回收站中选择一篇笔记 → 点击「永久删除」
2. AlertDialog 确认
3. 确认后笔记从 D1 + IndexedDB 中彻底移除
4. ✅ 通过标准：无残留数据

### 用例 7：首次使用空状态

1. 全新环境，输入 token
2. 笔记列表为空 → 空状态提示（图标 + 文案 + 新建按钮）
3. 点击新建 → 正常创建
4. ✅ 通过标准：空状态视觉符合设计规范

### 用例 8：移动端适配

1. 在移动设备打开应用
2. 显示笔记列表（全屏），FAB 新建按钮
3. 点击笔记 → 全屏编辑器 + 顶部返回箭头
4. 侧边栏通过 Drawer 底部弹出
5. ✅ 通过标准：点击区 ≥ 44px，输入框不触发 iOS 缩放

### 用例 9：鉴权失败

1. 输入错误 token → 保存
2. 请求 API → 401
3. 提示「Token 无效，请检查后重试」
4. WebSocket 连接失败 → close(4001)
5. ✅ 通过标准：错误提示清晰，引导用户修正

---

## 13. 项目结构（建议）

```
notes/
├── app/
│   ├── layout.tsx              # ThemeProvider, QueryClientProvider
│   ├── page.tsx                # 重定向到 /notes
│   ├── notes/
│   │   ├── layout.tsx          # 双栏布局（Sidebar + Main）
│   │   ├── page.tsx            # 空选中状态 / 默认选中第一条
│   │   ├── [id]/
│   │   │   └── page.tsx        # 编辑器页面
│   │   └── new/
│   │       └── page.tsx        # 新建笔记（创建后跳转 /notes/:id）
│   ├── trash/
│   │   └── page.tsx            # 回收站
│   └── settings/
│       └── page.tsx            # 设置页面
├── components/
│   ├── ui/                     # shadcn/ui 组件（自动生成）
│   ├── sidebar.tsx
│   ├── note-list.tsx
│   ├── note-list-item.tsx
│   ├── markdown-editor.tsx     # CodeMirror 6 + Yjs 绑定
│   ├── editor-toolbar.tsx
│   ├── search-input.tsx
│   ├── sync-status.tsx
│   ├── empty-state.tsx
│   ├── trash-list.tsx
│   ├── token-input.tsx
│   └── navbar.tsx
├── lib/
│   ├── yjs/
│   │   ├── provider.ts         # y-websocket provider 封装
│   │   ├── indexeddb.ts        # y-indexeddb 封装
│   │   └── canonical.ts        # Y.Text → canonical_markdown 导出
│   ├── api.ts                  # REST API 请求封装
│   ├── auth.ts                 # Token 管理
│   ├── db.ts                   # IndexedDB 元数据操作（idb）
│   ├── formatters.ts           # 日期/字数格式化
│   ├── types.ts                # TypeScript 类型定义
│   └── constants.ts            # 常量
├── hooks/
│   ├── use-notes.ts            # 笔记列表 hook
│   ├── use-note-search.ts      # 搜索 hook
│   ├── use-yjs-doc.ts          # Y.Doc 生命周期
│   ├── use-yjs-sync.ts         # WebSocket 同步
│   ├── use-sync-status.ts      # 同步状态
│   ├── use-create-note.ts
│   └── use-delete-note.ts
├── worker/
│   ├── index.ts                # Cloudflare Workers 入口
│   ├── routes/
│   │   ├── notes.ts            # /api/notes CRUD
│   │   └── search.ts           # /api/notes/search
│   └── durable-objects/
│       └── note-room.ts        # Durable Object: Y.Doc room
├── styles/
│   └── globals.css             # @theme 调色板 + Tailwind v4
├── public/
│   ├── manifest.json           # PWA manifest
│   └── fonts/
├── wrangler.toml               # Cloudflare 配置
├── next.config.ts
├── tsconfig.json
└── package.json
```

---

## 14. 实施优先级

| 阶段 | 内容 | 预估 |
|------|------|------|
| P0 | 脚手架 + 调色板 + @opennextjs/cloudflare + D1 建表 + wrangler 配置 | 2 天 |
| P1 | REST API（笔记 CRUD + 搜索）+ 预共享 token 鉴权 | 2 天 |
| P2 | Durable Object room 服务 + WebSocket + Yjs 服务端 Doc | 3 天 |
| P3 | 前端基础 UI（双栏布局 + 笔记列表 + CodeMirror 编辑器 + Yjs 绑定） | 3 天 |
| P4 | 离线持久化（y-indexeddb + 元数据本地缓存 + 离线检测） | 2 天 |
| P5 | 搜索 + 软删除 / 回收站 + 设置页面 | 2 天 |
| P6 | 暗色模式 + 移动端适配（单栏 + Drawer + FAB） | 2 天 |
| P7 | PWA（Serwist 配置 + 离线缓存 + manifest） | 1 天 |
| P8 | 本地 revision 快照 + Canonical 写入优化 + 性能调优 | 1 天 |
| P9 | 验收测试 + 部署 | 1 天 |

**总计预估：~19 天**

---

## 附录 A：与决策记录的对照

| 决策项 | 决策记录结论 | 本规格书对应章节 |
|--------|------------|----------------|
| 客户端形态 | Web 应用优先 | §1.1、§2 |
| 多端同步 | 路线 B（CRDT/Yjs） | §4 |
| 编辑器范围 | MVP 不做富文本 | §1.2、§7.3 |
| 部署环境 | Cloudflare 全栈 | §2 |
| 同步服务形态 | Durable Objects 自写 room | §4.2 |
| Canonical 写入 | 客户端导出写入 D1 | §4.4 |
| 存储分工 | 仅 D1 | §3.1 |
| 离线持久化 | IndexedDB + Yjs snapshot | §9 |
| 搜索 | 标题 + 正文，按更新时间排序 | §5.2、§7.5 |
| 冲突与回滚 | 本地 revision 快照 | §9 |
| 鉴权 | 预共享 token + WebSocket 握手鉴权 | §5.1 |
| 自动保存 | 实时保存 + 状态提示 | §7.4 |
| D1 数据模型 | notes 表 6 字段 | §3.1 |

---

## 附录 B：UI 设计规范引用索引

本规格书中所有 UI 实现均遵循前端 UI 设计规范，以下为关键引用对照：

| 规格书章节 | UI 规范章节 | 具体引用 |
|-----------|------------|---------|
| §7.2 列表项 | §2.2 字号梯度 | 标题 `text-sm`，摘要 `text-[13px]`，时间 `text-xs` |
| §7.3 编辑器 | §2.1 字体栈 | 正文 Inter，代码 JetBrains Mono |
| §7.4 状态指示器 | §7.5 状态胶囊 | 色点 + 文字模式 |
| §7.5 搜索 | §7.2 表单输入 | 输入框 `h-10 md:h-9` |
| §7.6 回收站 | §7.9 AlertDialog | S 档确认弹窗 |
| §7.7 设置 | §7.2 表单输入 | Token 输入框 `type=password` • 等宽字体 |
| §7.8 空状态 | §9.2 空状态 | `size-12` 图标 + 标题 + 说明 + 按钮 |
| 移动端 | §10 移动端适配 | 点击区 ≥ 44px，输入框 ≥ 16px，100dvh |
| 侧边栏（移动端） | §7.7 Drawer / Sheet | 底部 Drawer + 拖拽条 |
