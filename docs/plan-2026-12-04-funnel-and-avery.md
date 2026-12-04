# TileStencil 2026-12-04 升级施工蓝图：漏斗急救（模块 A）+ Avery 5395 / 5366 办公常青页（模块 B）

> **分工声明**：本文档由规划与文案架构师定稿，供执行工程师（GPT-6.2-Astra）严格照图施工。
> **核心红线**：浏览器 100% 本地处理、零上传用户数据、免费 PDF 绝不拦截或阉割、零需改动 Waffo/PayPal 后台配置、严格保护 7 个 `CITED_ROUTES` 与 5 个圣诞热页的 SSR HTML。

---

## 0. 现状核查结论（全部基于真实源码核实）

### 0.1 已上线支付商品与真实定价（零需动后台）

经核对 `lib/waffo.ts`、`lib/paypal.ts`、`functions/api/svg/config.ts`、`functions/api/svg/order.ts`、`functions/api/svg/waffo-session.ts` 与 `lib/unlock.ts`，线上已完整支持且闭环的 4 个 `Product` 枚举如下：

| `Product` Key | 默认定价 (`USD`) | Waffo 环境变量 | PayPal 订单描述 (`DESCRIPTION`) | 解锁持久化 (`lib/unlock.ts`) | 实际交付内容 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `"svg"` | `$1.99` (`SVG_PRICE_USD`) | `WAFFO_PRODUCT_ID` | `TileStencil cut-ready SVG stencil export` | `sessionStorage` (`grantSingle`) / 组件内存 `unlockedImage` | 当前单张模板/纸样的可切割 SVG（毫米级真实尺寸） |
| `"pack"` | `$4.99` (`PACK_PRICE_USD`) | `WAFFO_PACK_PRODUCT_ID` | `TileStencil Christmas SVG pack` | `localStorage` 永久 (`tilestencil:pack:christmas`, `grantPack`) | **全部 28 张圣诞图库 SVG + 3 个圣诞纸样 SVG（袜子/姜饼屋/姜饼人）+ 6 份圣诞袜打印店整张大 PDF（24×36/36×48/A1/A0）打包 ZIP**（见 `components/ChristmasPack.tsx:L27-L68`） |
| `"sheet"` | `$1.99` (`SHEET_PRICE_USD`) | `WAFFO_SHEET_PRODUCT_ID` | `TileStencil print-shop pattern PDF` | `sessionStorage` (`christmas-sheet-stocking`, `grantSingle`) | 圣诞袜整张打印店版 PDF（3 个尺码全解锁，免裁剪拼接） |
| `"list"` | `$2.99` (`LIST_PRICE_USD`) | `WAFFO_LIST_PRODUCT_ID` | `TileStencil full print file (labels or tickets)` | `localStorage` 7 天 (`tilestencil:paid:<slug>`, `grantTimed`) | 列表型工具 7 天不限次/不限量完整 PDF 导出（已有 `address-labels`、`raffle-tickets`，本轮直接复用于 `avery-5395`、`avery-5366`） |

### 0.2 各高导出页面付费触发断层诊断

为什么 6 天内产生 **998 份免费 PDF 导出，仅 4 次打开付费墙（0.4%）**？逐页源码核查发现 4 处结构性漏水：

1. **圣诞 4 大纸样页（12 月流量主力）**：
   - `components/StockingPatternApp.tsx`：已有 `PrintShopOffer`（`$1.99` `sheet`）和 `PatternSvgOffer`（`$1.99` `svg` + `$4.99` `pack`），但静态排在主按钮与 `grid-note` 下方，手机端全部在首屏外；用户点完 `Download pattern PDF` 后只有一行绿色小字，**完全没有在下载完成瞬间承接“不想剪胶带拼接 / 打包拿全套圣诞文件”的冲动**。
   - `components/GingerbreadHouseApp.tsx`、`components/GingerbreadManApp.tsx`：仅有底部静态 `PatternSvgOffer`（`$1.99` `svg` + `$4.99` `pack`），下载后零反馈式升级承接。
   - `components/TreeSkirtApp.tsx`：**当前页面完全没有任何付费组件**（零 `pack` 入口）。虽然该页暂无树裙 SVG，但树裙缝纫用户极高概率同时需要圣诞袜纸样、姜饼屋/姜饼人纸样与 28 张圣诞装饰模板，完全可以在下载后诚实交叉推荐已上线的 `$4.99` `pack`（绝不虚构树裙 SVG）。
2. **`components/TileStencilApp.tsx`（含英文/西语/葡语/中文全部大图与模板工具）**：
   - **模板/字母模式（`renderMode === "template"`）**：包括 `/photo-to-stencil`、`/cricut-stencil-maker`、`/letter-stencils`（默认 `renderMode: "template"`）、`/pumpkin-stencil-maker`、`/spray-paint-stencil-maker`、`/wood-burning-stencil-maker`、`/airbrush-stencil-maker`、`/tattoo-stencil-maker` 以及西/葡对应页。这些页已有 `$1.99` SVG 按钮，但在用户点击免费 `Export tiled PDF` 成功后只有 4.5 秒后自动消失的绿色提示，没有紧贴其下的无缝升级卡。
   - **纯海报/灰度模式（`renderMode === "original" | "grayscale"`）**：如 `/` 默认、`/es/block-posters-gratis`、`/rasterbator-alternative`。**禁止硬弹无关的 `$1.99` SVG 卡**——彩图海报用户没有 `stencilBuild`，强推黑白切割 SVG 只会破坏信任。
3. **列表工具（`components/LabelMakerApp.tsx`、`components/RaffleTicketApp.tsx` 及新 Avery 5395/5366）**：
   - 当用户列表超过免费额度（`limited === true`）并点了免费试打按钮（如下载前 30 张标签 / 前 100 张抽奖券）后，紧贴成功提示弹出原地升级卡，直接拉起已有 `list`（`$2.99` 7 天无限）弹窗，承接“刚验完第一张，立刻出完整版”的黄金时刻。名单未超限时（`total <= free`）**不展示**任何升级卡。
4. **纯免费无对应商品页（`components/GridDrawingApp.tsx`、静态图库页 `/free-stencils/*`）**：
   - `GridDrawingApp` 暂无付费商品，**不加**无关升级卡；
   - `/free-stencils/christmas` 为 5 个圣诞热页之一且已有顶部 `ChristmasPackBanner`，**严禁修改其 SSR 正文、卡片或内链**。

### 0.3 严格不可触碰红线清单（Astra 施工前必读）

- **7 个 `CITED_ROUTES`**（见 `lib/site.ts`）：`home` (`/`)、`photoToStencil` (`/photo-to-stencil`)、`halloweenStencils` (`/free-stencils/halloween`)、`cricutStencil` (`/cricut-stencil-maker`)、`rasterbatorAlternative` (`/rasterbator-alternative`)、`posterGuide` (`/print-image-on-multiple-pages`)、`raffleTickets` (`/raffle-ticket-template`)。
- **5 个圣诞热页**：`/christmas-stocking-pattern`、`/gingerbread-house-template`、`/christmas-tree-skirt-pattern`、`/gingerbread-man-template`、`/free-stencils/christmas`。
- **对上述 12 页的 SSR 零改动铁律**：
  - 严禁修改它们的 `metadata`（`title`、`description`、`keywords`）、`H1`、`H2`、正文段落、`QuickAnswer`、FAQ 与静态内链；
  - **特别注意 `components/SiteFooter.tsx` 与 `components/SiteHeader.tsx`**：因为它们会渲染在上述 12 页的 SSR HTML 中，**本轮禁止向 `SiteFooter.tsx` 或 `SiteHeader.tsx` 添加 `/avery-5395-template` 或 `/avery-5366-template` 链接**！
  - 模块 A 的导出后升级卡初始 React 状态必须为 `false`，**仅在客户端免费 PDF 下载成功回调后动态渲染**，确保 Googlebot 抓取到的初始 SSR HTML 与改动前 100% 字节一致。
- **未跟踪临时文件隔离**：`inject_letter_data.py` 与 `update_worker_with_letter.mjs` 严禁 `git add`、严禁修改、严禁删除。
- **自动测试守门陷阱预警（已核实真实测试源码）**：
  1. `tests/markup.test.ts` 会扫描 `app/` 与 `components/` 中每一个静态 `className` token，要求 **100% 在 `app/globals.css` 中有对应 `.classname` 规则**；同时要求 `app/(en)` 中所有字面量 `href="/..."` 必须用 `localizedPath("en", ...)`（禁止手写未登记的字面量路径）。
  2. `tests/i18n.test.ts` 会静态扫描 `LOCALIZED_FILES`（含 `components/TileStencilApp.tsx`、`components/SvgPaywall.tsx` 等）里的所有 `t("中", "En")` 与 `[zh, en]` 对，**凡新增在 `TileStencilApp.tsx` 中的英文 UI 串（含新 `HUB_CARDS` 标题/描述/CTA 及 Post-Export 升级卡文案）必须同步写入 `lib/i18n/es.ts` 和 `lib/i18n/pt.ts`，且 `{placeholder}` 完全一致**。
  3. `tests/seo.test.ts` 硬编码校验 `sitemap()` 完整 URL 列表，新增两个 Avery 路由后必须同步更新 `tests/seo.test.ts`。
  4. `tests/peripheral-links.test.ts` 精确断言 `PERIPHERAL_HUB_ROUTES` 与 `TARGET_ROUTES` 集合相等，且在所有 `CITED_ROUTES` 上不可见；新增 `avery5395`、`avery5366` 后需同步更新该测试的 `TARGET_ROUTES`。

---

## 1. 模块 A 精确施工规格（导出后无缝升级卡 + 漏斗匿名设备拆分）

