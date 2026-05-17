# 调查：WebSocket 连接失败

**日期**: 2026-05-17
**状态**: 待修复

## 现象

浏览器 console 反复输出：

```
WebSocket connection to 'wss://notes.infts.fyi/api/sync/<noteId>?token=...' failed
```

## 根因

### WebSocket URL 构造

`lib/yjs/provider.ts:10-11` 从 `window.location.host` 动态拼接 WebSocket 地址：

```ts
wsBase = `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}`;
// 结果: wss://notes.infts.fyi/api/sync/<noteId>
```

### 架构设计

根据 [PLAN-001](./PLAN-001-cf-deployment-fixes.md) P0-4 方案 A，WebSocket 同步端点被设计为**独立部署的 Worker**：

| Worker | 入口 | 职责 |
|--------|------|------|
| `notes` | `.open-next/worker.js` | Next.js 页面 + REST API |
| sync worker | `worker/index.ts` | WebSocket `/api/sync/*` + Durable Object |

### 缺失项

1. **sync Worker 未部署** — `worker/index.ts` + `worker/durable-objects/note-room.ts` 没有对应的 wrangler 配置，从未上线
2. **`wrangler.jsonc` 缺少 DO 绑定** — 没有 `durable_objects.bindings`、`migrations`、`vars.AUTH_TOKEN`
3. **`/api/sync/*` 路径无处理者** — `notes.infts.fyi` 背后的 Worker 对该路径返回 404

## 数据流分析

```
用户输入
  │
  ├─[Y.Text 本地更新]──── y-indexeddb ───────► IndexedDB       ✅ 始终工作
  │
  ├─[handleCanonicalFlush 2s]── PUT /api/notes/:id/canonical ─► D1  ✅ 在线时工作
  │
  └─[WebSocketProvider]──► wss://.../api/sync/:id ──► DO ──► D1    ❌ 当前断开
                                                      └── 广播给其他客户端
```

| 路径 | 状态 | 说明 |
|------|------|------|
| IndexedDB 本地持久化 | ✅ | y-indexeddb 自动保存 Y.Doc 二进制 |
| REST API canonical flush | ✅ | `app/notes/[id]/page.tsx` 编辑停止 2s 后 PUT 到 D1 |
| WebSocket → DO → D1 | ❌ | sync Worker 未部署，链路断裂 |

## 影响评估

### 不受影响

- **数据完整性** — REST API + IndexedDB 双路径覆盖，离线在线均可保存
- **单设备使用** — 编辑、新建、删除、恢复均走 REST API，功能完整
- **PWA 离线** — IndexedDB 持久化独立于网络状态

### 受影响

- **多端实时同步不可用** — A 端编辑不会实时推送到 B 端，需重新加载页面触发远程拉取
- **控制台噪音** — `y-websocket` 断开后无限重连，持续输出错误日志
- **DO `flushToD1()` 未触发** — DO 无法收到 Yjs update，其 D1 写入逻辑闲置（但被 REST API 路径覆盖）

## 修复方向

1. 为 sync Worker 创建独立的 `wrangler.jsonc`（含 DO binding、migration、AUTH_TOKEN）
2. 部署 sync Worker，使其监听 `/api/sync/*` 路径
3. 在 `notes` Worker 中配置路由，将 `/api/sync/*` 转发至 sync Worker（通过 Service Binding 或 DNS 路由）
