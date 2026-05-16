# 🎨 前端 UI 设计规范

> 按此实现即可，无需自行发挥审美

> 版本：1.0 · 最后更新：2026-05-16
> 状态：定稿

**使用说明**：本页是一份**完全可照抄的 UI 规范**。不要自行提出"改一点会不会更好看"类别的修改。所有颜色、字号、间距、圆角、阴影、动效一律以本文档为准。需要调整请先走评审。

---

## 0. 核心原则（3 条）

1. **克制优于丰富**：有疑问时删，不是加。
2. **留白是元素**：空白不是浪费，是周围元素的呼吸空间。
3. **数字是主角**：用量页的主角是数字与趋势，不是装饰。

---

## 1. 调色板（拷贝到 `globals.css` 即可）

使用 **OKLCH** 色彩空间，与 shadcn/ui 默认体系兼容。

```css
:root {
  /* 中性色（主高使用） */
  --background: oklch(1 0 0);                  /* 纯白 */
  --foreground: oklch(0.145 0 0);              /* 近黑 */
  --muted: oklch(0.97 0 0);                    /* 极淺灰（背景） */
  --muted-foreground: oklch(0.556 0 0);        /* 中灰（剩余说明文） */
  --border: oklch(0.922 0 0);                  /* 描边 */
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);                    /* focus 环 */

  /* 品牌强调色：紫蓝（唯一允许的主颜色，勿随意添加其他颜色）*/
  --primary: oklch(0.546 0.245 262.881);       /* indigo-600 */
  --primary-foreground: oklch(0.985 0 0);

  /* 语义色（仅用于状态提示，不用于装饰）*/
  --success: oklch(0.696 0.17 162.48);         /* emerald-500 */
  --warning: oklch(0.769 0.188 70.08);         /* amber-500  */
  --destructive: oklch(0.637 0.237 25.331);    /* rose-600   */

  /* 数据可视化颜色（只用这 6 个，按顺序取）*/
  --chart-1: oklch(0.546 0.245 262.881);       /* indigo */
  --chart-2: oklch(0.696 0.17 162.48);         /* emerald */
  --chart-3: oklch(0.769 0.188 70.08);         /* amber */
  --chart-4: oklch(0.627 0.265 303.9);         /* violet */
  --chart-5: oklch(0.645 0.246 16.439);        /* rose */
  --chart-6: oklch(0.6 0.118 184.704);         /* teal */
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --muted: oklch(0.205 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --border: oklch(0.269 0 0);
  --input: oklch(0.269 0 0);
  --ring: oklch(0.439 0 0);
  --primary: oklch(0.62 0.214 259.815);        /* indigo-500 */
  --primary-foreground: oklch(0.145 0 0);
}
```

> **禁止**：除上表颜色之外不准出现第二个品牌色；不准出现纯黑 `#000`、纯白以外的饱和背景色；不准使用渐变背景、双色渐变、彩虹色。

---

## 2. 字体与字号

### 2.1 字体栈

```css
/* 正文 */
font-family: "Inter", "PingFang SC", "Noto Sans SC", system-ui, sans-serif;

/* 等宽（用于 Key、数字、代码）*/
font-family: "JetBrains Mono", "SF Mono", ui-monospace, monospace;
```

- 所有**数字**一律加 `font-variant-numeric: tabular-nums;`（Tailwind：`tabular-nums`），保证对齐。
- 货币金额、token 数、RPM/TPM、Key 字符串统一用**等宽字体**。

### 2.2 字号梯度（桌面 / 移动）

| 用途 | 桌面 | 移动 | weight | Tailwind |
|------|------|------|--------|----------|
| 页面大标题 | 32 / 40 | 24 / 32 | 600 | `text-3xl md:text-4xl font-semibold` |
| 区块标题 H2 | 20 / 28 | 18 / 26 | 600 | `text-lg md:text-xl font-semibold` |
| 区块标题 H3 | 16 / 24 | 16 / 24 | 600 | `text-base font-semibold` |
| 正文 | 14 / 22 | 14 / 22 | 400 | `text-sm` |
| 小说明 | 13 / 20 | 13 / 20 | 400 | `text-[13px] text-muted-foreground` |
| Caption | 12 / 18 | 12 / 18 | 500 | `text-xs uppercase tracking-wide text-muted-foreground` |
| **KPI 大数字** | 32 / 40 | 24 / 32 | 600 等宽 | `text-3xl md:text-4xl font-semibold font-mono tabular-nums` |
| **KPI 辅助文** | 13 / 20 | 13 / 20 | 400 | `text-[13px] text-muted-foreground` |