### 1.1 匿名漏斗升级：`lib/funnel.ts`、`functions/api/funnel.ts`、`scripts/funnel-report.mjs`、`components/PrivacyPage.tsx`

#### A.1.1 事件白名单与设备维度设计（`lib/funnel.ts`）

1. **新增 1 个白名单事件 `post_export_offer_shown`**（强烈采纳，用于精确拆分「看到了没买」vs「根本没触发升级卡」）：
   ```ts
   export const FUNNEL_EVENTS = [
     "free_pdf_export",
     "post_export_offer_shown",
     "paywall_open",
     "checkout_paypal_click",
     "checkout_waffo_click",
     "unlock_complete",
   ] as const;

   export const FUNNEL_DEVICES = ["mobile", "desktop"] as const;
   export type FunnelDevice = (typeof FUNNEL_DEVICES)[number];
   export type ParsedFunnelDevice = FunnelDevice | "legacy";

   export function isFunnelDevice(value: unknown): value is FunnelDevice {
     return value === "mobile" || value === "desktop";
   }
   ```
2. **零 PII 粗粒度设备判定函数**（严禁读取 `navigator.userAgent`、严禁 Cookie/IP/屏幕精确分辨率）：
   ```ts
   export function detectFunnelDevice(): FunnelDevice {
     if (typeof window === "undefined") return "desktop";
     const narrow = typeof window.innerWidth === "number" && window.innerWidth > 0 && window.innerWidth <= 768;
     const coarse = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
     return narrow || coarse ? "mobile" : "desktop";
   }
   ```
3. **100% 向后兼容的 KV 键名格式**：
   - 历史旧键（3 段，无设备后缀）：`fn:<YYYY-MM-DD>:<route>:<event>` → `parseFunnelKey` 返回 `{ date, route, event, device: "legacy" }`。
   - 新键（4 段，带设备后缀）：`fn:<YYYY-MM-DD>:<route>:<event>:<device>` → `parseFunnelKey` 返回 `{ date, route, event, device }`。
   - `funnelKey(date: string, route: string, event: FunnelEvent, device?: FunnelDevice): string`：
     - 传入 `device` 时返回 `` `fn:${date}:${route}:${event}:${device}` ``；
     - 未传入 `device` 时返回 `` `fn:${date}:${route}:${event}` ``（完全兼容旧单测及部署切换期旧前端缓存）。
   - `parseFunnelKey(key: string)` 改用 `key.slice(3).split(":")` 解析（因为 `date`、`route`、`event`、`device` 均不含冒号）：
     - `parts.length === 3` → 校验 `date` / `cleanFunnelRoute(route) === route` / `isFunnelEvent(event)` → 返回 `{ date, route, event, device: "legacy" }`；
     - `parts.length === 4` → 额外校验 `isFunnelDevice(parts[3])` → 返回 `{ date, route, event, device: parts[3] }`；
     - 其他长度 → 返回 `null`。
4. **客户端上报 `trackFunnelEvent(event: FunnelEvent, route?: string, device?: FunnelDevice)`**：
   - 默认 `const dev = device ?? detectFunnelDevice();`
   - 发送 JSON：`JSON.stringify({ event, route: path, device: dev })`（沿用 `navigator.sendBeacon` + `fetch(..., { keepalive: true, credentials: "omit" })`）。

#### A.1.2 服务端接口（`functions/api/funnel.ts`）

- 解析 `body = { event?: unknown; route?: unknown; device?: unknown }`；
- 校验顺序：Origin 白名单 → KV 绑定 → JSON 解析 → `isFunnelEvent(body.event)` → `cleanFunnelRoute(body.route)` → **若 `body.device !== undefined` 且 `!isFunnelDevice(body.device)` 返回 `400 { ok: false, reason: "invalid_device" }`**；
- 生成键：`const key = funnelKey(utcDateString(), route, body.event, isFunnelDevice(body.device) ? body.device : undefined);`
- 仍只写入 `String(next)` 与 `metadata: { count: next }`，`expirationTtl: YEAR_SECONDS`，绝不读写 IP、UA 或 Cookie。

#### A.1.3 报表脚本升级（`scripts/funnel-report.mjs`）

- `EVENTS` 同步加入 `"post_export_offer_shown"`；
- `parseKey(key)` 兼容 3 段旧键（`device: "legacy"`）与 4 段新键（`device: "mobile" | "desktop"`）；
- 新增 CLI 参数 `--device mobile|desktop|legacy|all`（默认 `all`）；
- 聚合维度扩展为：`total`、`byDevice`（`desktop` / `mobile` / 仅当有旧数据时显示 `legacy`）、`byRoute`、`byDate`；
- 表格输出增加：
  - 新增 `Offer` 列（`post_export_offer_shown`）与 `PW/Off` 转化率列（`pct(paywall_open, post_export_offer_shown)`），保留原 `PDF / Paywall / PayPal / Waffo / Unlock / PW/PDF / Chk/PW / Unl/Chk`；
  - 在 `=== Totals by Route ===` 前输出 `=== Totals by Device ===` 区块；
  - `--json` 输出增加 `byDevice` 字段，保持 `range / total / byRoute / byDate` 顶层结构向后兼容。

#### A.1.4 隐私页同步披露（`components/PrivacyPage.tsx`）

仅更新两处关于 `/api/funnel` 的说明段落及底部日期，不改动其他条款：

- **英文 `"What we do not collect"` 中 `/api/funnel` 句替换为**：
  > We also keep anonymous daily aggregate counts at /api/funnel for six fixed product actions (free PDF export, showing an optional post-export upgrade card, opening checkout, clicking a payment option, and completing an unlock), storing only the UTC date, page path, a coarse screen-size/pointer category (mobile or desktop), and total count—never your user-agent string, IP address, cookies, user identifier, image, filename, size settings, or typed input.
- **中文 `"我们不收集什么"` 中 `/api/funnel` 句替换为**：
  > 此外，在免费 PDF 导出、展示可选的导出后升级卡片、打开付费窗口、点击付款方式和解锁完成这几个节点，浏览器会向本站 /api/funnel 发送一次匿名汇总计数，只按 UTC 日期、页面路径、粗略设备类型（mobile 或 desktop，仅根据窗口宽度或触控指针判断）和固定事件名累加总数，不记录浏览器 User-Agent、IP、Cookie、用户标识、图片、文件名或任何输入内容。
- **英文 `"How you can verify this"` 中 `/api/funnel` 句替换为**：
  > In your browser developer tools Network panel, a Cloudflare analytics request may appear after the page loads, and exporting a PDF or opening checkout may send a tiny anonymous counter ping to /api/funnel containing only the page path, event name, and coarse device category (mobile or desktop). Choosing an image and exporting a PDF never sends your image, filename, or size settings. If the product ever changes this principle, this page and the interface will say so clearly first.
- **中文 `"你可以如何确认"` 中 `/api/funnel` 句替换为**：
  > 使用浏览器开发者工具的 Network 面板时，页面加载后可能出现 Cloudflare 的统计请求；导出 PDF 或打开付费框时，可能会向 /api/funnel 发送一条仅包含页面路径、事件名和粗略设备类型（mobile/desktop）的匿名计数请求，不会发送 User-Agent、图片、文件名或尺寸设置，选择图片和导出 PDF 的流程中不应出现任何图片上传请求。未来若产品需要改变这项原则，会先更新本页并在界面中明确说明。
- **更新日期**：`最后更新：2026-12-04。` / `Last updated 2026-12-04.`

---

### 1.2 导出后无缝升级卡（Post-Export Upgrade Card）设计与接入规范

#### A.2.1 共享展示组件：`components/PostExportOffer.tsx`

设计为**纯客户端动态原地卡片**（非侵入式、不拦截下载、不遮挡主下载按钮、兼容 iOS Safari 原生下载弹窗、对 SSR HTML 零影响）：

```tsx
export interface PostExportAction {
  label: string;
  price?: string;
  onClick: () => void;
  disabled?: boolean;
}

export interface PostExportOfferProps {
  /** 每次免费 PDF 成功导出递增的序号，用于去重上报 post_export_offer_shown 并平滑滚动到视野内 */
  showKey: number;
  kicker: string;
  title: string;
  body: string;
  primary: PostExportAction;
  secondary?: PostExportAction;
  note?: string;
  dismissLabel?: string;
  onDismiss: () => void;
}
```

**交互与无障碍硬性细节**：
1. **曝光打点去重**：用 `lastTrackedKey = useRef<number>(0)`；当 `showKey > 0 && showKey !== lastTrackedKey.current` 时，执行 `lastTrackedKey.current = showKey; trackFunnelEvent("post_export_offer_shown");`。
2. **自动入屏（不突兀）**：在 `useEffect([showKey])` 中，若 `!window.matchMedia("(prefers-reduced-motion: reduce)").matches`，调用 `cardRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })`，确保 320px–430px 手机端点击下载后一眼可见该卡片，同时主下载按钮仍在其正上方可随时重下。
3. **样式规则（必须全部写入 `app/globals.css` 以通过 `tests/markup.test.ts`）**：
   - `.post-offer`：`margin-top: 12px; padding: 14px 16px; border: 1.5px solid var(--accent); border-left: 4px solid var(--accent); border-radius: 12px; background: #fff9f1; display: grid; gap: 10px;`
   - `.post-offer-head`：`display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;`
   - `.post-offer-kicker`：`margin: 0 0 2px; color: var(--accent-dark); font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;`
   - `.post-offer-title`：`margin: 0; color: var(--ink); font-size: 15px; line-height: 1.35;`
   - `.post-offer-close`：`flex: none; min-width: 32px; min-height: 32px; border: 1px solid var(--rule); border-radius: 8px; background: transparent; color: var(--muted); font-size: 18px; line-height: 1; cursor: pointer;`
   - `.post-offer-body`：`margin: 0; color: var(--muted); font-size: 13px; line-height: 1.5;`
   - `.post-offer-actions`：`display: grid; gap: 8px;`
   - `.post-offer-primary`：复用品牌强调色主按钮风格（`min-height: 44px; padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; border: 0; border-radius: 9px; background: var(--accent); color: #fffdf8; font: inherit; font-weight: 600; text-align: left; cursor: pointer;`）+ `:hover` / `:focus-visible` / `:disabled` 状态。
   - `.post-offer-secondary`：`min-height: 42px; padding: 9px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; border: 1px solid #cfc5b6; border-radius: 9px; background: #fff; color: var(--ink); font: inherit; font-size: 14px; font-weight: 600; text-align: left; cursor: pointer;`
   - `.post-offer-price`：`flex: none; font-variant-numeric: tabular-nums; white-space: nowrap;`
   - `.post-offer-note`：`margin: 0; color: var(--muted); font-size: 12px; line-height: 1.45;`

