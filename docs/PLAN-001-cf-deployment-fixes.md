# PLAN-001：Cloudflare 部署修复规格书

> 基于代码审计结果，修复项目以适配 @opennextjs/cloudflare 部署

**审计日期**: 2026-05-16
**关联规格书**: [SPEC-001-notes-app-mvp.md](./SPEC-001-notes-app-mvp.md)
**状态**: 草案（待确认）

---

## 审计摘要

| 级别 | 数量 | 说明 |
|------|------|------|
| CRITICAL | 4 | 必须修复才能部署 |
| HIGH | 3 | 强烈建议修复 |
| MEDIUM | 3 | 生产环境前修复 |
| LOW | 3 | 可暂缓 |

---

## P0 — 必须修复

### P0-1：REST API 迁移到 Next.js Route Handlers

**问题**：`worker/index.ts` 以独立 `fetch()` handler 实现了全部 REST API。OpenNext 部署环境下，Worker 入口由框架生成，自定义 Worker 无法直接部署。

**方案**：将 6 个路由拆分为 Next.js App Router Route Handlers：

| 当前路由 | 目标文件 | 方法 |
|----------|----------|------|
| `GET /api/notes` | `app/api/notes/route.ts` | GET |
| `POST /api/notes` | `app/api/notes/route.ts` | POST |
| `GET /api/notes/search?q=` | `app/api/notes/search/route.ts` | GET |
| `PUT /api/notes/:id/canonical` | `app/api/notes/[id]/canonical/route.ts` | PUT |
| `PATCH /api/notes/:id` | `app/api/notes/[id]/route.ts` | PATCH |
| `DELETE /api/notes/:id` | `app/api/notes/[id]/route.ts` | DELETE |

**关键设计决策**：

- **D1 数据库访问**：OpenNext 通过 `process.env.DB` （或框架上下文）暴露 D1 binding。Route Handler 需使用 `@opennextjs/cloudflare` 的 `getCloudflareContext()` 获取 D1 实例。
- **鉴权**：从 `worker/index.ts` 提取 `authenticate()` 为共享函数，放在 `lib/auth-middleware.ts` 中，每个 Route Handler 调用。
- **CORS**：如果前端从同一域部署则不需要；跨域时需要。MVP 假定同域部署。

**代价**：~150 行新代码，删除 `worker/index.ts`。

### P0-2：创建 `open-next.config.ts`

**问题**：文件不存在，`opennextjs-cloudflare build` 直接报错退出。

**方案**：在项目根目录创建：

```ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare/config";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
});
```

**代价**：1 个文件，8 行。

### P0-3：创建 `wrangler.jsonc`

**问题**：OpenNext 要求 `wrangler.jsonc`（而非 `wrangler.toml`），仅存在 `.bak` 文件。

