import Link from "next/link";
import { localizedPath, otherLocale, type Locale } from "@/lib/locale";
import { SiteFooter } from "@/components/SiteFooter";
import { CONTACT_EMAIL } from "@/components/PolicyPages";

type PrivacyPageProps = {
  locale: Locale;
};

function text(locale: Locale, chinese: string, english: string): string {
  return locale === "en" ? english : chinese;
}

export function PrivacyPage({ locale }: PrivacyPageProps) {
  const alternateLocale = otherLocale(locale);

  return (
    <div className="legal-shell" lang={locale}>
      <main className="legal-page">
      <p className="legal-nav">
        <Link className="back-link" href={localizedPath(locale, "home")}>
          {text(locale, "← 返回 TileStencil", "← Back to TileStencil")}
        </Link>
        <span aria-hidden="true"> · </span>
        <Link className="language-switch" href={localizedPath(alternateLocale, "privacy")}>
          {alternateLocale === "en" ? "English" : "中文"}
        </Link>
      </p>
      <article>
        <p className="legal-kicker">PRIVACY</p>
        <h1>{text(locale, "你的图片留在这台设备上。", "Your images stay on this device.")}</h1>
        <p className="legal-lead">
          {text(
            locale,
            "TileStencil 在浏览器内读取、裁切、处理和导出 JPG/PNG。应用不提供图片上传接口、账户、云盘或服务器端图像处理；Cloudflare Web Analytics 仅用于汇总网站访问情况，不参与图片处理。",
            "TileStencil reads, crops, processes, and exports JPG or PNG files in your browser. This version has no image-upload endpoint, account, cloud drive, or server-side image processing. Cloudflare Web Analytics is used only for aggregate website traffic measurement and does not process your images.",
          )}
        </p>

        <section>
          <h2>{text(locale, "我们不收集什么", "What we do not collect")}</h2>
          <p>
            {text(
              locale,
              "不上传你的图片、文件名、尺寸设置或生成的 PDF；不要求登录；不使用广告脚本。我们使用 Cloudflare Web Analytics 记录汇总的访问量和页面浏览量，Cloudflare 不跟踪单个访问者。此外，在来自 AI 搜索的首次到访、免费 PDF 导出、展示可选的导出后升级卡片、手动关闭升级卡片、打开付费窗口、未付款手动关闭付费窗口、点击付款方式和解锁完成这几个节点，浏览器会向本站 /api/funnel 发送一次匿名汇总计数，只按 UTC 日期、页面路径、粗略设备类型（mobile 或 desktop，仅根据窗口宽度或触控指针判断）、粗略来源类别（chatgpt、ai、search、social、direct 或 other）和固定事件名累加总数。升级卡片展示和付费事件还按商品类别（pack、sheet、svg、list 或 placecard）汇总，不记录浏览器 User-Agent、IP、Cookie、用户标识、图片、文件名或任何输入内容。购买付费下载时，可选择银行卡、Apple Pay、Google Pay 或微信支付。点击付款按钮后，会在新标签页打开 Waffo 的收银台（pancake.waffo.ai），付款由 Waffo 作为这笔订单的销售方（merchant of record）处理。我们只收到订单号、金额、付款状态，以及付款服务商在商户后台显示的付款人姓名和邮箱，看不到你的银行卡信息。为了知道顾客是从哪里找到我们的，浏览器会在你第一次访问时在本机记下来源网站（例如 google.com）、落地页和日期；这条记录只在你购买时随订单一起交给Waffo，平时不会发送到任何地方，清除浏览器数据即可删除。SVG 仍然在你的浏览器里生成，图片不会上传。少数英文工具页在免费导出后的可选卡片里可能附一条通过 Awin 联盟网络的普通推广链接（例如 Blick Art Materials 或 BannerBuzz），并标注“联盟链接”。它只是普通链接，本站不加载任何联盟或广告脚本；不点击就不会向 Awin 发送任何信息。点击后，Awin 和商家会看到这次点击和一个页面标签（如 ts_letter-stencils_blick），我们可能获得少量佣金，你不需多付钱。",
              "We do not upload your image, filename, size settings, or generated PDF. We do not require sign-in and do not use advertising scripts. We use Cloudflare Web Analytics for aggregate visit and page-view counts; Cloudflare does not track individual visitors. We also keep anonymous daily aggregate counts at /api/funnel for nine fixed product actions (arriving from an AI search link, free PDF export, showing an optional post-export upgrade card, closing that card with its × button, opening checkout, closing checkout without paying, clicking a payment option, and completing an unlock), storing only the UTC date, page path, a coarse screen-size/pointer category (mobile or desktop), a coarse referral bucket (chatgpt, ai, search, social, direct, or other), the product category for upgrade cards and paid actions (pack, sheet, svg, list or placecard), and total count—never your user-agent string, IP address, cookies, user identifier, image, filename, size settings, or typed input. When you choose to pay by card, Apple Pay, Google Pay or WeChat Pay, Waffo's hosted checkout (pancake.waffo.ai) opens in a new tab and Waffo processes the payment as the merchant of record for that order. We receive the order number, amount, payment status and the payer name and email the payment provider shows merchants, never your card details. To learn how buyers find us, your browser keeps a note on your device of the site that first sent you here (for example google.com), the landing page and the date. It is sent only with a purchase, attached to the order at Waffo, and never otherwise; clearing your browser data removes it. The SVG is still generated in your browser and your image is never uploaded. On a few English tool pages, the optional card shown after a free export may include one plain affiliate link through the Awin network (for example to Blick Art Materials or BannerBuzz), labelled as an affiliate link. It is an ordinary link: we load no affiliate or advertising script, and nothing is sent to Awin unless you click it. If you do, Awin and the retailer see the click and a page tag such as ts_letter-stencils_blick, and we may earn a small commission at no extra cost to you.",
            )}
          </p>
        </section>

        <section>
          <h2>{text(locale, "浏览器内会发生什么", "What happens in your browser")}</h2>
          <p>
            {text(
              locale,
              "当你选择文件时，它只被当前浏览器标签读取到内存中。导出时，浏览器用本地 Canvas 和 jsPDF 生成下载文件。只有发起付费结账后，本机才暂存订单恢复凭据和作品标识；字母模板还会保存文字、字体、尺寸和版式，最多 24 小时，到期在网站运行时清除。可随时点击“清除本机记录”或清除网站数据。席位卡名单与版式仅保存在当前标签页的会话存储中，刷新后可恢复，点击 Clear list 或关闭标签页即可清除。照片和其他名单不会缓存，作品和指纹均不上传。名单工具权益保存 7 天，席位卡会保留订单引用以核验退款，圣诞包权益长期有效。",
              "When you choose a file, only the current browser tab reads it into memory. On export, your browser uses local Canvas and jsPDF processing to create the download. Only when you start paid checkout, this browser keeps a recovery reference and local work identifier, plus text, font, size and layout for letter stencils, for up to 24 hours. Expired records are removed when the site runs. Use Clear local record or clear site data at any time. Place card lists and layouts are saved in session storage for this tab so they survive a refresh. Select Clear list or close the tab to remove them. Photos and other lists are not cached for recovery. Your work and fingerprints are never uploaded. List access lasts 7 days, including a place card order reference for refund checks. Christmas pack access persists.",
            )}
          </p>
        </section>

        <section>
          <h2>{text(locale, "你的数据权利", "Your data rights")}</h2>
          <p>
            {text(
              locale,
              "我们保存的与你有关的个人数据只有付款记录：订单号、金额、付款状态、随订单提交的来源记录，以及付款服务商在商户后台向我们显示的姓名和电子邮箱。对于这些数据，你有权：",
              "The only personal data we keep about you is the payment record: order number, amount, payment status, the source note sent with the order, and the name and email address the payment provider shows us in its merchant dashboard. For this data you have the right to:",
            )}
          </p>
          <ul>
            <li>{text(locale, "查询：了解我们保存了你的哪些数据，并获取一份副本；", "Access: find out what we hold about you and get a copy of it;")}</li>
            <li>{text(locale, "更正：要求更正不准确的信息；", "Correction: have inaccurate details corrected;")}</li>
            <li>{text(locale, "删除：要求删除你的数据；", "Deletion: ask us to delete your data;")}</li>
            <li>{text(locale, "限制或反对处理：要求我们停止某种用途的处理；", "Restriction or objection: ask us to stop a particular use of it;")}</li>
            <li>{text(locale, "撤回同意：随时撤回你此前给予的同意。", "Withdrawal of consent: withdraw any consent you gave at any time.")}</li>
          </ul>
          <p>
            {text(locale, "申请方式：发邮件到 ", "How to ask: email ")}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            {text(
              locale,
              "，写明你的请求，并附上订单号或付款时使用的邮箱，方便我们找到对应记录。我们会在 30 天内答复并处理；为防止他人冒用，可能会请你从付款邮箱回复一次以确认身份。删除请求完成后，我们只会保留法律或税务要求必须保留的交易记录（例如订单号、金额和日期）。",
              " with your request and the order number or the email address you paid with, so we can find the record. We reply and act within 30 days; to protect you, we may ask you to confirm from the email address used for payment. After a deletion request we keep only what tax or accounting law requires us to keep (such as order number, amount and date).",
            )}
          </p>
          <p>
            {text(
              locale,
              "保存在你浏览器里的来源记录和下载解锁记录只在你的设备上，你可以随时通过清除本站的浏览器数据自行删除。Cloudflare Web Analytics 的汇总统计不包含能识别你个人的信息。如果你对我们的处理不满意，也可以向你所在地的数据保护机构投诉。",
              "The source note and download-unlock records stored in your browser stay on your device; you can delete them at any time by clearing this site's browser data. Cloudflare Web Analytics keeps only aggregate counts that do not identify you. If you are unhappy with how we handle a request, you can also complain to your local data protection authority.",
            )}
          </p>
        </section>

        <section>
          <h2>{text(locale, "你可以如何确认", "How you can verify this")}</h2>
          <p>
            {text(
              locale,
              "使用浏览器开发者工具的 Network 面板时，页面加载后可能出现 Cloudflare 的统计请求；来自 AI 搜索链接的到访、导出 PDF 或打开付费框时，可能会向 /api/funnel 发送一条仅包含页面路径、事件名、粗略设备类型（mobile/desktop）和粗略来源类别（chatgpt/ai/search/social/direct/other），升级卡片与付费事件另含商品类别的匿名计数请求，计数内容不含 User-Agent、图片、文件名或尺寸设置，选择图片和导出 PDF 的流程中不应出现任何图片上传请求。未来若产品需要改变这项原则，会先更新本页并在界面中明确说明。",
              "In your browser developer tools Network panel, a Cloudflare analytics request may appear after the page loads, and arriving from an AI search link, exporting a PDF, or opening checkout may send a tiny anonymous counter ping to /api/funnel containing only the page path, event name, coarse device category (mobile or desktop), and coarse referral bucket (chatgpt, ai, search, social, direct, or other), plus the product category for upgrade cards and paid actions. Choosing an image and exporting a PDF never sends your image, filename, or size settings. If the product ever changes this principle, this page and the interface will say so clearly first.",
            )}
          </p>
        </section>
        <p className="legal-updated">{text(locale, "最后更新：2026-12-29。", "Last updated 2026-12-29.")}</p>
        </article>
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