#### A.2.2 圣诞打包一键下载助手增强（`components/ChristmasPack.tsx`）

在 `components/ChristmasPack.tsx` 中导出一个通用辅助函数 `downloadChristmasPackZip(onProgress?: (done: number, total: number) => void): Promise<void>`：
- 延迟 `const { CHRISTMAS, designFiles } = await import("@/lib/gallery");` 获取全部 28 张圣诞设计；
- 复用既有 `buildPackZip(...)` 并调用 `saveFile("tilestencil-christmas-svg-pack.zip", bytes as BlobPart, "application/zip")`；
- 这样**在 4 个圣诞纸样页中任意一页购买 `$4.99` Christmas Pack 后，都能当场直接触发完整 ZIP 下载**（同时保留 `/free-stencils/christmas/#pack` 的回下链接），无需跳转页面二次点击！

#### A.2.3 逐组件接入矩阵与定稿转化文案

> **文案铁律**：「每个字、每个按钮都不多余」，直击「免剪刀胶带拼接 / Cricut 一刀切 / 一张全套免重复付」痛点，杜绝营销废话。

| 接入组件 | 触发条件（全部满足才显示） | 主推商品（高亮按钮） | 副选项商品（次按钮） | 支付成功后行为 |
| :--- | :--- | :--- | :--- | :--- |
| **`components/StockingPatternApp.tsx`** | 免费 `downloadPattern` 或 `downloadOutline` 成功后，且 `config?.paid === true && !hasPack()`（若下载的是 `downloadPattern` 且 `config.sheet` 可用则副选项推 `sheet`；否则推 `svg`） | `pack` (`$4.99`) | `sheet` (`$1.99`，当 `sheets > 1 && config.sheet && !hasSingle("christmas-sheet-stocking")`)；否则 `svg` (`$1.99`，当 `!hasSingle("christmas-pattern-stocking")`) | 买 `pack` → `grantPack` + 直接下载当前整张/SVG 并触发 ZIP 下载（或显示一键下 ZIP 按钮）；买 `sheet` → `grantSingle` + 下载单张大 PDF；买 `svg` → `grantSingle` + 下载 SVG |
| **`components/GingerbreadHouseApp.tsx`** | 免费 `download` 成功后，且 `config?.paid === true && !hasPack()` | `pack` (`$4.99`) | `svg` (`$1.99`，当 `!hasSingle("christmas-pattern-gingerbread-house")`) | 买 `pack` → `grantPack` + 下载 ZIP；买 `svg` → `grantSingle` + 下载 `gingerbread-house-template.svg` |
| **`components/GingerbreadManApp.tsx`** | 免费 `download` 成功后，且 `config?.paid === true && !hasPack()` | `pack` (`$4.99`) | `svg` (`$1.99`，当 `!hasSingle("christmas-pattern-gingerbread-man")`) | 买 `pack` → `grantPack` + 下载 ZIP；买 `svg` → `grantSingle` + 下载 `gingerbread-man/girl-template.svg` |
| **`components/TreeSkirtApp.tsx`** | 免费 `download` 成功后，且 `config?.paid === true && config.pack && !hasPack()` | `pack` (`$4.99`) | 无（**不虚构**不存在的树裙 SVG） | 买 `pack` → `grantPack` + 立即下载 `tilestencil-christmas-svg-pack.zip` + 展示回下链接 |
| **`components/TileStencilApp.tsx`** | 免费 `handleExport` 成功后，且 **`renderMode === "template"`** && `stencilBuild !== null` && `svgPayment?.paid === true` && `unlockedImage !== image`（**原图/灰度模式绝不弹出**） | `svg` (`$1.99`) | 无 | 点击按钮直接 `setPaywallOpen(true)`（打开既有 `SvgPaywall`，并隐藏升级卡避免重复） |
| **`components/LabelMakerApp.tsx`** | 免费 `download("labels")` 成功后，且 `limited === true`（`all.length > LABEL_FREE` 且 `!access.unlimited && access.price !== null`）；`download("test")` 不触发 | `list` (`$2.99`) | 无 | 打开 `FullListOffer` 同款 `PayDialog(product="list")` → `access.markPaid` + 自动下载全量 PDF |
| **`components/RaffleTicketApp.tsx`** | 免费 `download(false)` 成功后，且 `limited === true`（`spec.count > TICKET_FREE` 且 `!access.unlimited && access.price !== null`） | `list` (`$2.99`) | 无 | 打开 `PayDialog(product="list")` → `access.markPaid` + 自动下载全量 PDF |
| **新组件 `NameBadgeApp.tsx` & `FolderLabelApp.tsx`** | 免费导出第一张后，且 `limited === true`（5395 超过 8 个 / 5366 超过 30 个） | `list` (`$2.99`) | 无 | 同上，7 天无限次下载 |

**各页定稿微转化文案（Astra 直接照搬）**：

1. **`StockingPatternApp.tsx`（免费 PDF 下载成功后）**：
   - `kicker`: `"PDF DOWNLOADED"`
   - `title`:
     - 若 `lastKind === "pattern" && sheets > 1`: `` `Skip taping ${sheets} sheets together` ``
     - 否则: `"Cut it clean on Cricut, Silhouette, or at a print shop"`
   - `body`: `"Your free PDF is saved. Want one-sheet copy-shop PDFs (no taping) plus cut-ready SVGs for the stocking, gingerbread house, gingerbread man, and 28 Christmas stencils?"`
   - `primary`（当 `config.pack` 存在）: `{ label: "Get the Christmas Pack (3 patterns + 28 stencils + print-shop PDFs)", price: `$${config.pack.price}` }`
   - `secondary`:
     - 若 `lastKind === "pattern" && sheets > 1 && config.sheet && !sheetUnlocked`: `{ label: `Just this one-sheet ${format.label} print-shop PDF`, price: `$${config.sheet.price}` }`
     - 否则若 `!svgUnlocked`: `{ label: "Just this stocking as cut-ready SVG", price: `$${config.price}` }`
   - `note`: `"One-time payment · Instant download · 14-day refund guarantee"`

2. **`GingerbreadHouseApp.tsx`（免费 PDF 下载成功后）**：
   - `kicker`: `"PDF DOWNLOADED"`
   - `title`: `"Cutting from cardstock, vinyl, or wood?"`
   - `body`: `"Your free PDF is saved. Download this house as a true-size SVG for Cricut, Silhouette, or laser—or grab all 3 Christmas patterns and 28 stencils in one ZIP."`
   - `primary`（当 `config.pack` 存在）: `{ label: "Christmas Pack: 3 patterns + 28 stencils (ZIP)", price: `$${config.pack.price}` }`
   - `secondary`（当 `!svgUnlocked`）: `{ label: "Just this house as cut-ready SVG", price: `$${config.price}` }`
   - `note`: `"One-time payment · Instant download · 14-day refund guarantee"`

3. **`GingerbreadManApp.tsx`（免费 PDF 下载成功后）**：
   - `kicker`: `"PDF DOWNLOADED"`
   - `title`: `oneSheet ? "Cutting multiples on a Cricut or laser?" : `Skip taping ${sheets} sheets — cut clean with SVG``
   - `body`: `"Your free PDF is saved. Get this exact size as a cut-ready SVG, or unlock all 3 Christmas patterns and 28 stencils in one ZIP."`
   - `primary`（当 `config.pack` 存在）: `{ label: "Christmas Pack: 3 patterns + 28 stencils (ZIP)", price: `$${config.pack.price}` }`
   - `secondary`（当 `!svgUnlocked`）: `{ label: "Just this template as cut-ready SVG", price: `$${config.price}` }`
   - `note`: `"One-time payment · Instant download · 14-day refund guarantee"`

4. **`TreeSkirtApp.tsx`（免费 PDF 下载成功后）**：
   - `kicker`: `"PDF DOWNLOADED"`
   - `title`: `"Making matching Christmas stockings or decor too?"`
   - `body`: `"Your free tree skirt PDF is saved. Unlock the Christmas Pack: stocking pattern (SVG + one-sheet print-shop PDFs), gingerbread house & man SVGs, and 28 cut-ready stencils in one ZIP."`
   - `primary`: `{ label: "Get the Christmas Pack (ZIP)", price: `$${config.pack.price}` }`
   - `note`: `"One-time payment · Instant download · 14-day refund guarantee"`

