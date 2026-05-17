# AGENTS.md - 笔记应用（Notes App）

> 基于 CRDT/Yjs 的离线优先笔记 Web 应用（PWA）

---

## 1. Git / PR 流程

- **禁止直接合并到主分支**：所有代码、文档、配置更新都不得直接合并到 `main` / `master`
- **必须走分支 + PR**：实现任何变更时，先在非主分支上开发，再通过 Pull Request 审核与合并
- **禁止在主分支上直接交付变更**：AI 助手如果当前位于 `main` / `master`，开始修改前应先创建并切换到功能分支
- **默认使用 worktree 创建分支**：所有新分支创建均以 `git worktree` 形式进行，在独立的工作目录中开发，避免切换分支时影响当前工作区状态
- **提交粒度要求**：保持原子化提交；文档审计/规格修复、实现、CI 或测试补充应尽量分成独立提交
- **先规格后实现**：除非是 1-2 行代码或简单参数调整的细碎改动，否则任何变更必须先写规格书（规模与改动量匹配）→ 审计规格书 → 根据审计结果修复规格书 → 最后才根据修复后的规格书落地修改

---

## 2. 项目概述

本项目是一个面向**个人使用**的轻量级笔记 Web 应用（PWA），以纯文本 / Markdown 为内容形态，支持**多端实时同步**与**离线编辑**，基于 CRDT（Yjs）实现自动合并。

> **部署定义**：当要求"部署"时，指执行 `npm run cf:deploy` 部署到 Cloudflare Workers，非 GitHub Actions。

**关联规格书**: [SPEC-001-notes-app-mvp.md](./docs/SPEC-001-notes-app-mvp.md)
**UI 设计规范**: [ui-design-spec.md](./docs/ui-design-spec.md)

| 模块 | 功能 | 主入口 |
|------|------|--------|
| 笔记列表 + 编辑器 | 双栏布局 / 移动端单栏，CodeMirror 6 + Yjs | `app/notes/page.tsx` |
| 回收站 | 软删除笔记管理（恢复 / 永久删除） | `app/trash/page.tsx` |
| 设置 | Token 配置、主题切换、关于信息 | `app/settings/page.tsx` |

### 2.1 核心约束

- **仅个人使用**，不支持多人协作与权限模型
- 内容形态为纯文本 / Markdown，**不做富文本**
- 离线可查看与编辑，联网后自动同步收敛
- 同步方式：CRDT（Yjs）+ WebSocket 实时同步，Durable Objects 做 room 服务
- MVP 全量 Cloudflare（Pages + Workers + Durable Objects + D1）
- 鉴权方式：预共享 token，WebSocket 握手即鉴权
- 界面语言：中文
- 严格遵循 UI 设计规范（OKLCH 调色板、shadcn/ui、Lucide 图标等）

### 2.2 技术栈

- **语言**: TypeScript (strict)
- **框架**: Next.js (App Router) + React
- **适配器**: @opennextjs/cloudflare（Next.js → Cloudflare Workers）
- **CRDT 同步**: Yjs + y-indexeddb + y-websocket
- **编辑器**: CodeMirror 6 + y-codemirror.next
- **状态管理**: TanStack Query (React Query) ≥ 5
- **URL 状态**: nuqs ≥ 1
- **本地存储**: IndexedDB（idb + y-indexeddb）
- **云端数据库**: Cloudflare D1 (SQLite)
- **实时同步**: Cloudflare Durable Objects
- **部署**: Cloudflare Pages
- **UI 组件**: shadcn/ui
- **样式**: Tailwind CSS v4（OKLCH 调色板）
- **图标**: Lucide React（线性 1.5 线宽）
- **暗色模式**: next-themes
- **Toast**: Sonner
- **PWA**: Serwist
- **字体**: Inter（正文）+ JetBrains Mono（等宽）

### 2.3 目录结构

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

## 3. 安装与运行

### 3.1 环境准备

```bash
node ≥ 18
npm install
```

### 3.2 快速启动

```bash
npm run dev
# 访问 http://localhost:3000
```

### 3.3 部署（Cloudflare）

```bash
npm run cf:deploy      # 构建 + 部署到 Cloudflare Workers
npx wrangler d1 execute notes-db --file=./schema.sql  # D1 建表
```

> **部署说明**：当要求"部署"时，指执行 `npm run cf:deploy` 部署到 Cloudflare Workers（入口 `opennextjs-cloudflare build && opennextjs-cloudflare deploy`），产物在 `.open-next/` 目录。

---

## 4. 核心模块详解

### 4.1 笔记列表 + 编辑器（主界面）

