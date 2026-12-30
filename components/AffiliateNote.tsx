"use client";

import { AFFILIATE_DISCLOSURE, AFFILIATE_REL, affiliateForRoute, type AffiliateMerchant } from "@/lib/affiliates";

const COPY: Record<AffiliateMerchant | "drawing", { title: string; cta: string }> = {
  bannerbuzz: {
    title: "Skip taping sheets? Order a single large print from BannerBuzz.",
    cta: "Order a large print at BannerBuzz",
  },
  blick: {
    title: "Cutting by hand? Stencil film, craft knives and spray paint from Blick Art Materials.",
    cta: "Shop stencil supplies at Blick",
  },
  drawing: {
    title: "Drawing from the grid? Pencils, erasers, paper and canvas from Blick Art Materials.",
    cta: "Shop drawing supplies at Blick",
  },
};

/**
 * One static affiliate link, shown only after a free export, only on the pages in
 * AFFILIATE_ROUTES for this merchant, and never on a protected page.
 * `route` defaults to the current path; it is read at render time, which only happens after a click.
 */
export function AffiliateNote({ merchant, route, context }: { merchant: AffiliateMerchant; route?: string; context?: "drawing" }) {
  const path = route ?? (typeof window === "undefined" ? null : window.location.pathname);
  const pick = affiliateForRoute(path);
  if (!pick || pick.merchant !== merchant) return null;
  const copy = COPY[context ?? merchant];
  return (
    <div className="post-offer-affiliate">
      <p className="post-offer-affiliate-title">{copy.title}</p>
      <a className="post-offer-affiliate-link" href={pick.href} rel={AFFILIATE_REL} target="_blank">
        {copy.cta} <span aria-hidden="true">↗</span>
      </a>
      <p className="post-offer-affiliate-disclosure">{AFFILIATE_DISCLOSURE}</p>
    </div>
  );
}