5. **`TileStencilApp.tsx`（仅 `renderMode === "template"` 免费 PDF 成功后，全 4 语种完整对齐 `lib/i18n/es.ts` 与 `lib/i18n/pt.ts`）**：

   | 键（English，用于 `tr()` 查找） | 中文 (`zh-CN`) | 西班牙语 (`lib/i18n/es.ts`) | 葡萄牙语 (`lib/i18n/pt.ts`) |
   | :--- | :--- | :--- | :--- |
   | `"PDF DOWNLOADED"` | `"PDF 已下载"` | `"PDF DESCARGADO"` | `"PDF BAIXADO"` |
   | `"Skip hand-cutting — get the cut-ready SVG"` | `"不想手工刻纸？直接用刻字机 SVG"` | `"Ahorra el corte manual: lleva el SVG listo para cortar"` | `"Pule o corte manual: baixe o SVG pronto para corte"` |
   | `"Your free PDF is saved. Download this exact bridged stencil as a millimetre-accurate SVG for Cricut, Silhouette, or laser cutters."` | `"免费 PDF 已保存。把这张已加好连接桥的模板导出为毫米级精准 SVG，直接导入 Cricut、Silhouette 或激光切割机。"` | `"Tu PDF gratis ya se guardó. Descarga este stencil con puentes en SVG exacto en milímetros para Cricut, Silhouette o cortadora láser."` | `"Seu PDF grátis foi salvo. Baixe este estêncil com pontes em SVG exato em milímetros para Cricut, Silhouette ou cortadora a laser."` |
   | `"Get cut-ready SVG"` | `"获取可切割 SVG"` | `"Obtener SVG listo para cortar"` | `"Obter SVG pronto para corte"` |
   | `"One-time · Re-export this image anytime · 14-day refund"` | `"一次付款 · 本图改参数可反复导出 · 14 天退款保证"` | `"Pago único · Vuelve a exportar esta imagen cuando quieras · Reembolso 14 días"` | `"Pagamento único · Exporte esta imagem novamente quando quiser · Reembolso em 14 dias"` |

   > 注意：按钮右侧价格直接复用已有已翻译键 `" · ${price}"` 或直接渲染 `${svgPayment.price}`（`price: `$${svgPayment.price}``），不引入额外多语言键冲突。

6. **列表型工具（`LabelMakerApp` / `RaffleTicketApp` / `NameBadgeApp` / `FolderLabelApp`，仅当 `limited === true` 且免费部分导出成功后）**：
   - `kicker`: `"FREE SAMPLE DOWNLOADED"`
   - `title`: `` `First ${free} ${noun} saved — unlock all ${total.toLocaleString("en-US")} in one PDF` ``
   - `body`: `"One payment unlocks unlimited exports in this browser for 7 days, so you can fix typos or update your list and reprint anytime."`
   - `primary`: `{ label: `Download all ${total.toLocaleString("en-US")} ${noun}`, price: `$${access.price}` }`
   - `note`: `"One-time payment · 7-day unlimited pass · 14-day refund guarantee"`

---

## 2. 模块 B 精确施工规格（`/avery-5395-template` 与 `/avery-5366-template`）

### 2.1 毫米级精确物理规范（内部 100% 毫米计算，已双重核验对称性）

所有常量定义在 `lib/avery-office.ts`，严格复用 `lib/sheets.ts` 的 `LabelFormat` 接口与 `labelPosition()` / `perSheet()` / `sheetCount()` 纯函数，确保通过对称性测试（`rightMargin === marginLeft` 且 `bottomMargin === marginTop`，误差 `< 0.001 mm`）：

#### 1) Avery 5395 — 自粘胸牌（8-up on US Letter, 2 列 × 4 行）

| 参数 | 英寸精确分数 | 毫米精确值 (`IN = 25.4`) | 验证公式 |
| :--- | :--- | :--- | :--- |
| 纸张 (`pageW × pageH`) | `8.5" × 11"` | `215.900 × 279.400 mm` | US Letter Portrait |
| 网格 (`cols × rows`) | `2 × 4` | `8 badges / sheet` | `perSheet = 8` |
| 单张宽度 (`labelW`) | `3-3/8"` (`3.375"`) | `85.725 mm` | `3.375 * 25.4` |
| 单张高度 (`labelH`) | `2-1/3"` (`7/3" ≈ 2.333333"`) | `59.266667 mm` | `(7 / 3) * 25.4` |
| 左/右边距 (`marginLeft`) | `11/16"` (`0.6875"`) | `17.4625 mm` | `0.6875 + 3.75 + 3.375 + 0.6875 = 8.500"` ✅ |
| 水平步距 (`pitchX`) | `3-3/4"` (`3.75"`) | `95.250 mm` | 列间距 `0.375"` (`3/8" = 9.525 mm`) |
| 上/下边距 (`marginTop`) | `7/12"` (`0.583333"`) | `14.816667 mm` | `7/12 + 3*2.5 + 7/3 + 7/12 = 132/12 = 11.000"` ✅ |
| 垂直步距 (`pitchY`) | `2-1/2"` (`2.5"`) | `63.500 mm` | 行间距 `1/6"` (`0.166667" = 4.233333 mm`) |
| 预览/测试框圆角 (`rx`) | `3/16"` (`0.1875"`) | `4.7625 mm` | 贴合 5395 圆角模切 |
| 兼容型号 (`fits`) | — | — | `Avery 5395, 8395, 25395, 42395, 45395, 48395, 85395, 88395` |
| 免费/付费阈值 | — | — | 免费 `BADGE_FREE = 8`（1 整张），超 8 个复用 `product="list"` (`$2.99`, slug `"avery-5395"`, 7 天无限)，上限 `BADGE_MAX = 2000` |

#### 2) Avery 5366 — 文件夹标签（30-up on US Letter, 2 列 × 15 行）

| 参数 | 英寸精确分数 | 毫米精确值 (`IN = 25.4`) | 验证公式 |
| :--- | :--- | :--- | :--- |
| 纸张 (`pageW × pageH`) | `8.5" × 11"` | `215.900 × 279.400 mm` | US Letter Portrait |
| 网格 (`cols × rows`) | `2 × 15` | `30 labels / sheet` | `perSheet = 30` |
| 单张宽度 (`labelW`) | `3-7/16"` (`3.4375"`) | `87.3125 mm` | `3.4375 * 25.4` |
| 单张高度 (`labelH`) | `2/3"` (`0.666667"`) | `16.933333 mm` | `(2 / 3) * 25.4` |
| 左/右边距 (`marginLeft`) | `17/32"` (`0.53125"`) | `13.49375 mm` | `0.53125 + 4.0 + 3.4375 + 0.53125 = 8.500"` ✅ |
| 水平步距 (`pitchX`) | `4"` (`4.0"`) | `101.600 mm` | 列间距 `9/16"` (`0.5625" = 14.2875 mm`) |
| 上/下边距 (`marginTop`) | `1/2"` (`0.5"`) | `12.700 mm` | `0.5 + 15*(2/3) + 0.5 = 11.000"` ✅ |
| 垂直步距 (`pitchY`) | `2/3"` (`0.666667"`) | `16.933333 mm` | 行间距 `0 mm`（15 行无缝紧贴，标准 1/3-cut 文件夹标签纸） |
| 预览/测试框圆角 (`rx`) | `1/16"` (`0.0625"`) | `1.5875 mm` | 贴合 5366 模切圆角 |
| 兼容型号 (`fits`) | — | — | `Avery 5366, 5066, 8366, 48366` |
| 免费/付费阈值 | — | — | 免费 `FOLDER_LABEL_FREE = 30`（1 整张），超 30 个复用 `product="list"` (`$2.99`, slug `"avery-5366"`, 7 天无限)，上限 `FOLDER_LABEL_MAX = 3000` |

> **关键设计决定**：不要把 `5395` / `5366` 塞进 `lib/sheets.ts` 的 `LABEL_FORMATS` 数组（那组数组专供 `/address-label-template` 下拉框使用）。把 `AVERY_5395_FORMAT` 和 `AVERY_5366_FORMAT` 定义在 `lib/avery-office.ts` 中并复用 `LabelFormat` 类型与 `labelPosition` / `perSheet` / `sheetCount` / `parseCsv` / `fitFontPt` / `unprintable`，零污染既有地址标签页与单测。

---

### 2.2 纯前端轻量 QR 码方案与代码架构

#### A. QR 码生成（100% 浏览器本地，零外部请求，矢量锐利打印）
- **推荐引入零依赖 TypeScript 原生包 `uqr`**（`npm install uqr`，UnJS 出品，基于 Project Nayuki ISO/IEC 18004 标准，无子依赖，gzip 仅 ~4 KB，MIT 协议，无任何网络请求）。
- 使用方式：
  ```ts
  import { encode } from "uqr";
  const matrix = encode(payload, { ecc: "M", border: 0 });
  // matrix.size (如 21/25/29), matrix.data: boolean[][] (true = 深色模块)
  ```
- **矢量绘制优势**：
  - 在 `NameBadgeApp.tsx` 的 SVG 预览中直接渲染 `<rect>`（或合并为一条 `<path d="M...h1v1h-1z"/>`，渲染 8 个胸牌仅 8 个 DOM 节点，极速无卡顿！）；
  - 在 `lib/avery-office-pdf.ts` 的 jsPDF 中直接调用 `pdf.rect(qx + c * mod, qy + r * mod, mod + 0.02, mod + 0.02, "F")`（加 `0.02 mm` 防子像素白缝，600 DPI 激光打印刀锋锐利，文件体积极小）；
  - 预留至少 `2.0 mm` 白色静区（Quiet Zone），实测 iPhone/Android 相机毫秒级扫码。
- **QR 内容上限保护**：单条 QR 载荷超过 `200` 字符时截断并在状态区给出温和提示，保证 QR 码块在 `22 × 22 mm` 物理尺寸内每个模块 ≥ `0.55 mm`（稳定可扫）。