> 表单输入框字号**必须 ≥ 16px**（`text-base`），否则 iOS Safari 会自动放大页面。桌面可用全局 CSS 覆盖为 14px。

---

## 3. 间距与栏格

### 3.1 间距梯度（只用这 7 个值，不准出现 13px、17px 这种凑数）

| Token | px | 用途 |
|-------|-----|------|
| `1` | 4 | 微调 |
| `2` | 8 | 图标与文本、表格 cell 内边距 |
| `3` | 12 | 表单控件间距 |
| `4` | 16 | **默认间距**、卡片内边距（移动） |
| `6` | 24 | 卡片内边距（桌面） |
| `8` | 32 | 区块间距 |
| `12` | 48 | 页面主要区块间距 |

### 3.2 页面栏格

- 桌面主区域最大宽度：**`max-w-7xl`**（1280px），左右 `px-6 lg:px-8` 内边距。
- 移动端左右内边距：**`px-4`**。
- 区块（section）上下间距：`py-8 md:py-12`。

### 3.3 断点（Tailwind 默认，不准修改）

`sm: 640` / `md: 768` / `lg: 1024` / `xl: 1280` / `2xl: 1536`

---

## 4. 圆角、描边、阴影

| 元素 | 圆角 | Tailwind |
|------|------|----------|
| 按钮、输入框、下拉 | 8px | `rounded-lg` |
| 卡片、弹出、抽屉顶部 | 12px | `rounded-xl` |
| 状态胶囊、chip | 全圆 | `rounded-full` |
| 头像 | 全圆 | `rounded-full` |
| 图片、缩略图 | 8px | `rounded-lg` |

- **描边优先，阴影次之**。默认用 `border border-border` 区分层级。
- 仅下面两个场景可用阴影：
  - Popover / Dropdown / Tooltip：`shadow-md`
  - Drawer / Modal：`shadow-xl`
- **不准**给卡片、按钮、表格加阴影。

---

## 5. 图标

- 统一使用 **Lucide**（`lucide-react`）。不允许混用 emoji 作为 UI 图标（只能出现在空状态提示里）。
- 尺寸：
  - 表单 / 按钮内：`size-4`（16px）
  - 顶部导航 / 独立点击：`size-5`（20px）
  - 空状态插图：`size-12`（48px）
- 线宽默认 `1.5`，lucide 默认值。**不要添加填充色**，保持线性。
- 颜色：与同行文字颜色一致，默认 `text-muted-foreground`。

---

## 6. 动效

| 场景 | 时长 | 缓动 |
|------|------|------|
| hover 变色 / 描边 | 120ms | `ease-out` |
| 弹出进入 | 150ms | `ease-out` |
| 弹出退出 | 100ms | `ease-in` |
| Drawer 上滑 | 250ms | `cubic-bezier(0.32, 0.72, 0, 1)` |
| Skeleton 闪烁 | 1500ms | `ease-in-out infinite` |

- **禁止**使用 spring 跳动、旋转 360°、缩放 > 1.05 的动画。
- 动画只服务于「告知状态变化」，不服务于「炫技」。

---

## 7. 组件规范

以下组件全部使用 **shadcn/ui**，禁止自行重写样式。

### 7.1 按钮

| 类型 | 何时用 | className |
|------|--------|-----------|
| Primary | 每个区块最多 1 个主动作（查询、保存） | `<Button>` |
| Outline | 次要动作（取消、重置） | `<Button variant="outline">` |
| Ghost | 图标按钮、表格行内动作 | `<Button variant="ghost">` |
| Destructive | 删除、清除本地 Key | `<Button variant="destructive">` |

- 高度：桌面 `h-9`（36px），移动 `h-11`（44px）。
- 同一区块内不要出现两个 Primary 按钮。

### 7.2 表单输入

```typescript
<Input className="h-10 md:h-9 text-base md:text-sm font-mono" />
```

- Key 输入框使用**等宽字体**，默认 `type="password"`，右侧提供眼睛图标切换可见。
- 补充说明文（`helper text`）放在输入框**下方**，`text-[13px] text-muted-foreground mt-1.5`。
- 错误提示同位置，`text-destructive`，同时输入框描边转 `border-destructive`。

### 7.3 卡片（Card）

```typescript
<div className="rounded-xl border bg-card p-6 md:p-6">
  <div className="text-xs uppercase tracking-wide text-muted-foreground">本月费用</div>
  <div className="mt-2 text-3xl md:text-4xl font-semibold font-mono tabular-nums">$128.40</div>
  <div className="mt-1 text-[13px] text-muted-foreground">较上月 +12%</div>
</div>
```

