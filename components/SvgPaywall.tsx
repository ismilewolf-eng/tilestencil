"use client";

import { useEffect, useRef, useState } from "react";
import { handoff, matches, remember, useReceipts, type LetterDraft } from "@/lib/waffo-recovery";
import { OrderStatus } from "./OrderRecovery";
import { PaymentMarks } from "@/components/PaymentMarks";
import { readFirstTouch, sourceTag } from "@/lib/attribution";
import { trackFunnelEvent } from "@/lib/funnel";
import { tr, type Locale } from "@/lib/locale";
import type { Product } from "@/lib/waffo";

export type SvgPaymentConfig =
  | { paid: false }
  | { paid: true; clientId?: string; price: string; currency: string; sandbox?: boolean; waffo?: { test: boolean }; pack?: { price: string }; sheet?: { price: string }; list?: { price: string }; placecard?: { price: string } }
  /** The check failed on the live site: do not hand out the paid export, ask for a refresh. */
  | { paid: "unknown" };

type PaypalButtons = {
  Buttons: (options: {
    style?: Record<string, string | number>;
    createOrder: () => Promise<string>;
    onApprove: (data: { orderID: string }) => Promise<void>;
    onError?: (error: unknown) => void;
    onCancel?: () => void;
  }) => { render: (element: HTMLElement) => Promise<void>; close?: () => void };
};

declare global {
  interface Window {
    paypal?: PaypalButtons;
  }
}

const isLocalPreview = () => ["localhost", "127.0.0.1"].includes(window.location.hostname);

/**
 * Fetch whether SVG export is paid. On a local preview without Functions a failure means free;
 * on the real site it fails closed, so blocking the request cannot unlock paid exports.
 */
export async function loadSvgPaymentConfig(): Promise<SvgPaymentConfig> {
  const failed: SvgPaymentConfig = isLocalPreview() ? { paid: false } : { paid: "unknown" };
  try {
    const response = await fetch("/api/svg/config", { cache: "no-store", referrerPolicy: "no-referrer" });
    if (!response.ok) return failed;
    const config = (await response.json()) as SvgPaymentConfig;
    return config.paid === true ? config : { paid: false };
  } catch {
    return failed;
  }
}

const opening = new Set<string>();
let sdkPromise: Promise<void> | null = null;

/**
 * Load PayPal's script only when someone actually opens the checkout. With Waffo on, PayPal
 * shows only its own button: cards and wallets go through Waffo, and Pay Later / Venmo don't
 * apply to a $1.99 order, so the box stays one PayPal row and one Waffo row.
 */