#### B. 文件清单与模块职责

1. **`lib/avery-office.ts`**（纯函数，无 DOM/jsPDF 依赖，100% Vitest 单测）：
   - 导出 `AVERY_5395_FORMAT`、`AVERY_5366_FORMAT`、`BADGE_FREE = 8`、`BADGE_MAX = 2000`、`FOLDER_LABEL_FREE = 30`、`FOLDER_LABEL_MAX = 3000`；
   - **5395 胸牌解析器 `parseBadges(text: string): BadgeEntry[]`**：
     - `interface BadgeEntry { name: string; role: string; org: string; qr: string; }`
     - 智能识别 3 种粘贴形态：
       1. **表格粘贴（TSV，含 `\t`）或 CSV 文件**：首行若匹配表头（`/^(full\s*)?name$|attendee|guest|role|title|position|company|org|organization|qr|code|check-?in|id|url|email/i`）且不含数字则自动跳过；按列映射到 `[name, role, org, qr]`；
       2. **空行分段块（`\n\s*\n`）**：第 1 行 `name`，第 2 行 `role`，第 3 行 `org`，第 4 行（或以 `QR:` / `https?://` 开头的行）映射为 `qr`（去掉 `QR:` 前缀）；
       3. **单行列表（每行 1 人）**：若行内含 `,` 或 `|` 则拆为 `[name, role, org, qr]`（支持 `"Last, First"` 场景时推荐 CSV/TSV）；无分隔符时整行作为 `name`。
     - `badgeQrPayload(entry: BadgeEntry, eventTitle: string): string`：若 `entry.qr` 非空直接返回 `entry.qr`；否则自动回退为 `${entry.name}${entry.org ? ` | ${entry.org}` : ""}${entry.role ? ` | ${entry.role}` : ""}`（确保用户只贴了姓名+公司两列时开启 QR 也能每人生成独立扫码凭证！）。
   - **5366 文件夹标签解析器 `parseFolderLabels(text: string): FolderLabelEntry[]`**：
     - `export type FolderStripeColor = "none" | "blue" | "red" | "green" | "amber" | "purple" | "slate";`
     - `export const FOLDER_STRIPE_HEX: Record<Exclude<FolderStripeColor, "none">, { label: string; hex: string; rgb: [number, number, number] }>`：
       - `blue`: `#1d4ed8` (`[29, 78, 216]`)
       - `red`: `#b91c1c` (`[185, 28, 28]`)
       - `green`: `#15803d` (`[21, 128, 61]`)
       - `amber`: `#b45309` (`[180, 83, 9]`)
       - `purple`: `#6d28d9` (`[109, 40, 217]`)
       - `slate`: `#475569` (`[71, 85, 105]`)
     - `interface FolderLabelEntry { title: string; subtitle: string; color?: FolderStripeColor; }`
     - 智能识别粘贴形态（**文件夹标签默认每行 1 条**，贴合办公实操）：
       1. **TSV 表格或 CSV 文件**：自动去表头（`/^(folder|file|label|tab|title|matter|case|client|name|sub|subtitle|year|category|color)$/i`），映射 `[title, subtitle, color]`（若第 3 列匹配颜色词如 `red/blue/green/amber/yellow/orange/purple/gray/grey/slate/none`，自动识别为该行色条颜色）；
       2. **空行分段**：每段第 1 行为 `title`，第 2 行为 `subtitle`；
       3. **单行列表（默认最常见）**：每非空行 1 条标签；若含 `|` 则拆 `title | subtitle | color`；若含 `,` 则拆 `title, subtitle, color`；否则整行作为 `title`。
     - 复用 `unprintable()` 检查 Windows-1252 不可打印字符，避免 PDF 乱码。

2. **`lib/avery-office-pdf.ts`**（客户端 jsPDF 矢量导出）：
   - `exportBadgesPdf(options: BadgePdfOptions): Promise<number>`：
     - 支持 `badges`、`eventBanner`（可选顶部小字活动名，如 `"2026 Product Summit"`）、`accentColor`（`"none" | "navy" | "forest" | "burgundy" | "slate"`，顶部 7 mm 色条；选 `"none"` 时纯黑白省墨，适合 B&W 激光打印）、`showQr`（boolean）、`font`（`helvetica | times | courier`）、`align`（`left | center`，开启 QR 时文字区自动左对齐）、`skip`、`offsetX`、`offsetY`、`outlines`（测试页）。
     - **物理布局（毫米级，严防溢出）**：
       - 单张胸牌 `85.725 × 59.267 mm`，内边距 `padX = 4.5 mm`，`padY = 4.0 mm`。
       - 若 `accentColor !== "none"` 或 `eventBanner` 非空：顶部绘制 `8.5 mm` 装饰带（有底色时白字，无底色时底部细横线 + 灰字活动名）。
       - 若 `showQr === true`：右侧保留 `24 × 24 mm` QR 盒（含 `1.5 mm` 静区，净码区 `21 × 21 mm`，右对齐 `x + labelW - 4.5 - 24`，垂直居中于主内容区）；左侧文字区宽 `labelW - 4.5 - 24 - 4.5 - 3.5 = 49.2 mm`。
       - 若 `showQr === false`：文字区占满 `labelW - 9 = 76.725 mm`。
       - 姓名加粗（自动缩放 `10–22 pt`）、职位普通（`8–12 pt`）、机构/部门（`7.5–11 pt`，深灰 `[85, 85, 85]`）。
     - 输出文件名：`avery-5395-name-badges-${badges.length}.pdf`（测试页为 `avery-5395-test-page.pdf`）。
   - `exportFolderLabelsPdf(options: FolderLabelPdfOptions): Promise<number>`：
     - 支持 `labels`、`stripeMode`（`"none"` | 固定色 | `"auto"` 按行第 3 列色条）、`font`、`boldTitle`（默认 `true`）、`allCaps`（默认 `false`，档案室高频需求！）、`skip`、`offsetX`、`offsetY`、`outlines`。
     - **物理布局（毫米级，针对 `16.933 mm` 窄高精密调优）**：
       - 若该行有色条：左侧绘制 `5.0 mm` 宽、`labelH - 1.2 mm` 高（上下各留 `0.6 mm` 防切边裁偏）圆角/直角实心色块，紧贴 `x + 0.6 mm`；文字左起点 `x + 8.0 mm`（无色条时 `x + 3.2 mm`）。
       - 单行标题：垂直居中，字号自动适配 `7–12.5 pt`（粗体）；
       - 双行（标题 + 副标题）：行 1 粗体 `7–10.5 pt`，行 2 常规灰字 `6–8 pt`，严格保证两行总高 `<= 12.5 mm` 留足上下呼吸边。
     - 输出文件名：`avery-5366-file-folder-labels-${labels.length}.pdf`（测试页为 `avery-5366-test-page.pdf`）。

3. **工具交互组件**：
   - `components/NameBadgeApp.tsx`：完全沿用 `LabelMakerApp.tsx` 的双栏 `.stocking-bench` 布局（左侧 Sheet 1 实时 SVG 预览含真实矢量 QR 码，右侧名单粘贴框 + CSV 导入 + 活动名/色条/QR 开关/字体 + 折叠式「部分已用标签纸 & 毫米微调」+ 统计栏 + 主下载按钮 + 测试页按钮 + `PostExportOffer` + `FullListOffer`）。
   - `components/FolderLabelApp.tsx`：完全沿用 `.stocking-bench` 布局（左侧 Sheet 1 实时 2×15 文件夹标签 SVG 预览含彩色左色条，右侧清单粘贴框 + CSV 导入 + 左侧色条颜色选择器 + 字体/全大写开关 + 折叠式「部分已用标签纸 & 毫米微调」+ 统计栏 + 主下载按钮 + 测试页按钮 + `PostExportOffer` + `FullListOffer`）。
   - 两个组件都调用 `trackFunnelEvent("free_pdf_export")`（仅免费导出调用，测试页与付费全量导出遵循与 `LabelMakerApp` 一致逻辑：注意 `LabelMakerApp` 中 `if (mode !== "all") trackFunnelEvent("free_pdf_export")` 也会在 test 页触发，建议新页面仅在 `mode === "labels"` / `mode === "badges"` 真正免费导出时触发 `free_pdf_export`，避免测试页把漏斗分母虚高！）。

---

### 2.3 定稿全英文落地页文案（去 AI 味、零废话、Astra 直接照搬）

#### 页面 1：`app/(en)/avery-5395-template/page.tsx`

- **SEO `title`**: `Avery 5395 Name Badge Template – Paste a Guest List, Print PDF`
- **SEO `description`**: `Free Avery 5395 name badge template (2-1/3 × 3-3/8 in, 8 per sheet). Paste names from Excel or CSV, add optional check-in QR codes, and print an aligned PDF with no mail merge.`
- **`keywords`**: `["avery 5395 template", "avery 5395 name badge template", "printable name badges", "avery 8395 template", "name tag template 8 per sheet", "name badges from excel", "conference name badge qr code"]`
- **`alternates`**: `{ canonical: "/avery-5395-template", languages: languageAlternates("avery5395") }`
- **App Intro（`NameBadgeApp.tsx` 顶部）**：
  - `eyebrow`: `FREE NAME BADGE TEMPLATE`
  - `h1`: `Avery 5395 name badge template`
  - `intro-copy`: `Paste an attendee list from Excel, Google Sheets, or a CSV file and download a PDF lined up for Avery 5395 adhesive name badges (2-1/3 × 3-3/8 in, 8 per US Letter sheet). Add optional check-in QR codes and an event header. No mail merge, no sign-up.`
  - `privacy-note`: **Title**: `Your guest list stays on your computer` / **Subtitle**: `Badges and QR codes are built in your browser. Nothing you paste is uploaded.`