**方案**：从 `wrangler.toml.bak` 转换并合并 OpenNext 模板的配置：

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "notes",
  "main": ".open-next/worker.js",
  "compatibility_date": "2026-05-16",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": ".open-next/assets",
    "binding": "ASSETS"
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "notes-db",
      "database_id": ""
    }
  ],
  "durable_objects": {
    "bindings": [
      { "name": "NOTE_ROOM", "class_name": "NoteRoom" }
    ]
  },
  "migrations": [
    { "tag": "v1", "new_classes": ["NoteRoom"] }
  ],
  "vars": {
    "AUTH_TOKEN": ""
  }
}
```

**之后删除** `wrangler.toml.bak`。

**代价**：1 个文件，~30 行。

### P0-4：Durable Object 部署策略

**问题**：OpenNext 原生不支持从 Next.js Route Handler 升级 WebSocket。DO 部署也存在两个路径：

**方案对比**：

| 方案 | 复杂度 | 说明 |
|------|--------|------|
| A：WebSocket 端点独立 Worker 部署 | 中 | DO 和 WebSocket 端点放在独立的 Worker 中，与主应用分开部署 |
| B：OpenNext + Next.js handler 内嵌 DO | 高 | 利用 OpenNext 的 DO 支持，但 WebSocket 升级需要额外 shim |
| C：MVP 降级 — 仅轮询 D1 查询 | 低 | WebSocket 实时同步暂不实现，改为定时轮询 + CRDT 批量同步 |

**建议：P0 阶段选方案 A**。理由：
- DO 的 `DurableObject` 基类从 `cloudflare:workers` 导入，不能与 Next.js 混编
- 独立 Worker 可以自由处理 WebSocket 升级
- 与前端解耦，各自独立部署迭代

**架构调整**：`worker/` 目录保留，作为独立 Worker 部署（`workers-sync/`），在 `wrangler.jsonc` 中指向 `worker/index.ts` 重新设计的入口。

> 注意：此决策影响 P0-1 中 `/api/sync/:noteId` 路由的处理方式 — 该路由不由 Next.js 处理，而是由独立 Worker 在 `/api/sync/*` 上处理。

**代价**：重构 `worker/index.ts` 和 `worker/durable-objects/note-room.ts`。

---

## P1 — 强烈建议修复

### P1-1：修复 NoteRoom DO 的 D1 类型

**问题**：`worker/durable-objects/note-room.ts` 第 6 行将 `DB` 声明为 `DurableObjectNamespace`，实际应为 `D1Database`。

**方案**：修改类型声明：

```ts
interface Env {
  DB: import("@cloudflare/workers-types").D1Database;
  AUTH_TOKEN: string;
}
```

### P1-2：实现 `flushToD1()`

**问题**：DO 的 `flushToD1()` 方法体为空，连接断开时 Yjs 状态丢失。

**方案**：在 DO 中获取 Y.Doc 的 `canonical_markdown`，通过 `env.DB.prepare()` 写入 D1。需要将 D1 binding 传递给 DO。

```ts
private async flushToD1(): Promise<void> {
  const text = this.ydoc.getText('content').toString();
  const title = this.deriveTitle(text);
  const now = new Date().toISOString();
  await this.env.DB.prepare(
    `UPDATE notes SET title = ?, canonical_markdown = ?, updatedAt = ? WHERE id = ?`
  ).bind(title, text, now, this.noteId).run();
}
```

### P1-3：修复 WebSocket 连接路径

**问题**：`lib/yjs/provider.ts` 中 `new WebsocketProvider(wsBase, noteId, ...)` 连接路径是 `ws://host/{noteId}`，而服务器端期望 `/api/sync/{noteId}`。

**方案**：修改为：

```ts
provider = new WebsocketProvider(`${getWsBase()}/api/sync`, noteId, doc, { params: { token } });
```

---

## P2 — 生产前修复

| # | 问题 | 方案 |
|---|------|------|
| P2-1 | 无 D1 迁移系统 | 使用 `wrangler d1 migrations` 替代直接 SQL 执行 |
| P2-2 | `worker/routes/` 死代码 | 删除 `worker/routes/` 目录 |
| P2-3 | `next.config.ts` 无 CF 专属配置 | 添加 `output: 'standalone'` 等 |

---

## P3 — 可暂缓

| # | 问题 | 说明 |
|---|------|------|
| P3-1 | y-websocket Node shim 告警 | Workers 支持原生 WebSocket，构建时可能产生非致命告警 |
| P3-2 | `LIKE` 搜索性能 | MVP 阶段数据量小，可暂缓迁移 FTS5 |
| P3-3 | `.bak` 文件残留 | 确认后删除 |

---

## 修复顺序

```
P0-2 (open-next.config.ts) + P0-3 (wrangler.jsonc)
  ↓
P0-1 (API Route Handlers) + P0-4 (DO 独立部署)
  ↓
P1-1 + P1-2 + P1-3 (DO 类型/flush/路径)
  ↓
P2 (死代码清理 + 迁移系统)
```

---

## 验收标准

- [ ] `npx opennextjs-cloudflare build` 成功
- [ ] `npx wrangler dev` 本地预览正常
- [ ] REST API（笔记 CRUD + 搜索）在同域下正常工作
- [ ] Durable Object WebSocket 连接正常
- [ ] 离线编辑 → 恢复后同步正常
- [ ] D1 数据通过 API 正确读写
