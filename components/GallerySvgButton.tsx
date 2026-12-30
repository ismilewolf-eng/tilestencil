"use client";

import { useEffect, useRef, useState } from "react";
import { loadSvgPaymentConfig, SvgPaywall, type SvgPaymentConfig } from "@/components/SvgPaywall";
import { trackFunnelEvent } from "@/lib/funnel";
import { gallerySvg } from "@/lib/gallery-svg";
import type { Locale } from "@/lib/locale";
import { usePurchased } from "@/lib/waffo-recovery";
import { DownloadLabel, FileLink } from "./OrderRecovery";
import { hasSingle, grantSingle, hasPack, isChristmasSlug, PACK_EVENT } from "@/lib/unlock";

// One config request per page, shared by every card.
let configPromise: Promise<SvgPaymentConfig> | null = null;
const paymentConfig = () => (configPromise ??= loadSvgPaymentConfig());



type Unit = "cm" | "in";
type Status = { kind: "idle" } | { kind: "working" } | { kind: "done"; blob: Blob; widthMm: number } | { kind: "error"; message: string };

/** "SVG · $1.99" on a gallery card: pick a size, pay once, download a cut-ready SVG of that design. */
export function GallerySvgButton({ slug, name, png, locale }: { slug: string; name: string; png: string; locale: Locale }) {
  const t = (zh: string, en: string) => (locale === "en" ? en : zh);
  const dialog = useRef<HTMLDialogElement>(null);
  const [config, setConfig] = useState<SvgPaymentConfig | null>(null);
  const [open, setOpen] = useState(false);
  const [stored, setUnlocked] = useState(false);
  const purchased = usePurchased("svg", slug);
  const pack = usePurchased("pack", "christmas");
  const unlocked = stored || purchased || (pack && isChristmasSlug(slug));
  const [unit, setUnit] = useState<Unit>(locale === "en" ? "in" : "cm");
  const [size, setSize] = useState(locale === "en" ? "8" : "20");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  useEffect(() => {
    void paymentConfig().then(setConfig);
    const read = () => setUnlocked(hasSingle(slug) || (isChristmasSlug(slug) && hasPack()));
    read();
    // The pack can be bought from the banner above the cards.
    window.addEventListener(PACK_EVENT, read);
    return () => window.removeEventListener(PACK_EVENT, read);
  }, [slug]);

  const widthMm = Number(size) * (unit === "in" ? 25.4 : 10);
  const sizeValid = Number.isFinite(widthMm) && widthMm >= 20 && widthMm <= 3000;
  const free = config?.paid === false;
  const label = config?.paid === true && !unlocked ? `SVG · $${config.price}` : free ? t("免费 SVG", "Free SVG") : "SVG";

  function show() {
    setStatus({ kind: "idle" });
    setOpen(true);
    dialog.current?.showModal();
  }

  function close() {
    dialog.current?.close();
    setOpen(false);
  }

  async function download() {
    if (!sizeValid) return;
    setStatus({ kind: "working" });
    try {
      const svg = await gallerySvg(png, widthMm);
      setStatus({ kind: "done", widthMm, blob: new Blob([svg], { type: "image/svg+xml" }) });
    } catch {
      setStatus({ kind: "error", message: t("SVG 生成失败，请刷新页面再试。已付款不会重复收费。", "The SVG could not be made. Refresh and try again; you will not be charged twice.") });
    }
  }

  function paid(orderId: string) {
    grantSingle(slug, orderId);
    setUnlocked(true);
    void download();
  }

  const canDownload = free || unlocked;
  const paywallShown = config?.paid === true && open && sizeValid && !canDownload;
  // × or Esc while the checkout box is showing: one anonymous paywall_close (its own Close button counts itself).
  function closedByHand() {
    if (paywallShown) trackFunnelEvent("paywall_close", undefined, undefined, "svg");
  }

  return (
    <>
      <button type="button" className="gallery-svg-button" data-delivery={purchased ? "svg:" + slug : undefined} onClick={show} disabled={!config} aria-haspopup="dialog">
        {purchased ? <DownloadLabel locale={locale} format="SVG" /> : label}
      </button>
      <dialog ref={dialog} className="svg-dialog" onClose={() => setOpen(false)} onCancel={closedByHand} aria-labelledby={`svg-${slug}-title`}>
        {/* Rendered only while open, so the same help text isn't repeated on every card in the page HTML. */}
        {open ? (
          <>
        <div className="svg-dialog-head">
          <h3 id={`svg-${slug}-title`}>{t(`${name} · 可切割 SVG`, `${name} · cut-ready SVG`)}</h3>
          <button type="button" className="svg-dialog-close" onClick={() => { closedByHand(); close(); }} aria-label={t("关闭", "Close")}>
            ×
          </button>
        </div>
        <p className="svg-dialog-note">
          {t(
            "连接桥已经加好，可直接导入 Cricut Design Space、Silhouette 或激光切割软件，导入后就是下面设定的宽度。",
            "Bridges are already in place. It imports into Cricut Design Space, Silhouette Studio or laser software at the width you set below.",
          )}
        </p>
        <label className="svg-dialog-size">
          <span>{t("宽度", "Width")}</span>
          <input type="number" min={unit === "in" ? 1 : 2} max={unit === "in" ? 118 : 300} step="any" inputMode="decimal" value={size} onChange={(event) => setSize(event.target.value)} />
          <select value={unit} onChange={(event) => setUnit(event.target.value as Unit)} aria-label={t("单位", "Unit")}>
            <option value="in">in</option>
            <option value="cm">cm</option>
          </select>
        </label>
        {!sizeValid ? (
          <p className="svg-dialog-error">
            {unit === "in" ? t("请输入 1 到 118 英寸之间的宽度。", "Enter a width between 1 and 118 inches.") : t("请输入 2 到 300 厘米之间的宽度。", "Enter a width between 2 and 300 cm.")}
          </p>
        ) : null}

        {config?.paid === "unknown" ? (
          <p className="svg-dialog-error">{t("暂时无法确认付款设置，请刷新页面再试。", "We could not check the payment settings. Refresh the page and try again.")}</p>
        ) : canDownload && status.kind === "done" && status.widthMm === widthMm ? (
          <FileLink blob={status.blob} name={slug + "-stencil-" + size + unit + ".svg"} locale={locale} format="SVG" />
        ) : canDownload ? (
          <button type="button" className="svg-dialog-download" onClick={download} disabled={!sizeValid || status.kind === "working"}>
            {status.kind === "working" ? t("正在生成…", "Making your SVG…") : purchased ? <DownloadLabel locale={locale} format="SVG" /> : t("下载 SVG", "Download SVG")}
          </button>
        ) : config?.paid === true && open && sizeValid ? (
          <SvgPaywall work={slug} config={config} locale={locale} onPaid={paid} onClose={close}
            preview={{ src: png, name, source: "gallery", size: t("宽度", "Width") + ": " + size + " " + unit }} />
        ) : null}

        {status.kind === "error" ? <p className="svg-dialog-error" role="alert">{status.message}</p> : null}
          </>
        ) : null}
      </dialog>
    </>
  );
}