- **Default Sample Attendees（4 人，点击输入框自动清空）**：
  ```text
  Elena Morales	Product Lead	Northwind Labs	https://example.com/checkin/101
  David Okafor	Operations Director	Harbor Health	https://example.com/checkin/102
  Hannah Lindqvist	Speaker	Nordic Design Co.	https://example.com/checkin/103
  Marcus Chen	Account Manager	Cedar & Pine	https://example.com/checkin/104
  ```
- **QuickAnswer (`<QuickAnswer heading="Free Avery 5395 name badge template">`)**：
  > Paste a list of names—or copy Name, Role, and Organization columns straight from Excel or Google Sheets—and download a print-ready PDF aligned to Avery 5395 sheets (2-1/3 × 3-3/8 in, 8 badges per US Letter page). It also fits Avery 8395, 25395, 42395, 45395, 48395, 85395, and 88395 sheets, and can add a unique scannable QR code to every badge.
  >
  > The first sheet (8 badges) is free with no sign-up and no watermark. Running a larger event? Unlock unlimited badges in one PDF for a one-time $2.99 (valid for 7 days in this browser so you can print last-minute walk-ins).
- **对照表（`<table className="pg-table pg-table-stack">`）**：
  - `h2`: `TileStencil vs. Word Mail Merge and Avery Design & Print`
  - `caption`: `Paste-and-print Avery 5395 PDF vs. Word Mail Merge and Avery Design & Print`
  - Columns: `What matters` | `TileStencil 5395 PDF` | `Microsoft Word Mail Merge` | `Avery Design & Print`
  - Row 1 (`Guest list import`): `Copy-paste directly from Excel/Sheets or open a CSV; no field mapping` | `Multi-step merge wizard; breaks easily when a row has no company line` | `Requires uploading your attendee CSV to an online account`
  - Row 2 (`Check-in QR codes`): `Built-in unique vector QR code per badge, generated locally in-browser` | `Needs a third-party barcode plugin or DISPLAYBARCODE field codes` | `Available inside the web editor after signing in`
  - Row 3 (`Privacy`): `100% local in your browser; attendee names and emails never leave your device` | `Local on desktop, requires licensed Office install` | `Uploads guest list to cloud servers`
  - Row 4 (`Alignment & test print`): `One-click plain-paper test sheet + 0.5 mm X/Y nudge + skip used badges` | `Fixed table margins; awkward to shift by 1 mm for printer feed drift` | `Online PDF export; shifting margins requires editing the template`
  - Row 5 (`Cost`): `First 8 badges free (no account); full event run $2.99 once for 7 days` | `Microsoft 365 subscription` | `Free with mandatory account login`
- **HowTo Steps (`howToSteps` + `HowToJsonLd`)**：
  1. **Paste your attendee list**: Copy rows from Excel or Google Sheets (Name, Role, Organization, and an optional 4th column for a check-in URL or ID) and paste them in, or open a CSV file.
  2. **Style the badges**: Add an optional event banner or top colour bar, pick a font, and turn on check-in QR codes if you want every badge to carry a unique scannable code.
  3. **Run a plain-paper test print**: Download the test page with badge outlines, print it at 100% (Actual Size), and hold it behind an Avery 5395 sheet against a window. Use Move right / Move down if your printer feeds slightly off.
  4. **Print on Avery 5395 sheets**: Load the flexible adhesive badge sheets according to your printer's feed tray, print at 100%, and peel.
- **真实办公场景说明（`h2`: `Built for real event desks and offices`）**：
  - **Conferences & workshops**: Paste an Eventbrite, Luma, or Google Forms CSV two hours before doors open. Include the 4th column with attendee check-in URLs or ticket IDs to print crisp vector QR codes that scan cleanly on phones.
  - **School open houses & PTA nights**: Skip the sign-up wall and print clean, readable name tags for teachers, parents, and volunteers—even from a locked-down school Chromebook.
  - **Last-minute walk-ins**: Have 3 badges left on a sheet from yesterday's session? Set *Badges already used on sheet 1* to `5` and print just the new arrivals without wasting a fresh sheet.
- **Exact Sheet Specs（`h2`: `Avery 5395 exact sheet dimensions`）**：
  - Bullet list citing verified dimensions: US Letter (`8.5 × 11 in`), 8 badges per sheet (`2 columns × 4 rows`), badge size `3-3/8 × 2-1/3 in` (`85.7 × 59.3 mm`), left/right margins `11/16 in` (`17.5 mm`), top/bottom margins `7/12 in` (`14.8 mm`), horizontal pitch `3-3/4 in` (`95.25 mm`, `3/8 in` column gap), vertical pitch `2-1/2 in` (`63.5 mm`, `1/6 in` row gap). Fits Avery 5395, 8395, 25395, 42395, 45395, 48395, 85395, and 88395.
- **FAQ（`faqItems` + `FaqJsonLd`）**：
  1. **What size is an Avery 5395 name badge?**
     Avery 5395 adhesive badges measure 2-1/3 inches tall by 3-3/8 inches wide (59.3 × 85.7 mm), arranged 8 per US Letter sheet in 2 columns of 4. Side margins are 11/16 in, top and bottom margins are 7/12 in, with 3/8 in between columns and 1/6 in between rows.
  2. **Can I print Avery 5395 name badges directly from Excel without mail merge?**
     Yes. Select your Name, Role, and Organization columns in Excel or Google Sheets, copy them, and paste straight into the Attendee list box (or open a CSV file). Each row becomes one badge with the name scaled up and long titles automatically shrunk to fit.
  3. **How do the per-badge check-in QR codes work?**
     Turn on *Include check-in QR code*. If your list has a 4th column (such as an Eventbrite check-in URL, attendee ID, or email), each badge encodes that exact value. If you only pasted names and organizations, each badge automatically encodes the person's name and organization. Every QR code is generated locally in your browser as crisp PDF vectors—nothing is sent to an external QR API.
  4. **Can I use a partially used Avery 5395 sheet?**
     Yes. Open *Partly used sheet, or print slightly off?* and enter how many badges have already been peeled off (1 to 7, counting left to right from the top). Printing starts on the next open badge.
  5. **Is Avery 5395 the same layout as Avery 8395 and 45395?**
     Yes. Avery 5395, 8395, 25395, 42395, 45395, 48395, 85395, and 88395 share the same 8-up 2-1/3 × 3-3/8 in die-cut grid on US Letter paper.
  6. **How much does it cost, and is my guest list uploaded?**
     Printing up to 8 badges (1 full sheet) is free with no sign-up and no watermark. For larger events (such as 80 or 300 attendees), a one-time $2.99 payment unlocks unlimited exports in this browser for 7 days. Your attendee list stays strictly inside your browser and is never uploaded.
- **商标免责声明 + 外围互链**：
  - 底部互链：`/avery-5366-template`（file folder labels）、`/address-label-template`（Avery 5160 address labels）、`/raffle-ticket-template`（numbered raffle tickets）。
  - 商标声明：与 `/address-label-template` 同款免责文案（Avery is a trademark of Avery Products Corporation; TileStencil is not affiliated with Avery）。

---

#### 页面 2：`app/(en)/avery-5366-template/page.tsx`

- **SEO `title`**: `Avery 5366 File Folder Label Template – Paste a List, Print PDF`
- **SEO `description`**: `Free Avery 5366 file folder label template (2/3 × 3-7/16 in, 30 per sheet). Paste client names or matter numbers from Excel, add color-coded stripes, and print an aligned PDF.`
- **`keywords`**: `["avery 5366 template", "avery 5366 file folder labels template", "file folder label template", "avery 8366 template", "avery 5066 template", "color coded file folder labels", "print file folder labels from excel"]`
- **`alternates`**: `{ canonical: "/avery-5366-template", languages: languageAlternates("avery5366") }`
- **App Intro（`FolderLabelApp.tsx` 顶部）**：
  - `eyebrow`: `FREE FILE FOLDER LABEL TEMPLATE`
  - `h1`: `Avery 5366 file folder label template`
  - `intro-copy`: `Paste a list of folder titles, client names, or matter numbers from Excel or Google Sheets and print a PDF lined up for Avery 5366 file folder labels (2/3 × 3-7/16 in, 30 per US Letter sheet). Add optional color-coded left stripes for instant filing. No mail merge, no sign-up.`
  - `privacy-note`: **Title**: `Client and case names stay private` / **Subtitle**: `Built 100% locally in your browser. Ideal for legal, medical, HR, and tax files.`
- **Default Sample Folder Labels（6 条，展示 1 行/2 行/分类色条，点击自动清空）**：
  ```text
  2026-0142 · HARBOR LOGISTICS	Master Service Agreement	blue
  2026-0143 · OAKRIDGE CLINIC	Insurance & Compliance	green
  2026-0144 · WHITCOMBE ESTATE	Probate Filings · 2026	red
  Q4 PAYROLL & 941 FILINGS	FY 2026 · Accounting	amber
  VENDOR CONTRACTS (A–M)	Operations	slate
  EMPLOYEE HANDBOOK & HR	Confidential	purple
  ```
- **QuickAnswer (`<QuickAnswer heading="Free Avery 5366 file folder label template">`)**：
  > Paste one folder title per line—or copy Title, Subtitle, and optional Color columns from Excel or Google Sheets—and download a PDF aligned to Avery 5366 1/3-cut file folder labels (2/3 × 3-7/16 in, 30 labels per US Letter sheet, 2 columns × 15 flush rows). Compatible with Avery 5366, 5066, 8366, and 48366 sheets.
  >
  > Print one full sheet (30 labels) free with no sign-up and nothing uploaded—safe for confidential legal, HR, tax, and medical records. Need to label a whole filing cabinet (for example 180 client folders across 6 sheets)? Unlock unlimited batches for $2.99 once (7-day pass).