- **桌面端双栏布局**：左侧 280px 侧边栏（搜索框 + 笔记列表 + 导航链接），右侧 CodeMirror 6 编辑器
- **移动端单栏**：默认列表全屏，点击笔记进入全屏编辑器（顶部返回箭头），FAB 新建按钮
- 笔记列表按 `updatedAt` 倒序，选中项左侧 `border-l-2 border-primary`
- 搜索：输入 debounce 300ms → 先搜本地 IndexedDB → 再搜 D1，结果合并去重

### 4.2 同步机制

- **Yjs CRDT**：每篇笔记一个 Y.Doc，Y.Text 绑定 CodeMirror 6 编辑器
- **WebSocket 同步**：通过 Durable Object room 广播 Yjs updates
- **离线持久化**：y-indexeddb 自动管理 IndexedDB snapshot + pending updates
- **在线恢复**：Yjs sync protocol 自动交换 diff，CRDT 保证无冲突收敛
- **保存状态**：Saving（琥珀色脉冲）→ Saved（绿色）→ Offline（灰色）→ Connecting（琥珀色脉冲）

### 4.3 回收站

- 显示 `deleted = 1` 的笔记，按删除时间倒序
- 支持恢复（`variant="outline"`）和永久删除（`variant="destructive"`，需 AlertDialog 确认）
- 空回收站：空状态提示

### 4.4 设置页面

- Token 输入：`type=password` + 眼睛图标切换可见，等宽字体
- 主题切换：系统 / 浅色 / 深色（next-themes）
- 关于信息：版本、笔记数量、本地存储占用
- 危险操作：[清除本地数据] 按钮

### 4.5 同步架构

```
浏览器 A（离线优先）
→ CodeMirror ←→ Y.Doc (内存) ←→ y-indexeddb (离线持久化)
→ Yjs updates → WebSocket → Durable Object (noteId = roomId)
→ 广播给其他客户端 → 定期 flush canonical_markdown 到 D1
```

### 4.6 数据模型

| 存储位置 | 内容 | 说明 |
|----------|------|------|
| D1 `notes` 表 | id, title, canonical_markdown, updatedAt, createdAt, deleted | 云端权威数据 |
| IndexedDB (y-indexeddb) | Yjs doc snapshot + pending updates | 离线持久化 |
| IndexedDB (手动管理) | LocalNoteMeta { title, excerpt, syncStatus } | 列表渲染 |
| Y.Doc (内存) | Y.Text('content') | 编辑器实时数据 |

---

## 5. API / WebSocket 接口

> 所有接口需在请求头 `Authorization: Bearer <token>` 中传递 token。

### 5.1 REST API（Cloudflare Workers）

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/notes?since={ISO8601}&deleted=0` | GET | 笔记列表（增量拉取） |
| `/api/notes` | POST | 创建笔记 |
| `/api/notes/:id/canonical` | PUT | 更新 canonical_markdown |
| `/api/notes/:id` | PATCH | 软删除 / 恢复 |
| `/api/notes/search?q={keyword}` | GET | 搜索（title + canonical_markdown） |

### 5.2 WebSocket（Durable Objects）

| 连接 | 说明 |
|------|------|
| `wss://{host}/api/sync/{noteId}?token={auth_token}` | Yjs 实时同步连接 |

消息协议：Yjs sync step 1/2 + Yjs update（均为 `Uint8Array` 二进制）

---

## 6. 项目特有开发约定

### 6.1 Token 安全规范

- Token 仅通过 `Authorization: Bearer` 传递，不出现在 URL 路径参数中
- Token 存储在 localStorage（MVP 仅个人使用设备）
- 输入框默认 `type=password`，提供眼睛图标切换可见
- 严格 Content-Security-Policy
- 服务端日志仅记录 token 前缀

### 6.2 数字格式化规范

> 权威定义见 [ui-design-spec.md §8.5](./docs/ui-design-spec.md)

- 金额：`$128.40`（两位小数，千位逗号）
- 计数：≥1M 用 `1.2M`，≥10k 用 `8.4k`，否则千位逗号
- 百分比：整数百分比 `70%`
- 日期：`YYYY-MM-DD` 或中文本地化格式
- 所有数字加 `tabular-nums`（等宽数字对齐）

### 6.3 组件开发约定

- shadcn/ui 组件放 `components/ui/`，由 CLI 自动生成，不手动修改
- 业务组件放 `components/` 根目录
- TanStack Query hooks 放 `hooks/` 目录
- 颜色使用 CSS 变量（OKLCH 色空间），不允许直接写十六进制色值

### 6.4 同步状态指示规则

| 状态 | 显示 | 色点 |
|------|------|------|
| Saving | `保存中...` | `bg-amber-500 animate-pulse` |
| Saved | `已保存` | `bg-emerald-500` |
| Offline | `离线` | `bg-zinc-400` |
| Connecting | `连接中...` | `bg-amber-500 animate-pulse` |
| Error | `同步失败` | `bg-rose-500` |

---

## 7. 文档规范

### 7.1 双向链接要求

技术规格文档之间需要在文档开头显式地添加双向链接，具体包括：