- KPI 卡片结构固定为：**Caption → 大数字 → 辅助文**，三行。
- 桌面一行 3–4 个 KPI 卡片（`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4`）。

### 7.4 表格

- 表头：`text-xs uppercase tracking-wide text-muted-foreground font-medium`，背景 `bg-muted/50`。
- 行高：桌面 44px，移动 56px。
- 行分隔：`border-b border-border`，**不准**隶行变色（zebra striping）。
- hover 行：`hover:bg-muted/50`。
- 数字列永远右对齐：`text-right tabular-nums font-mono`。
- 移动端隐藏表格，换为卡片列表（见 §10）。

### 7.5 状态胶囊与状态点

优先使用**色点 + 文字**，不要用彩色填充胶囊。

```typescript
<span className="inline-flex items-center gap-1.5 text-sm">
  <span className="size-1.5 rounded-full bg-emerald-500" />
  active
</span>
```

| 状态 | 点色 |
|------|------|
| active | `bg-emerald-500` |
| disabled | `bg-zinc-400` |
| revoked | `bg-rose-500` |
| expired | `bg-amber-500` |

### 7.6 Tabs

- 使用**下划线风格**，不使用胶囊风格。
- 选中：`border-b-2 border-foreground font-medium`；未选中：`text-muted-foreground`。

### 7.7 Drawer / Sheet

- 移动端默认从**底部弹出**（Vaul），顶部圆角 `rounded-t-xl`，顶部中间加拖拽指示条 `h-1 w-12 rounded-full bg-muted`。
- 桌面端从**右侧抽出**（Sheet），宽度 `w-[420px]`。

### 7.8 Tooltip

- `text-xs`、`bg-foreground text-background`、圆角 `rounded-md`、阴影 `shadow-md`、默认延迟 300ms。
- 移动端不使用 Tooltip，改为点击信息图标说明。

### 7.9 Dialog / Modal

**基础库**：`@base-ui/react/dialog`（或 shadcn/ui `Dialog` + `AlertDialog`），不允许自行封装弹窗逻辑。

#### 宽度梯度（只用这 3 档）

| 档位 | 最大宽度 | Tailwind | 适用场景 |
|------|----------|----------|----------|
| S | 384px | `sm:max-w-sm` | 确认、删除、简短表单（≤ 3 个字段） |
| M | 480px | `sm:max-w-md` | 编辑表单、详情预览 |
| L | 640px | `sm:max-w-lg` | 多步表单、数据表格展示 |

- 所有档位共享移动端兜底：`max-w-[calc(100%-2rem)]`，保证左右留 16px 安全边距。
- **不准**出现表外宽度（如 `max-w-2xl`、`w-[560px]`）。

#### Overlay

```typescript
<DialogOverlay className="fixed inset-0 bg-black/10 backdrop-blur-xs" />
```

- 透明度 `10%`，不准更深（遮挡内容）也不准更浅（层级不清）。
- `backdrop-blur-xs`（2px），仅作微弱提示，不是毛玻璃效果。

#### Content 容器

```typescript
<DialogContent
  className="
    fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
    max-w-[calc(100%-2rem)] sm:max-w-sm
    rounded-xl bg-popover p-4
    ring-1 ring-foreground/10 shadow-xl
    max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden
  "
/>
```

- 圆角 `rounded-xl`（12px），与 §4 卡片一致。
- 阴影 `shadow-xl`，与 §4 Drawer / Modal 规定一致。
- 描边使用 `ring-1 ring-foreground/10`，不用 `border`。
- **高度约束**：`max-h-[calc(100dvh-2rem)]` + `flex flex-col overflow-hidden`，防止内容溢出视口。

#### 内部布局（Header / Body / Footer）

```typescript
{/* Header：固定 */}
<div className="flex items-center justify-between">
  <DialogTitle className="text-base font-semibold">标题</DialogTitle>
  <Button variant="ghost" size="icon" className="size-7">
    <X className="size-4" />
  </Button>
</div>

{/* Body：可滚动 */}
<div className="mt-3 flex-1 overflow-y-auto -mx-4 px-4">
  {children}
</div>

{/* Footer：固定，贴底 */}
<div className="-mx-4 -mb-4 rounded-b-xl border-t bg-muted/50 p-4 flex items-center justify-end gap-2">
  <Button variant="outline">取消</Button>
  <Button>确认</Button>
</div>
```