function loadSdk(clientId: string, currency: string, paypalOnly: boolean): Promise<void> {
  if (window.paypal) return Promise.resolve();
  sdkPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=${currency}&intent=capture&components=buttons${paypalOnly ? "&disable-funding=paylater,card,credit,venmo" : ""}`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      sdkPromise = null;
      reject(new Error("paypal sdk"));
    };
    document.head.appendChild(script);
  });
  return sdkPromise;
}

export function SvgPaywall({
  config,
  locale,
  product = "svg",
  work, draft,
  preview,
  sheetScope = "pattern",
  onPaid,
  onClose,
}: {
  config: Extract<SvgPaymentConfig, { paid: true }>;
  locale: Locale;
  /** "pack" sells the Christmas pack at config.pack.price; the server confirms what was actually paid for. */
  product?: Product;
  work: string;
  draft?: LetterDraft;
  preview?: { src: string; name: string; source: "gallery" | "upload" | "text" | "sample"; size: string };
  sheetScope?: "pattern" | "image";
  onPaid: (orderId: string, product: Product) => void;
  onClose: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const trackedOpen = useRef(false);
  const trackedClose = useRef(false);
  const [message, setMessage] = useState<string | null>(null);
  const t = (zh: string, en: string, vars?: Record<string, string | number>) => tr(locale, zh, en, vars);
  const [starting, setStarting] = useState(false);
  const [failure, setFailure] = useState(false);
  const order = useReceipts().find(item => matches(item, product, work));
  useEffect(() => {
    if (order?.state === "paid") onClose();
  }, [order?.state, onClose]);

  async function start() {
    if (order || starting || !work) return;
    const path = location.pathname;
    const key = product + ":" + work;
    if (opening.has(key)) return;
    opening.add(key);
    setStarting(true);
    setFailure(false);
    trackFunnelEvent("checkout_waffo_click", undefined, undefined, product);
    let tab: Window | null = null;
    try { tab = window.open("", "_blank"); } catch {}
    try {
      const response = await fetch("/api/svg/waffo-session", {
        referrerPolicy: "no-referrer",
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: sourceTag(readFirstTouch(), path), locale, product }),
      });
      if (!response.ok) throw new Error("session");
      const { ref, url } = await response.json();
      remember({ ref, url, work, path, draft, locale, product, created: Date.now() });
      handoff(ref, tab);
    } catch {
      setFailure(true);
      try { tab?.close(); } catch {}
    } finally {
      opening.delete(key);
      setStarting(false);
    }
  }
  const pack = product === "pack";
  const sheet = product === "sheet";
  const list = product === "list" || product === "placecard";
  const shownPrice = product === "svg" ? config.price : config[product]?.price ?? config.price;
  /** Close button: counts one anonymous `paywall_close` per opening (automatic closes after paying are not counted). */
  function closeByHand() {
    if (!trackedClose.current) {
      trackedClose.current = true;
      trackFunnelEvent("paywall_close", undefined, undefined, product);
    }
    onClose();
  }

  useEffect(() => {
    if (!trackedOpen.current) {
      trackedOpen.current = true;
      trackFunnelEvent("paywall_open", undefined, undefined, product);
    }
    if (!config.clientId) return;
    let cancelled = false;
    let buttons: { close?: () => void } | null = null;
    loadSdk(config.clientId, config.currency, Boolean(config.waffo))
      .then(() => {
        if (cancelled || !container.current || !window.paypal) return;
        buttons = window.paypal.Buttons({
          style: config.waffo
            ? { layout: "vertical", shape: "rect", color: "gold", label: "paypal", height: 45 }
            : { layout: "vertical", shape: "rect", label: "pay", height: 44 },
          createOrder: async () => {
            trackFunnelEvent("checkout_paypal_click", undefined, undefined, product);
            const response = await fetch("/api/svg/order", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ source: sourceTag(readFirstTouch(), location.pathname), product }),
            });
            if (!response.ok) throw new Error("order");
            return ((await response.json()) as { id: string }).id;
          },
          onApprove: async ({ orderID }) => {
            setMessage(t("正在确认付款…", "Confirming your payment…"));
            const response = await fetch("/api/svg/capture", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ orderId: orderID, product }),
            });
            const result = (await response.json().catch(() => ({ ok: false }))) as { ok: boolean; product?: Product };
            if (result.ok && result.product === product) {
              trackFunnelEvent("unlock_complete", undefined, undefined, result.product);
              onPaid(orderID, result.product);
            }
            else setMessage(t("付款没有确认成功，没有扣款请重试；已扣款请发邮件联系我们。", "The payment could not be confirmed. If you were charged, email us and we will sort it out."));
          },
          onError: () => setMessage(t("付款出错了，请重试。", "Something went wrong with the payment. Please try again.")),
        });
        return (buttons as { render: (el: HTMLElement) => Promise<void> }).render(container.current);
      })
      .catch(() => {
        if (!cancelled) setMessage(t("PayPal 加载失败，请检查网络后重试。", "PayPal could not load. Check your connection and try again."));
      });
    return () => {
      cancelled = true;
      buttons?.close?.();
    };
    // Rendered once per opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="svg-paywall" role="dialog" aria-label={product === "placecard" ? "Buy guest list PDF" : t("购买 SVG", "Buy SVG")}>
      <p className="svg-paywall-title">
        <strong>{list ? t("完整打印文件 · ${price}", "Full print file · ${price}", { price: shownPrice }) : sheet ? t("打印店整张版 PDF · ${price}", "Print-shop PDF · ${price}", { price: shownPrice }) : pack ? t("圣诞全套 SVG · ${price}", "Christmas SVG pack · ${price}", { price: shownPrice }) : t("可切割 SVG · ${price}", "Cut-ready SVG · ${price}", { price: shownPrice })}</strong>
        <button type="button" className="text-button" onClick={closeByHand}>
          {t("关闭", "Close")}
        </button>
      </p>
      {product === "svg" && preview && (
        <div className="svg-purchase-preview">
          <img src={preview.src} alt="" width={64} height={64} referrerPolicy="no-referrer" />
          <div>
            <strong>{preview.name}</strong>
            <span>{({
              gallery: t("本站图库", "TileStencil gallery"),
              upload: t("你上传的图片", "Your upload"),
              text: t("你的文字", "Your text"),
              sample: t("本站示例", "TileStencil sample"),
            })[preview.source]}</span>
            <span>{preview.size}</span>
          </div>
        </div>
      )}
      <p className="svg-paywall-note">
        {list
          ? t(
              "一次付款，这个工具 7 天内不限数量：改名单、改设置后可以反复下载。14 天内不满意可全额退款。",
              "One payment unlocks this tool for 7 days in this browser, with no limit: change the list or the settings and download again. 14-day money-back guarantee.",
            )
          : sheet && sheetScope === "image"
          ? t("一次付款，这张图在本标签页可按任意尺寸反复下载整张版 PDF。14 天内不满意可全额退款。", "One payment unlocks the one-sheet PDF of this image: change the size and download again as often as you like in this tab. 14-day money-back guarantee.")
          : sheet
          ? t(
              "一次付款，这个纸样的整张版三个尺寸都能下载。14 天内不满意可全额退款。",
              "One payment unlocks the one-sheet PDF of this pattern in every size. 14-day money-back guarantee.",
            )
          : pack
          ? t(
              "一次付款，解锁本站全部圣诞 SVG，付款后可打包下载。14 天内不满意可全额退款。",
              "One payment unlocks every Christmas SVG on this site. Download them all as one zip right after paying. 14-day money-back guarantee.",
            )
          : t(
              "一次付款，这张图之后可以随时重新导出（调阈值、改尺寸都不再收费）。14 天内不满意可全额退款。",
              "One payment unlocks this image: re-export as often as you like while you adjust it. 14-day money-back guarantee.",
            )}
        {config.sandbox ? t("（测试模式，不会真实扣款）", " (Test mode: no real charge.)") : null}
      </p>
      {config.clientId && <div ref={container} />}
      {config.waffo ? (
        <>
          {!order && <button
            type="button"
            className="svg-paywall-waffo"
            onClick={start}
            disabled={starting || !work}
            aria-label={starting ? undefined : t("用银行卡、Apple Pay、Google Pay 或微信支付付款", "Pay with a card, Apple Pay, Google Pay or WeChat Pay")}
          >
            {starting ? (
              t("正在打开安全结账页…", "Opening secure checkout…")
            ) : (
              <>
                <PaymentMarks />
                <span className="svg-paywall-waffo-label">{t("银行卡或钱包", "Card or wallet")}</span>
              </>
            )}
          </button>}
          <p className="svg-paywall-by">{config.clientId ? t("由 PayPal 或 Waffo 处理付款", "Payments by PayPal or Waffo") : t("由 Waffo 处理付款", "Secure checkout by Waffo")}</p>
          {config.waffo.test ? <p className="svg-paywall-note">{t("（这个付款方式在测试模式，不会真实扣款）", "(This option is in test mode: no real charge.)")}</p> : null}
          {draft && !order && <p className="svg-paywall-note">{t("点击付款后，订单、文字、字体和版式只在本机保留 24 小时，可随时清除。作品不上传。", "Starting checkout saves recovery details, text, font and layout on this device for 24 hours. Clear them anytime. Your work is never uploaded.")}</p>}
          {order && <OrderStatus order={order} />}
          {failure && <p role="alert">{t("付款页打开失败，请重试。", "Checkout could not open. Please try again.")}</p>}
        </>
      ) : null}
      {message ? <p className="svg-paywall-message" role="status">{message}</p> : null}
    </div>
  );
}
