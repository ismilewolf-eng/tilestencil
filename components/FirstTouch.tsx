"use client";

import { OrderRecovery } from "./OrderRecovery";
import { useEffect } from "react";
import { firstTouchFrom, rememberFirstTouch } from "@/lib/attribution";
import {
  AI_VISIT_SESSION_PREFIX,
  classifyFunnelSource,
  cleanFunnelRoute,
  rememberSessionSource,
  trackFunnelEvent,
} from "@/lib/funnel";

/** Keeps the visitor's first referrer in localStorage; logs anonymous AI referral landings and gallery free PDF clicks. */
export function FirstTouch() {
  useEffect(() => {
    rememberFirstTouch();
    const incoming = firstTouchFrom(window.location.href, document.referrer, new Date());
    const incomingSource = incoming ? classifyFunnelSource(incoming) : null;
    if (incomingSource === "chatgpt" || incomingSource === "ai") {
      rememberSessionSource(incomingSource);
      const route = cleanFunnelRoute(window.location.pathname);
      if (route) {
        const seenKey = `${AI_VISIT_SESSION_PREFIX}${route}`;
        let seen = false;
        try {
          seen = sessionStorage.getItem(seenKey) === "1";
          if (!seen) sessionStorage.setItem(seenKey, "1");
        } catch {
          // If sessionStorage is blocked, fall back to a single ping on mount.
        }
        if (!seen) trackFunnelEvent("ai_visit", route, undefined, undefined, incomingSource);
      }
    }
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a[download][href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const href = link.getAttribute("href") ?? "";
      if (/\.pdf(?:[?#]|$)/i.test(href)) trackFunnelEvent("free_pdf_export");
    };
    document.addEventListener("click", onClick, { passive: true });
    return () => document.removeEventListener("click", onClick);
  }, []);
  return <OrderRecovery />;
}
