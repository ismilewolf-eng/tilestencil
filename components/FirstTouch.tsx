"use client";

import { OrderRecovery } from "./OrderRecovery";
import { useEffect } from "react";
import { rememberFirstTouch } from "@/lib/attribution";
import { trackFunnelEvent } from "@/lib/funnel";

/** Keeps the visitor's first referrer in localStorage; also counts clicks on static gallery free PDF links. */
export function FirstTouch() {
  useEffect(() => {
    rememberFirstTouch();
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