- **Header**：标题 `text-base font-semibold`，关闭按钮 Ghost `size-7`，图标 `size-4`。
- **Body**：`flex-1 overflow-y-auto`，长内容自动滚动；`-mx-4 px-4` 保持滚动条贴边。
- **Footer**：`-mx-4 -mb-4` 出血布局，`border-t` 分隔，`bg-muted/50` 微灰底，按钮右对齐。Footer 内按钮遵循 §7.1：最多 1 个 Primary，取消用 Outline。
- 无 Footer 的简单弹窗（如纯信息展示）可省略 Footer，但 Header 必须保留关闭按钮。

#### AlertDialog（确认 / 破坏性操作）

```typescript
<AlertDialogContent className="sm:max-w-sm">
  <AlertDialogHeader>
    <AlertDialogTitle>确认删除？</AlertDialogTitle>
    <AlertDialogDescription className="text-sm text-muted-foreground">
      此操作不可撤销。
    </AlertDialogDescription>
  </AlertDialogHeader>
  <AlertDialogFooter className="-mx-4 -mb-4 rounded-b-xl border-t bg-muted/50 p-4">
    <AlertDialogCancel asChild>
      <Button variant="outline">取消</Button>
    </AlertDialogCancel>
    <AlertDialogAction asChild>
      <Button variant="destructive">删除</Button>
    </AlertDialogAction>
  </AlertDialogFooter>
</AlertDialogContent>
```

- 确认弹窗**只用 S 档**（`sm:max-w-sm`），不准放大。
- 破坏性操作使用 `variant="destructive"` 按钮；普通确认使用 Primary。
- **不准**使用浏览器原生 `confirm()` / `alert()`。

#### 动效

与 §6 一致，不额外定义：

| 阶段 | 时长 | 缓动 | 变换 |
|------|------|------|------|
| 进入 | 150ms | `ease-out` | `fade-in-0` • `zoom-in-95` |
| 退出 | 100ms | `ease-in` | `fade-out-0` • `zoom-out-95` |

- Overlay 同步 fade，不单独定义时长。
- **不准**添加 slide、spring、bounce 效果。

#### 移动端适配

- 简单确认弹窗（S 档）保持居中 Dialog，不转 Drawer。
- M / L 档弹窗在 `< md` 断点下**转为底部 Drawer**（复用 §7.7 规范：`rounded-t-xl`，顶部拖拽条 `h-1 w-12 rounded-full bg-muted`，Vaul 驱动）。
- Drawer 最大高度 `max-h-[85dvh]`，内部 Body 同样 `overflow-y-auto`。

#### 嵌套与层级

- **不准**弹窗中再弹弹窗。需要二级确认时使用 AlertDialog 替换当前内容，或用内联确认（按钮文案变为「确认删除？」+ 倒计时）。
- z-index 统一由 shadcn/ui 管理，不准手动写 `z-[9999]`。

> **禁止**：全屏弹窗（`max-w-full`）、弹窗嵌套弹窗、无关闭按钮的弹窗、自定义 z-index、弹窗内放图表或复杂表格（改用独立页面）。

---

## 8. 数据可视化

### 8.1 图表通用规则

- 使用 **Recharts**，不允许引入第二个图表库。
- 颜色仅从 `--chart-1` 到 `--chart-6` 取用，按顺序分配。
- **去掉：**背景色、纵向网格线、轴线、轴纯度线。
- **保留：**淺色水平虚线网格（`strokeDasharray="3 3"`，`stroke="var(--border)"`）。
- 轴文字：`fill: var(--muted-foreground)`, `fontSize: 12`。
- Tooltip：白底 `bg-background`、描边 `border`、圆角 `rounded-md`、`shadow-md`、`text-sm`。

### 8.2 折线图

- 线宽 `strokeWidth={2}`，不使用阴影，默认不填充面积。
- 如需填充（仅单条线时）：`fillOpacity=0.08`，颜色同线。
- 点：hover 才出现，默认隐藏。

### 8.3 柱状图

- 柱间距：`barCategoryGap="30%"`。
- 圆角：`radius={[4, 4, 0, 0]}`。
- 单色、不加描边。

### 8.4 仪表盘（RPM/TPM 实时使用率）

- **不要环形仪表盘**。使用**水平进度条 + 数字**。
- 超过 80%：进度条变 `bg-amber-500`；超过 95%：`bg-rose-500`。

### 8.5 数字格式化

| 类型 | 格式 | 举例 |
|------|------|------|
| 金额 | 2 位小数、千分位、币种前缀 | `$1,234.56` |
| 调用次数 < 10000 | 原值、千分位 | `8,421` |
| 调用次数 ≥ 10000 | k/M 缩写、1 位小数 | `12.4k` / `3.1M` |
| Token | 同上 | `1.2M` |
| 百分比 | 整数 | `87%` |
| 日期 | `YYYY-MM-DD` 或用户区域 | `2026-05-14` |
| 时间 | 24 小时制 | `19:30` |
| 相对时间 | 中文 | `5 分钟前` |

