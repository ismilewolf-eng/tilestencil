"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { type FunnelProduct, trackFunnelEvent } from "@/lib/funnel";

export interface PostExportAction {
  label: string;
  price?: string;
  onClick: () => void;
  disabled?: boolean;
}

export type CutMethod = "hand" | "machine";

/** Optional "how will you cut it?" split for the cut-ready SVG card. */
export interface CutChoice {
  question: string;
  handLabel: string;
  machineLabel: string;
  /** Shown after "by hand": the free PDF is enough, no hard sell. */
  handNote: string;
  /** Shown after "cutting machine", next to the highlighted SVG button. */
  machineNote?: string;
  /** Rendered after the own upgrade button when "by hand" is picked (affiliate links on allowed pages only). */
  handExtra?: ReactNode;
}

export interface PostExportOfferProps {
  /** Page-wide unique id of one free export (see usePostExportOffer); one impression is counted per id. */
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
  cutChoice?: CutChoice;
  /** Pre-select a cut method (tests and restored states). */
  initialCut?: CutMethod;
  /** Rendered after the own upgrade buttons, e.g. a static affiliate link on an allowed page. */
  extra?: ReactNode;
}

// Ids are unique for the page lifetime, so a card that unmounts and mounts again for the same
// export (for example while the stencil preview rebuilds after a slider change) is not counted
// or scrolled into view a second time, and two cards sharing one export count once.
let lastShowKey = 0;
const countedShowKeys = new Set<number>();

export function nextOfferShowKey(): number {
  lastShowKey += 1;
  return lastShowKey;
}

/** True only the first time an export id is seen; later calls for the same id return false. */
export function claimOfferImpression(showKey: number): boolean {
  if (!Number.isInteger(showKey) || showKey <= 0 || countedShowKeys.has(showKey)) return false;
  countedShowKeys.add(showKey);
  return true;
}

export function usePostExportOffer() {
  const [visible, setVisible] = useState(false);
  const [showKey, setShowKey] = useState(0);
  return {
    showKey: visible ? showKey : 0,
    show() { setShowKey(nextOfferShowKey()); setVisible(true); },
    dismiss() { setVisible(false); },
  };
}

export function PostExportOffer({ showKey, product, kicker, title, body, primary, secondary, note, dismissLabel = "Close", onDismiss, cutChoice, initialCut, extra }: PostExportOfferProps) {
  const card = useRef<HTMLElement>(null);
  const [cut, setCut] = useState<{ key: number; method: CutMethod } | null>(initialCut ? { key: showKey, method: initialCut } : null);
  useEffect(() => {
    if (!claimOfferImpression(showKey)) return;
    trackFunnelEvent("post_export_offer_shown", undefined, undefined, product);
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      card.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [showKey, product]);
  if (!showKey) return null;
  const method = cutChoice && cut?.key === showKey ? cut.method : null;
  // By hand: the SVG stays available but is not pushed; for cutting machines it is highlighted.
  const firstClass = method === null ? "post-offer-primary" : method === "machine" ? "post-offer-primary is-highlighted" : "post-offer-secondary";
  function dismissByHand() {
    trackFunnelEvent("offer_dismiss", undefined, undefined, product);
    onDismiss();
  }
  return (
    <aside className="post-offer" ref={card} aria-label={title}>
      <div className="post-offer-head">
        <div><p className="post-offer-kicker">{kicker}</p><h3 className="post-offer-title">{title}</h3></div>
        <button type="button" className="post-offer-close" aria-label={dismissLabel} onClick={dismissByHand}>×</button>
      </div>
      <p className="post-offer-body">{body}</p>
      {cutChoice && (
        <div className="post-offer-split" role="group" aria-label={cutChoice.question}>
          <p className="post-offer-split-question">{cutChoice.question}</p>
          <div className="post-offer-split-options">
            {([["hand", cutChoice.handLabel], ["machine", cutChoice.machineLabel]] as const).map(([value, label]) => (
              <button key={value} type="button" className="post-offer-split-option" aria-pressed={method === value}
                onClick={() => setCut({ key: showKey, method: value })}>{label}</button>
            ))}
          </div>
          {method === "hand" && <p className="post-offer-split-note">{cutChoice.handNote}</p>}
          {method === "machine" && cutChoice.machineNote && <p className="post-offer-split-note">{cutChoice.machineNote}</p>}
        </div>
      )}
      <div className="post-offer-actions">
        {[primary, secondary].map((action, i) => action && (
          <button key={i} type="button"
            className={i ? "post-offer-secondary" : firstClass}
            disabled={action.disabled} onClick={action.onClick}>
            <span>{action.label}</span><span className="post-offer-price">{action.price}</span>
          </button>
        ))}
      </div>
      {note && <p className="post-offer-note">{note}</p>}
      {method === "hand" && cutChoice?.handExtra}
      {extra}
    </aside>
  );
}