- **对照表（`<table className="pg-table pg-table-stack">`）**：
  - `h2`: `TileStencil vs. Word Templates and Avery Design & Print`
  - `caption`: `Local paste-and-print Avery 5366 PDF vs. Word templates and Avery Design & Print`
  - Columns: `What matters` | `TileStencil 5366 PDF` | `Microsoft Word Table Template` | `Avery Design & Print`
  - Row 1 (`Bulk typing speed`): `Paste 100+ folder names from Excel/CSV in one click; auto-fits 2/3 in height` | `Tab through 30 tiny cells one by one or configure Mail Merge` | `Requires account login and CSV upload wizard`
  - Row 2 (`Color-coded filing`): `Optional left color stripe (single color or per-row via 3rd column)` | `Manual cell shading or drawing shapes on each row` | `Manual color styling per label in web canvas`
  - Row 3 (`Confidential files`): `Zero uploads — client, patient, and HR names never leave your browser` | `Local on desktop` | `File names uploaded to cloud servers`
  - Row 4 (`Printer drift fix`): `Plain-paper outline test sheet + 0.5 mm X/Y nudge + skip peeled labels` | `Editing table cell margins often shifts rows 10–15 out of sync` | `Re-exporting after alignment tweaks requires re-opening web project`
  - Row 5 (`Cost`): `First 30 labels (1 full sheet) free; unlimited batches $2.99 once for 7 days` | `Microsoft 365 subscription` | `Free with mandatory account login`
- **HowTo Steps (`howToSteps` + `HowToJsonLd`)**：
  1. **Paste your folder list**: Type one label per line, or copy rows from Excel or Google Sheets (Title, optional Subtitle, and optional Color name such as `blue`, `red`, `green`, `amber`, `purple`, or `slate`).
  2. **Pick color coding & style**: Choose a uniform left stripe colour, use per-row colours from your 3rd column, or leave stripes off for monochrome laser printing. Toggle ALL CAPS if your filing system uses uppercase tabs.
  3. **Verify alignment on plain paper**: Download the outline test page, print at 100% (Actual Size), and hold it over an Avery 5366 sheet against a light. Because 15 rows stack with zero vertical gap, even a 1% printer scaling error shows up by row 15.
  4. **Print on Avery 5366 sheets**: Load the 1/3-cut folder label sheets, print at 100%, and apply straight to your manila or hanging folder tabs.
- **真实办公场景说明（`h2`: `Built for high-volume filing cabinets`）**：
  - **Law firms & paralegals**: Paste matter numbers and client names from your practice management export without uploading privileged client lists to a cloud label website. Assign red stripes to litigation, blue to corporate, and green to estate files.
  - **Accounting & tax season**: Label 150+ client tax folders in two minutes using a simple `Client Name | Tax Year` spreadsheet paste with ALL CAPS enabled for quick drawer scanning.
  - **Medical clinics, schools & HR**: Print uniform, smudge-free laser labels on Avery 5366/8366 sheets, and use *Labels already used on sheet 1* whenever you only need 4 new folders mid-week.
- **Exact Sheet Specs（`h2`: `Avery 5366 exact sheet dimensions`）**：
  - Bullet list citing verified dimensions: US Letter (`8.5 × 11 in`), 30 labels per sheet (`2 columns × 15 rows`), label size `3-7/16 × 2/3 in` (`87.3 × 16.9 mm`), left/right margins `17/32 in` (`13.5 mm`), top/bottom margins `1/2 in` (`12.7 mm`), horizontal pitch `4 in` (`101.6 mm`, `9/16 in` center gutter), vertical pitch `2/3 in` (`16.93 mm`, `0 in` vertical gap—rows stack flush). Compatible with Avery 5366, 5066, 8366, and 48366.
- **FAQ（`faqItems` + `FaqJsonLd`）**：
  1. **What are the exact dimensions of Avery 5366 file folder labels?**
     Each Avery 5366 label is 2/3 inch tall by 3-7/16 inches wide (16.93 × 87.31 mm), sized for standard 1/3-cut file folder tabs. There are 30 labels per US Letter sheet in 2 columns of 15 flush rows, with 1/2 in top and bottom margins, 17/32 in side margins, and a 9/16 in center gap.
  2. **Why do my file folder labels drift lower on rows 10 through 15?**
     Because Avery 5366 packs 15 rows with zero gap between them, setting your printer to "Fit to page" or "Shrink to printable area" shrinks the vertical pitch by 3–5%, causing text to cross the die-cut line halfway down the page. Always select **100% / Actual Size** in your print dialog, and verify with the plain-paper test page first.
  3. **How do I add different color stripes to different folders on the same sheet?**
     Set *Left color stripe* to **By 3rd column** and add a color name (`blue`, `red`, `green`, `amber`, `purple`, or `slate`) in the third column of your spreadsheet or CSV (or after a second `|` or comma). Each label prints its own category bar automatically.
  4. **Can I print just a few labels on a partly used Avery 5366 sheet?**
     Yes. Expand *Partly used sheet, or print slightly off?* and enter how many labels are already gone (1–29, counting left to right from row 1). Note that most laser printer makers recommend feeding a label sheet through the fuser only once or twice to avoid adhesive buildup.
  5. **Does this work with Avery 8366, 5066, and store-brand 1/3-cut folder labels?**
     Yes. Avery 5366 (laser), 8366 (inkjet), 5066, 48366, and store-brand packs labeled "compatible with Avery 5366" use the exact same 30-up layout.
  6. **Is it safe for confidential client or employee folder names?**
     Yes. Your list is parsed and converted into a PDF completely inside your browser tab. No folder names, client data, or CSV files are ever uploaded to a server. One full sheet (30 labels) is free; larger batches are $2.99 once for 7 days.
- **商标免责声明 + 外围互链**：
  - 底部互链：`/avery-5395-template`（name badge labels）、`/address-label-template`（Avery 5160 address labels）、`/raffle-ticket-template`（numbered raffle tickets）。

---

### 2.4 路由、Sitemap、`llms.txt` 与外围内链挂载清单（零触碰热页）

| 文件 | 精确改动 | 保护检查 |
| :--- | :--- | :--- |
| `lib/locale.ts` | `SiteRoute` 新增 `"avery5395" \| "avery5366"`；`routeSuffix` 新增 `avery5395: "/avery-5395-template"`、`avery5366: "/avery-5366-template"`；两者加入 `EN_ONLY` | 不影响 `zh`/`es`/`pt` |
| `app/(en)/avery-5395-template/page.tsx` | 新建 | 新页 |
| `app/(en)/avery-5366-template/page.tsx` | 新建 | 新页 |
| `app/sitemap.ts` + `tests/seo.test.ts` | 注册 `avery5395`、`avery5366`（`priority: 0.9, changeFrequency: "monthly"`）并同步单测期望数组 | 正常收录 |
| `public/llms.txt` + `public/llms-full.txt` | 在 `Common questions (short answers)` 与 `Documentation & Use Cases` 中各追加 5395 与 5366 精准条目（含物理尺寸、QR/色条特性、免费 1 张/$2.99 完整批导出、零上传） | GEO 同步 |
| `components/TileStencilApp.tsx` + `lib/i18n/es.ts` + `lib/i18n/pt.ts` | `PERIPHERAL_HUB_ROUTES` 新增 `"avery5395"`、`"avery5366"`；`HUB_CARDS` 新增对应 2 张卡片，并将卡片中英文串同步写入 `es.ts` / `pt.ts`（确保 `tests/i18n.test.ts` 通过） | `visibleHubCards` 自动屏蔽所有 `CITED_ROUTES` 与非英语页 ✅ |
| `components/LabelMakerApp.tsx` & `app/(en)/address-label-template/page.tsx` | 在页尾互链区补充指向 `/avery-5395-template`（Name Badges）与 `/avery-5366-template`（File Folder Labels）的自然内链 | `/address-label-template` 非 `CITED_ROUTES`、非圣诞热页 ✅ |
| `app/(en)/print-posters-without-acrobat/page.tsx` & `app/(en)/print-banner-letters/page.tsx` | 可选在外围工具推荐段补充 1 句指向 5395/5366 的自然内链 | 均为外围非 `CITED_ROUTES` 页面 ✅ |
| `components/SiteFooter.tsx` / `SiteHeader.tsx` / `GalleryPages.tsx` / 7 个 `CITED_ROUTES` / 5 个圣诞热页 | **严禁修改！** | 100% 守护已引用页与圣诞热页 SSR HTML ✅ |

**新增 `HUB_CARDS`（`TileStencilApp.tsx`）多语言条目（直接填入 `es.ts` & `pt.ts`）**：