- **规格书**（如 `SPEC-*.md`）与**实施计划书**（如 `PLAN-*.md`）之间必须双向链接
- **阶段计划书**（如 Phase 1、Phase 2）之间必须链接
- **增量规格书**与**基线规格书**之间必须链接（如 `SPEC-004` 建立在 `SPEC-003` 基础上）
- **功能规格书**与**架构/父规格书**之间应链接

### 7.2 不需要关联的文档类型

- **用户指南**（如 `*_USER_GUIDE.md`）不需要与规格书/实施计划书关联
- **维护文档**（如 `*_MAINTENANCE.md`）不需要与规格书/实施计划书关联

### 7.3 链接格式示例

```
**关联规格书**: [SPEC-005-xxx.md](./SPEC-005-xxx.md)
**上一阶段文档**: [PLAN-005-xxx-phase1.md](./PLAN-005-xxx-phase1.md)
**下一阶段文档**: [PLAN-005-xxx-phase2.md](./PLAN-005-xxx-phase2.md)
```

### 7.4 适用场景判断

技术规格文档中若出现"建立在 XX 已完成实现的基础上"、"基于 XX 规格书"、"详见 XX 文档"等表述，则必须在文档开头添加指向该文档的显式链接。

---

## 8. 服务更新与可用性检查

**更新后检查原则:**

- 优先使用 `curl` 检查服务可用性，而非直接停止正在运行的服务实例
- 避免中断正在服务的用户会话

**推荐做法:**

```bash
# 1. 使用 curl 检查健康端点
curl -s http://127.0.0.1:<PORT>/api/health | jq

# 2. 检查主页是否返回 200
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:<PORT>/

# 3. 仅在新实例确认可用后，才停止旧实例
```

**避免的做法:**

```bash
# 直接停止服务（会中断正在进行的请求）
kill <pid>

# 未验证新实例是否成功启动就切换
```

---

## 9. 样式预览约定

当用户明确提出以下意图时："做一个测试页面让我看位置"、"先出预览页看看效果"、"做完给我截图看看"。

### 9.1 默认优先使用 repo-shadow-preview 范式

在仓库内的 `tmp/previews/<topic>/` 生成独立预览，不直接修改正式页面文件。

### 9.2 预览目录约定

```
tmp/previews/
  <topic>/
    index.html
    preview.css
    preview.js
    preview-data.json
    screenshot-desktop.png
    screenshot-mobile.png
```

### 9.3 优先用假数据

目标是先确认布局、位置、信息密度和视觉方向；除非用户明确要求验证真实逻辑，否则不要先把预览接入正式 API / 正式页面路由。

### 9.4 完成后提供截图

当用户是为了"看位置 / 看效果 / 看摆位"而要求测试页面时，完成预览页后应主动截图，再交付给用户确认。

### 9.5 仅在以下情况才直接改正式页面文件

- 用户明确要求"直接做进正式页面"
- 预览方案已经确认，需要正式落地
- 目标是验证真实路由 / 真实 API / 真实页面级交互，且 `tmp/previews/` 无法满足

### 9.6 预览文件默认不作为正式实现提交对象

`tmp/previews/` 属于临时预览工作区。若用户只是要看效果，优先保持为临时产物。

---

## 10. 故障排查

| 错误码 | 含义 | 排查方向 |
|--------|------|----------|
| 401 | Token 无效或缺失 | 检查 Settings 页面中的 Token 是否正确 |
| WebSocket close 4001 | 鉴权失败 | WebSocket 握手 token 无效 |
| 404 | 笔记不存在 | 检查笔记 ID 是否正确、是否已被删除 |
| D1 查询错误 | 数据库异常 | 检查 wrangler d1 及 D1 数据库状态 |
| Durable Object 超时 | Room 服务异常 | 检查 DO 是否有空闲回收 |

---

## 11. 安全注意事项

### 11.1 通用安全原则

1. **敏感凭证保护**: 敏感凭证文件（Cookie、Token、API 密钥、私钥等）禁止提交到版本控制。应在 `.gitignore` 中明确排除相关目录和文件。
2. **采集频率控制**: 涉及外部服务采集/爬取时，使用合理请求间隔和随机抖动（jitter），避免触发目标服务的频率限制或风控机制。
3. **环境隔离**: 多账号、多环境场景下，使用独立的凭证文件和数据目录，避免交叉污染。

### 11.2 项目特有安全

- Token 仅存储在 localStorage（MVP 阶段），后续升级为邮箱 / OAuth
- 强制 HTTPS，HTTP 请求重定向
- CSP 严格 Content-Security-Policy
- WebSocket 握手阶段校验 token，失败直接 close(4001)
- 提供「清除所有本地数据」一键销毁 IndexedDB + localStorage

---

*文档版本: 2026-05-16 · 项目语言: 中文*
