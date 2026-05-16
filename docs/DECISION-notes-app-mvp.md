# 🗒️ 笔记软件重写 · MVP 决策记录

> 目标：把对"基于现有 UI 底子重写个人笔记软件"的讨论结论，逐步固化为可执行的 MVP 决策。
> 说明：本记录只包含已明确的决策与待决项，不展开实现细节（实现细节另立文档）。

---

## 1. 背景与范围

- 复用现有项目 UI 底子：以现有 Dashboard Shell（布局/主题/组件体系）为基础重写笔记软件。
- 使用场景：仅个人使用。
- 关注点：Web 形态与多端同步。

---

## 2. 已确认的 MVP 目标（已决）

### 2.1 客户端形态（已决）

- **选择：Web 应用优先（浏览器可用）**
- 理由（摘要）：
  - 便于快速迭代与跨设备访问
  - 与"多端同步"目标天然一致

### 2.2 多端同步（已决）

- **选择：MVP 必须支持多端同步**
- 同步定义（MVP 级别）：**任意设备登录后可看到同一份笔记数据**（强调跨设备一致性）。

### 2.3 离线使用（已决）

- **选择：必须支持离线使用**
- 离线定义（MVP 级别）：
  - 断网时可查看与编辑笔记（本地持久化）
  - 网络恢复后可自动同步到云端，并拉取其他端的更新
- 补充：离线期间允许存在短暂的不一致，恢复联网后以 CRDT 合并达成收敛。

### 2.4 编辑器范围（已决）

- **选择：MVP 不做富文本**
- 内容形态：以 **纯文本/Markdown** 为核心（具体编辑器实现待定）。

### 2.5 部署与运行环境（已决）

- **选择：MVP 阶段全量部署在 Cloudflare 体系内**
- 约束（MVP）：
  - 前端：Cloudflare Pages（或等价的 Cloudflare 静态托管）
  - API：Cloudflare Workers
  - 实时同步：Cloudflare Durable Objects（WebSocket room）
  - 存储：优先使用 Cloudflare 原生存储（D1 / R2 / KV 组合，具体方案待在"近期决策清单"中细化）
- 备注：
  - **后期允许调整**（例如迁移到外部 Postgres、独立 WebSocket 服务、或混合架构），但 MVP 以 Cloudflare 原生能力优先。

---

## 3. 同步路线评估与结论（已决）

### 3.1 路线定义（已明确）

- **路线 A：中心化存储 + version 乐观锁 +（可选）冲突提示/另存为新笔记**
  - 特点：实现快、运维简单、满足"登录即同步"。
- **路线 B：CRDT / realtime 同步（面向并发编辑与自动合并）**
  - 特点：增量操作同步、可乱序/离线合并、工程量更大；搜索/索引需要"派生文本"。

### 3.2 MVP 同步路线选择（已决）

- **选择：路线 B（CRDT / realtime 同步）**
- 范围约束：**MVP 不做富文本**，协同对象为 **纯文本 / Markdown**。
- 目标效果（MVP 级别）：
  - 多端同时编辑同一篇笔记时，尽量做到**自动合并**，避免"覆盖/另存"为主的冲突处理路径
  - 支持实时更新（WebSocket）传播编辑增量
- 暂不承诺（后续迭代项）：
  - 端到端加密（E2EE）
  - 多人协作与复杂权限模型

---

## 4. 近期决策清单（下一步）

| # | 决策项 | 结论 | 备注 |
|---|--------|------|------|
| 1 | 同步服务形态 | 在 Cloudflare Durable Objects 上自写最小 room 服务：noteId = roomId | 通过 WebSocket 广播 Yjs updates，实现实时同步 |
| 2 | Canonical Markdown 写入策略 | 由客户端导出并写入 D1（作为可迁徙的 canonical 数据面） | — |
| 3 | 存储分工（MVP） | 仅使用 D1：元数据（notes 列表、title、updatedAt、deleted 等）+ canonical_markdown | 暂不使用 R2/KV（后续如需快照/归档再引入） |
| 4 | 离线持久化 | IndexedDB 存 Yjs doc snapshot + pending updates 队列 | 断网可编辑；联网后自动 flush 与收敛 |
| 5 | 搜索（MVP） | 搜索范围：标题 + 正文（canonical_markdown）；排序：按 updatedAt 倒序 | 先不追求高级分词/复杂索引 |
| 6 | 冲突与回滚安全网 | 本地 revision：IndexedDB 保留最近 N 个快照（用于回滚/恢复） | 不强制云端 revisions |
| 7 | 鉴权 / 登录 | 预共享 token；WebSocket 握手即鉴权（失败直接拒绝连接） | 后续如需多用户/跨设备更顺滑登录，再升级为邮箱/OAuth |
| 8 | 自动保存 | 实时保存（不提供手动保存）；UI 需提供保存状态提示（Saving / Saved / Offline） | — |
| 9 | D1 数据模型 | `notes` 表：id, title, canonical_markdown, updatedAt, createdAt, deleted；可选派生 excerpt | 详见 SPEC-001 数据模型章节 |

---

## 5. 结论摘要（截至当前）

- 已确认：**Web 应用**、**多端同步**、**MVP 不做富文本（偏 Markdown/纯文本）**。
- 已确认：MVP 同步采用 **路线 B（CRDT / realtime，同步对象为纯文本/Markdown）**。
- 已确认：CRDT 实现选择 **Yjs**。
- 已确认：MVP 阶段运行环境选择 **Cloudflare**（允许后期调整）。
- 已确认：迁徙策略以 **canonical Markdown/纯文本** 为准（仅个人使用场景），**不保证延续 CRDT 协作状态**（不迁 snapshot/updates）。
- 已确认（MVP）：存储以 D1 为主，canonical 文本为迁徙与搜索基准。

---

## 6. 关联文档

**关联规格书**: [SPEC-001-notes-app-mvp.md](./SPEC-001-notes-app-mvp.md)
**UI 设计规范**: [ui-design-spec.md](./ui-design-spec.md)