---

## 9. 页面状态

### 9.1 加载中

- **不要 spinner**。使用 **skeleton**：`bg-muted animate-pulse rounded-md`。
- KPI 卡片 skeleton：宽高与真实卡片一致，内部三条灰条。
- 图表 skeleton：一个宽度 100%、高度同图表的灰框。

### 9.2 空状态

- 居中、垂直布局：图标（`size-12 text-muted-foreground`）→ 标题（`text-base font-semibold`）→ 说明（`text-sm text-muted-foreground`）→ 主动作按钮。
- 上下间距 `space-y-3`，外层 `py-12 md:py-16`。

### 9.3 错误状态

- 提示文本「发生了什么」**「怎么办」**两行，不要遇到技术详情。
- 提供「重试」按钮。

### 9.4 Toast

- 使用 **sonner**，位置桌面 `top-right`、移动 `top-center`。
- 默认 3s 自动消失；错误不自动消失。

---

## 10. 移动端适配

### 10.1 表格 → 卡片列表

在 `< md` 断点下，表格全部换成卡片：

```typescript
<div className="rounded-xl border p-4 space-y-3">
  {/* 顶部：Key 名 + 状态 */}
  <div className="flex items-center justify-between">
    <div className="font-mono text-sm">prod-key-a1b2···</div>
    <StatusDot status="active" />
  </div>
  {/* 中部：主要指标，两列 */}
  <div className="grid grid-cols-2 gap-3">
    <Metric label="费用" value="$128.40" />
    <Metric label="调用" value="1,204" />
    <Metric label="RPM" value="42 / 60" />
    <Metric label="TPM" value="8k / 20k" />
  </div>
  {/* 底部：到期 */}
  <div className="text-[13px] text-muted-foreground">剩 23 天到期</div>
</div>
```

### 10.2 点击区尺寸

- 所有可点击元素最小 `44 × 44px`。
- 表单输入框高度 `h-11`。

### 10.3 导航

- 顶部 sticky，高度 `h-14`，背景 `bg-background/80 backdrop-blur`。
- 不使用底部 tab。顶部只放：品牌 · 当前页标题 · 右侧"Key 管理"图标。

### 10.4 使用 `100dvh`

```css
.full-screen { min-height: 100dvh; }
```

---

## 11. 暗色模式

- 跟随系统默认值，提供手动切换按钮（放在右上角下拉里面）。
- 使用 `next-themes`。色变量已在 §1 定义，组件无需额外适配。
- 图表使用同名 CSS 变量，自动跟随。

---

## 12. 可访问性（可以简单，但不能缺）

- 所有表单控件有 `<label>` 关联。
- focus 状态使用 `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`。
- 颜色对比度 ≥ WCAG AA（4.5:1），不准用淺灰色作为正文。
- 状态不仅以颜色传达，要加文字 / 图标。

---

## 13. 红线清单（严禁出现）

- 渐变背景、彩色发光、玻璃拟态之外的装饰性模糊效果
- 加粗描边（> 1px）、外发光、彩色阴影
- 字体不是 Inter / JetBrains Mono
- 颜色不是本文档列出的变量
- 多色 / 彩虹色图表（>6 个调色）
- emoji 作为 UI 控件图标（空状态插画除外）
- 加粗 / 斜体 / 下划线混用在一句话里
- 中英文之间缺少空格
- 不是 tabular-nums 的数字列
- 表格隔行变色（zebra）
- 环形仪表盘 / 3D 图表 / 饱和的饱和色填充
- 带 emoji 的页面标题（页面 icon 字段除外）
- 超过三层的信息嵌套

---

## 14. 验收检查表（上线前逐项勾选）

- [ ] 页面上只出现了 §1 中列出的颜色
- [ ] 所有数字使用等宽字体且右对齐
- [ ] 所有间距取自 §3.1 表格
- [ ] 没有出现饱和背景色或渐变
- [ ] 所有点击区在移动端 ≥ 44px
- [ ] iOS Safari 上输入框不会触发页面缩放
- [ ] 加载状态不是 spinner 而是 skeleton
- [ ] 暗色模式下图表颜色自动跟随
- [ ] 表格在移动端已换为卡片列表
- [ ] Tab 键可以逐个 focus 所有交互元素且 ring 可见
- [ ] 超过 80% 阈值的 RPM/TPM 进度条变色正确

---

> **争议付表决**：如果他觉得某项需要例外，请走「提议 → 加项」流程，不要在代码里先改后汇报。本规范是「默认拒绝」制。
