/**
 * Awin static affiliate deep links (publisher 2995435).
 *
 * Plain <a href> links only: no Awin MasterTag, no script, no cookie set by this site.
 * They are rendered client-side inside post-export cards, never in the initial SSR HTML,
 * and never on the pages listed in scripts/ssr-guard.mjs PROTECTED.
 */
import { cleanFunnelRoute } from "./funnel";

export const AWIN_PUBLISHER_ID = "2995435";

export type AffiliateMerchant = "bannerbuzz" | "blick";

export const AFFILIATE_MERCHANTS: Record<AffiliateMerchant, { awinmid: string; name: string }> = {
  bannerbuzz: { awinmid: "56923", name: "BannerBuzz" },
  blick: { awinmid: "88183", name: "Blick Art Materials" },
};

/** Mirror of PROTECTED in scripts/ssr-guard.mjs, as site paths. A test keeps the two in sync. */
export const PROTECTED_ROUTES = [
  "/",
  "/photo-to-stencil",
  "/free-stencils/halloween",
  "/cricut-stencil-maker",
  "/rasterbator-alternative",
  "/print-image-on-multiple-pages",
  "/raffle-ticket-template",
  "/christmas-stocking-pattern",
  "/gingerbread-house-template",
  "/christmas-tree-skirt-pattern",
  "/gingerbread-man-template",
  "/free-stencils/christmas",
  "/es/block-posters-gratis",
] as const;

/** The only pages where an affiliate link may appear, and which merchant fits each one. */
export const AFFILIATE_ROUTES: Readonly<Record<string, AffiliateMerchant>> = {
  "/print-banner-letters": "bannerbuzz",
  "/blockposters-alternative": "bannerbuzz",
  "/print-posters-without-acrobat": "bannerbuzz",
  "/print-a0-to-a4-actual-size": "bannerbuzz",
  "/print-pattern-actual-size": "bannerbuzz",
  "/drawing-grid-maker": "blick",
  "/print-large-stencil": "blick",
  "/spray-paint-stencil-maker": "blick",
  "/print-stained-glass-patterns": "blick",
  "/wood-burning-stencil-maker": "blick",
  "/airbrush-stencil-maker": "blick",
  "/letter-stencils": "blick",
};

export const AFFILIATE_REL = "sponsored noopener noreferrer";
export const AFFILIATE_DISCLOSURE = "Affiliate link: we may earn a small commission at no extra cost to you.";

export function isProtectedRoute(path: string | null | undefined): boolean {
  const clean = cleanFunnelRoute(path);
  return clean === null || (PROTECTED_ROUTES as readonly string[]).includes(clean);
}

/** Static Awin deep link with a page tag such as `ts_letter-stencils_blick`. */
export function awinLink(merchant: AffiliateMerchant, route: string): string {
  const slug = (cleanFunnelRoute(route) ?? "/").replace(/^\/+/, "").replace(/\//g, "-") || "home";
  const { awinmid } = AFFILIATE_MERCHANTS[merchant];
  return `https://www.awin1.com/cread.php?awinmid=${awinmid}&awinaffid=${AWIN_PUBLISHER_ID}&clickref=ts_${slug}_${merchant}`;
}

/** The merchant and link allowed on this page, or null (always null on protected pages). */
export function affiliateForRoute(path: string | null | undefined): { merchant: AffiliateMerchant; href: string } | null {
  const clean = cleanFunnelRoute(path);
  if (!clean || isProtectedRoute(clean)) return null;
  const merchant = AFFILIATE_ROUTES[clean];
  return merchant ? { merchant, href: awinLink(merchant, clean) } : null;
}
