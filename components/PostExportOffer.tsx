"use client";

import { useEffect, useRef, useState } from "react";
import { type FunnelProduct, trackFunnelEvent } from "@/lib/funnel";

export interface PostExportAction {
  label: string;
  price?: string;
  onClick: () => void;
  disabled?: boolean;
}

export interface PostExportOfferProps {
  /** 每次免费 PDF 成功导出递增的序号，用于去重上报 post_export_offer_shown 并平滑滚动到视野内 */
  showKey: number;
  product?: FunnelProduct;
  kicker: string;
  title: string;
  body: string;
  primary: PostExportAction;
  secondary?: PostExportAction;
  note?: string;
  dismissLabel?: string;
  onDismiss: () => void;
}

export function usePostExportOffer() {
  const [visible, setVisible] = useState(false);
  const [showKey, setShowKey] = useState(0);
  return {
    showKey: visible ? showKey : 0,
    show() { setShowKey(n => n + 1); setVisible(true); },
    dismiss() { setVisible(false); },
  };
}

export function PostExportOffer({ showKey, product, kicker, title, body, primary, secondary, note, dismissLabel = "Close", onDismiss }: PostExportOfferProps) {
  const card = useRef<HTMLElement>(null);
  const lastTrackedKey = useRef(0);
  useEffect(() => {
    if (showKey <= 0 || lastTrackedKey.current === showKey) return;
    lastTrackedKey.current = showKey;
    trackFunnelEvent("post_export_offer_shown", undefined, undefined, product);
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      card.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [showKey, product]);
  if (!showKey) return null;
  return (
    <aside className="post-offer" ref={card} aria-label={title}>
      <div className="post-offer-head">
        <div><p className="post-offer-kicker">{kicker}</p><h3 className="post-offer-title">{title}</h3></div>
        <button type="button" className="post-offer-close" aria-label={dismissLabel} onClick={onDismiss}>×</button>
      </div>
      <p className="post-offer-body">{body}</p>
      <div className="post-offer-actions">
        {[primary, secondary].map((action, i) => action && (
          <button key={i} type="button" className={i ? "post-offer-secondary" : "post-offer-primary"} disabled={action.disabled} onClick={action.onClick}>
            <span>{action.label}</span><span className="post-offer-price">{action.price}</span>
          </button>
        ))}
      </div>
      {note && <p className="post-offer-note">{note}</p>}
    </aside>
  );
}