| English | 中文 (`zh-CN`) | 西班牙语 (`es.ts`) | 葡萄牙语 (`pt.ts`) |
| :--- | :--- | :--- | :--- |
| `"Avery 5395 Name Badge Template"` | `"Avery 5395 胸牌标签模板"` | `"Plantilla de gafetes Avery 5395"` | `"Modelo de crachá Avery 5395"` |
| `"Paste an attendee list to print 8-up adhesive name badges with optional check-in QR codes."` | `"粘贴参会名单，生成 8 张/页自粘胸牌 PDF，支持每人独立签到二维码。"` | `"Pega una lista de asistentes para imprimir 8 gafetes adhesivos por hoja con códigos QR opcionales."` | `"Cole uma lista de participantes para imprimir 8 crachás adesivos por folha com QR code opcional."` |
| `"Make name badges →"` | `"制作胸牌标签 →"` | `"Hacer gafetes →"` | `"Fazer crachás →"` |
| `"Avery 5366 File Folder Labels"` | `"Avery 5366 文件夹标签模板"` | `"Etiquetas para carpetas Avery 5366"` | `"Etiquetas de pasta Avery 5366"` |
| `"Print 30-up 1/3-cut file folder tab labels from Excel or CSV with optional color-coded stripes."` | `"从表格批量打印 30 张/页文件夹标签，支持左侧分类色条与测试页对齐。"` | `"Imprime 30 etiquetas por hoja para carpetas desde Excel o CSV con franjas de color opcionales."` | `"Imprima 30 etiquetas por folha para pastas a partir de Excel ou CSV com faixas coloridas opcionais."` |
| `"Make folder labels →"` | `"制作文件夹标签 →"` | `"Hacer etiquetas de carpeta →"` | `"Fazer etiquetas de pasta →"` |

---

## 3. Astra 施工分批提交与验收清单

### 3.1 建议拆分为 2 个干净的本地 Commit（**禁止 `git push`**）

#### Commit 1 — 模块 A：漏斗急救 + 匿名设备拆分
- **涉及文件**：
  - `lib/funnel.ts`、`functions/api/funnel.ts`、`scripts/funnel-report.mjs`、`components/PrivacyPage.tsx`
  - `components/PostExportOffer.tsx`（新）、`components/ChristmasPack.tsx`、`components/StockingPatternApp.tsx`、`components/GingerbreadHouseApp.tsx`、`components/GingerbreadManApp.tsx`、`components/TreeSkirtApp.tsx`、`components/TileStencilApp.tsx`、`components/LabelMakerApp.tsx`、`components/RaffleTicketApp.tsx`
  - `lib/i18n/es.ts`、`lib/i18n/pt.ts`、`app/globals.css`
  - `tests/funnel.test.ts`（扩展设备维度、旧键兼容、`post_export_offer_shown` 断言）+ 新增 `tests/post-export-offer.test.ts`（断言初始不渲染、纯海报模式不弹出、已解锁不弹出、12 个保护页 SSR 零变动回归检查）
- **Commit Message 建议**：`Funnel & conversion: add post-export upgrade cards and anonymous mobile/desktop funnel split`

#### Commit 2 — 模块 B：上线 `/avery-5395-template` 与 `/avery-5366-template`
- **涉及文件**：
  - `package.json` & `package-lock.json`（新增零依赖 `uqr`）
  - `lib/avery-office.ts`（新）、`lib/avery-office-pdf.ts`（新）
  - `components/NameBadgeApp.tsx`（新）、`components/FolderLabelApp.tsx`（新）
  - `app/(en)/avery-5395-template/page.tsx`（新）、`app/(en)/avery-5366-template/page.tsx`（新）
  - `lib/locale.ts`、`app/sitemap.ts`、`public/llms.txt`、`public/llms-full.txt`
  - `components/TileStencilApp.tsx`（仅 `PERIPHERAL_HUB_ROUTES` + `HUB_CARDS`）、`lib/i18n/es.ts`、`lib/i18n/pt.ts`、`components/LabelMakerApp.tsx`、`app/(en)/address-label-template/page.tsx`、`app/globals.css`
  - `tests/avery-office.test.ts`（新）、`tests/seo.test.ts`、`tests/peripheral-links.test.ts`
- **Commit Message 建议**：`Office templates: launch Avery 5395 name badges (with local QR) and Avery 5366 file folder labels`

### 3.2 必跑单测与回归断言清单

1. **执行全量 Vitest (`npm test`)**，必须 100% 通过且包含以下新增断言：
   - **漏斗与设备拆分 (`tests/funnel.test.ts`)**：
     - 6 个白名单事件（含 `post_export_offer_shown`）均被接受；
     - `device` 只接受 `"mobile" | "desktop"`，非法值（如 UA 字符串、`tablet`）返回 `400`；
     - `parseFunnelKey` 同时正确解析旧 3 段键（`device: "legacy"`）与新 4 段键（`device: "mobile" | "desktop"`）；
     - `detectFunnelDevice()` 在无 `matchMedia` / 窄屏 / 宽屏 / `pointer: coarse` 下行为确定。
   - **Avery 5395 / 5366 毫米精度与解析 (`tests/avery-office.test.ts`)**：
     - 5395 与 5366 的最后一列右边缘满足 `pageW - right === marginLeft`（误差 `< 0.01 mm`），最后一行底边缘满足 `pageH - bottom === marginTop`（误差 `< 0.01 mm`）；
     - 5395：`perSheet === 8`，`BADGE_FREE === 8`，第 9 个自动排到第 2 页槽位 0，支持 `skip`（1–7）；
     - 5366：`perSheet === 30`，`FOLDER_LABEL_FREE === 30`，第 31 个排到第 2 页槽位 0，行间距精确 `0 mm`；
     - `parseBadges` 覆盖 TSV/CSV（含自动去表头）、空行分段、单行逗号、第 4 列 QR 提取与无第 4 列时自动回退载荷；
     - `parseFolderLabels` 覆盖单行列表、TSV/CSV、`|` 分隔与第 3 列色条自动映射；
     - `uqr` 矩阵生成确定性校验（非空、正方形、`size >= 21`、左上/右上/左下 7×7 定位符校验）。
   - **全站守门测试**：
     - `tests/i18n.test.ts`（确保 ES/PT 100% 翻译覆盖 + `{placeholder}` 一致）；
     - `tests/markup.test.ts`（确保所有新增 CSS 类都在 `app/globals.css` 有定义，且无非法字面量 href）；
     - `tests/seo.test.ts`、`tests/geo.test.ts`、`tests/peripheral-links.test.ts`；
     - **新增 SSR 零污染回归检查**：验证 `git diff` / 源码未改动 `SiteFooter.tsx`、`SiteHeader.tsx`、`GalleryPages.tsx` 以及 7 个 `CITED_ROUTES` 和 5 个圣诞热页的 `page.tsx`。
2. **执行生产构建 (`npm run build`)**：
   - 验证静态输出（含 `scripts/flatten-next-segments.mjs`）零 TypeScript/Next.js 错误；
   - 核实生成的静态 HTML 中 `/avery-5395-template` 与 `/avery-5366-template` 存在且包含完整 H1、QuickAnswer、对照表、FAQ 与 JSON-LD；
   - 核实 `CITED_ROUTES` 与 5 个圣诞热页生成的静态 HTML 中 **不包含** `.post-offer` 与 `avery-5395` / `avery-5366` 链接。

### 3.3 320px 移动端与浏览器实测检查项

启动本地预览（或 Pages 预览）在 **320px 宽窄屏**与桌面端实测：
1. **320px 无横向滚动条**：`/christmas-stocking-pattern`、`/photo-to-stencil`、`/avery-5395-template`、`/avery-5366-template` 均满足 `document.documentElement.scrollWidth <= 320`；
2. **导出后升级卡体验**：
   - 在圣诞袜页点 `Download pattern PDF` → PDF 正常下载，原地立刻出现 Post-Export Card，主按钮 `$4.99` 与副按钮 `$1.99` 价格不换行折断，点 `×` 可关闭，不影响再次点下载；
   - 在 `/` 默认原图模式导出 PDF → **不出现** SVG 升级卡；切到「黑白模板」再导出 → 原地出现 `$1.99` SVG 升级卡；
   - 在 `/avery-5395-template` 粘贴 10 人名单 → 预览显示 8 个含真实矢量 QR 码的胸牌 → 点免费下载前 8 个 → 免费 PDF 正常下载（用手机摄像头实扫验证 QR 码可读）+ 原地出现 `$2.99` 完整 10 个胸牌升级卡；
   - 在 `/avery-5366-template` 粘贴 35 条含颜色列的文件夹清单 → 预览显示 2×15 带彩色左色条标签 → 点免费下载前 30 个 → 免费 PDF 正常下载 + 原地出现 `$2.99` 完整 35 个标签升级卡。
3. **Network 隐私抓包核验**：打开 DevTools Network，导出 PDF 时只看到发往 `/api/funnel` 的微型 JSON（仅 `{ event, route, device }`），绝无任何图片/名单/CSV 内容外发，绝无外部 QR API 请求。

### 3.4 上线部署与收录推送步骤（上线后由 Astra 执行）

1. **确认工作区干净边界**：`git status` 仅见未跟踪的 `inject_letter_data.py` 与 `update_worker_with_letter.mjs`（绝不 `git add`），两个本地 commit 已就绪（**不 `git push`**）。
2. **Cloudflare Pages 部署**：按项目既有方式运行 `npx wrangler pages deploy out --project-name tilestencil`（或既有部署命令），部署后抽检生产环境：
   - `GET https://tilestencil.com/api/svg/config` 确认 `paid: true` 且 `pack` / `sheet` / `list` / `waffo` 均正常返回；
   - 线上实访 `/avery-5395-template`、`/avery-5366-template`、`/christmas-stocking-pattern`、`/privacy` 返回 `200 OK`；
   - 实测一次免费导出后运行 `node scripts/funnel-report.mjs --days 1` 验证 `byDevice`（`desktop`/`mobile`）与 `post_export_offer_shown` 正常写入 KV 并展示。
3. **IndexNow 推送（仅推新页 + 变更外围页，不重复提交 GSC 旧页）**：
   - 仅向 IndexNow 推送本次新增的 2 个新 URL：
     - `https://tilestencil.com/avery-5395-template`
     - `https://tilestencil.com/avery-5366-template`
   - （以及更新后的 `/sitemap.xml` / `/address-label-template`，**严禁**重复向 GSC 手动提交已索引旧页）。
