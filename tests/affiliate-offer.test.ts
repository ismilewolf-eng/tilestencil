import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { AffiliateNote } from "@/components/AffiliateNote";
import { PostExportOffer, claimOfferImpression, nextOfferShowKey, type CutChoice } from "@/components/PostExportOffer";
import { AFFILIATE_DISCLOSURE, AFFILIATE_ROUTES, PROTECTED_ROUTES, affiliateForRoute, awinLink, isProtectedRoute } from "@/lib/affiliates";

const BANNERBUZZ = ["/print-banner-letters", "/blockposters-alternative", "/print-posters-without-acrobat", "/print-a0-to-a4-actual-size", "/print-pattern-actual-size"];
const BLICK = ["/drawing-grid-maker", "/print-large-stencil", "/spray-paint-stencil-maker", "/print-stained-glass-patterns", "/wood-burning-stencil-maker", "/airbrush-stencil-maker", "/letter-stencils"];

function guardProtected(): string[] {
  const source = readFileSync("scripts/ssr-guard.mjs", "utf8");
  const list = source.match(/const PROTECTED = \[([\s\S]*?)\];/)?.[1] ?? "";
  return [...list.matchAll(/"([^"]+)"/g)].map(m => m[1]);
}
const asRoute = (file: string) => (file === "index.html" ? "/" : "/" + file.replace(/\.html$/, ""));

describe("Awin static links", () => {
  it("mirrors the SSR guard's 13 protected pages", () => {
    const files = guardProtected();
    expect(files).toHaveLength(13);
    expect([...PROTECTED_ROUTES].sort()).toEqual(files.map(asRoute).sort());
  });

  it("allows exactly the 12 approved non-protected routes", () => {
    expect(Object.keys(AFFILIATE_ROUTES).sort()).toEqual([...BANNERBUZZ, ...BLICK].sort());
    for (const route of Object.keys(AFFILIATE_ROUTES)) expect(isProtectedRoute(route)).toBe(false);
  });

  it.each(BANNERBUZZ)("BannerBuzz static link on %s", route => {
    expect(affiliateForRoute(route)).toEqual({
      merchant: "bannerbuzz",
      href: `https://www.awin1.com/cread.php?awinmid=56923&awinaffid=2995435&clickref=ts_${route.slice(1)}_bannerbuzz`,
    });
  });

  it.each(BLICK)("Blick static link on %s", route => {
    expect(affiliateForRoute(route + "/")).toEqual({
      merchant: "blick",
      href: `https://www.awin1.com/cread.php?awinmid=88183&awinaffid=2995435&clickref=ts_${route.slice(1)}_blick`,
    });
  });

  it.each([...PROTECTED_ROUTES, "/zh/letter-stencils", "/pt/print-large-stencil", "/address-label-template", "/place-card-template", "/avery-5366-template", "/privacy", "not-a-path", ""])
  ("never returns a link for %s", route => {
    expect(affiliateForRoute(route)).toBeNull();
  });

  it("keeps clickref inside Awin's 50-character limit", () => {
    for (const route of Object.keys(AFFILIATE_ROUTES)) {
      const ref = new URL(awinLink(AFFILIATE_ROUTES[route], route)).searchParams.get("clickref")!;
      expect(ref.length).toBeLessThanOrEqual(50);
      expect(ref).toMatch(/^ts_[a-z0-9-]+_(bannerbuzz|blick)$/);
    }
  });

  it("renders a sponsored, disclosed link only for the matching merchant", () => {
    const html = renderToStaticMarkup(createElement(AffiliateNote, { merchant: "blick", route: "/letter-stencils" }));
    expect(html).toContain('rel="sponsored noopener noreferrer"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain(AFFILIATE_DISCLOSURE.replace(/'/g, "&#x27;"));
    expect(html).toContain("awinmid=88183&amp;awinaffid=2995435&amp;clickref=ts_letter-stencils_blick");
    expect(renderToStaticMarkup(createElement(AffiliateNote, { merchant: "bannerbuzz", route: "/letter-stencils" }))).toBe("");
    expect(renderToStaticMarkup(createElement(AffiliateNote, { merchant: "blick", route: "/cricut-stencil-maker" }))).toBe("");
    // Server render without a route has no window: nothing in the static HTML.
    expect(renderToStaticMarkup(createElement(AffiliateNote, { merchant: "blick" }))).toBe("");
  });

  it("keeps affiliate URLs and MasterTag out of every page source and the global layout", () => {
    const sources = ["app/(en)/layout.tsx", "components/TileStencilApp.tsx", "components/GridDrawingApp.tsx", "components/PostExportOffer.tsx",
      ...PROTECTED_ROUTES.filter(r => !r.startsWith("/es")).map(r => `app/(en)${r === "/" ? "" : r}/page.tsx`)];
    for (const file of sources) {
      const source = readFileSync(file, "utf8");
      expect(source).not.toMatch(/awin1\.com|dwin1\.com|mastertag|awin\.js/i);
    }
    for (const route of PROTECTED_ROUTES.filter(r => !r.startsWith("/es"))) {
      expect(readFileSync(`app/(en)${route === "/" ? "" : route}/page.tsx`, "utf8")).not.toContain("AffiliateNote");
    }
  });
});

const cutChoice = (route: string): CutChoice => ({
  question: "How will you cut it?",
  handLabel: "Cutting by hand",
  machineLabel: "Cricut, Silhouette or laser",
  handNote: "Good news: the free PDF you just downloaded is all you need.",
  machineNote: "Imports at the exact size.",
  handExtra: createElement(AffiliateNote, { merchant: "blick", route }),
});
const offer = (props: Record<string, unknown>) => renderToStaticMarkup(createElement(PostExportOffer, {
  showKey: 5, product: "svg", kicker: "PDF DOWNLOADED", title: "Skip hand-cutting", body: "Your free PDF is saved.",
  primary: { label: "Get cut-ready SVG", price: "$1.99", onClick() {} }, onDismiss() {}, ...props,
}));

describe("SVG card cut split", () => {
  it("asks how the stencil will be cut and keeps the normal CTA until a choice is made", () => {
    const html = offer({ cutChoice: cutChoice("/letter-stencils") });
    expect(html).toContain("Cutting by hand");
    expect(html).toContain("Cricut, Silhouette or laser");
    expect(html).toContain('class="post-offer-primary"');
    expect(html).not.toContain("awin1.com");
  });

  it("highlights the $1.99 SVG for cutting machines, with no affiliate link", () => {
    const html = offer({ cutChoice: cutChoice("/letter-stencils"), initialCut: "machine" });
    expect(html).toContain("post-offer-primary is-highlighted");
    expect(html).toContain("$1.99");
    expect(html).toContain("Imports at the exact size.");
    expect(html).not.toContain("awin1.com");
  });

  it("by hand: free-PDF hint, SVG demoted but still before the Blick link on allowed pages", () => {
    const html = offer({ cutChoice: cutChoice("/letter-stencils"), initialCut: "hand" });
    expect(html).toContain("the free PDF you just downloaded is all you need");
    expect(html).not.toContain("post-offer-primary");
    const cta = html.indexOf("Get cut-ready SVG");
    const link = html.indexOf("awin1.com");
    expect(cta).toBeGreaterThan(0);
    expect(link).toBeGreaterThan(cta);
    expect(html).toContain('rel="sponsored noopener noreferrer"');
  });

  it.each(["/photo-to-stencil", "/cricut-stencil-maker", "/", "/free-stencils/christmas"])("by hand on protected %s: gentle hint only, no affiliate link", route => {
    const html = offer({ cutChoice: cutChoice(route), initialCut: "hand" });
    expect(html).toContain("the free PDF you just downloaded is all you need");
    expect(html).not.toMatch(/awin1\.com|sponsored/);
  });

  it("renders own paid buttons before any extra affiliate block", () => {
    const html = offer({ product: "sheet", extra: createElement(AffiliateNote, { merchant: "bannerbuzz", route: "/print-banner-letters" }) });
    expect(html.indexOf("Get cut-ready SVG")).toBeLessThan(html.indexOf("awinmid=56923"));
  });

  it("wires the split and both merchants into the stencil tool cards", () => {
    const source = readFileSync("components/TileStencilApp.tsx", "utf8");
    expect(source).toContain('handExtra: <AffiliateNote merchant="blick" />');
    expect(source).toContain('extra={<AffiliateNote merchant="bannerbuzz" />}');
    const grid = readFileSync("components/GridDrawingApp.tsx", "utf8");
    expect(grid).toContain('{pdfDone === "photo" ? <AffiliateNote merchant="blick" context="drawing" /> : null}');
  });
});

describe("post-export impression de-duplication", () => {
  it("issues page-unique export ids", () => {
    const a = nextOfferShowKey();
    const b = nextOfferShowKey();
    expect(b).toBe(a + 1);
  });

  it("counts one impression per export even if the card remounts or two cards share the id", () => {
    const key = nextOfferShowKey();
    expect(claimOfferImpression(key)).toBe(true);
    expect(claimOfferImpression(key)).toBe(false); // remount after a stencil rebuild
    expect(claimOfferImpression(key)).toBe(false); // a second card for the same export
    expect(claimOfferImpression(nextOfferShowKey())).toBe(true); // the next export counts again
    expect(claimOfferImpression(0)).toBe(false);
    expect(claimOfferImpression(-1)).toBe(false);
  });

  it("gates tracking and scrolling behind the claim, and counts manual dismissals", () => {
    const source = readFileSync("components/PostExportOffer.tsx", "utf8");
    expect(source).toMatch(/if \(!claimOfferImpression\(showKey\)\) return;\s*trackFunnelEvent\("post_export_offer_shown", undefined, undefined, product\);/);
    expect(source).toContain('trackFunnelEvent("offer_dismiss", undefined, undefined, product);');
    expect(source).toContain("onClick={dismissByHand}");
    expect(source).not.toContain("lastTrackedKey");
  });

  it("counts paywall_close only from manual close controls", () => {
    const paywall = readFileSync("components/SvgPaywall.tsx", "utf8");
    expect(paywall).toContain('trackFunnelEvent("paywall_close", undefined, undefined, product);');
    expect(paywall).toContain("onClick={closeByHand}");
    // The automatic close after a paid order must not count.
    expect(paywall).toContain('if (order?.state === "paid") onClose();');
    for (const file of ["components/ChristmasPack.tsx", "components/GallerySvgButton.tsx"]) {
      const source = readFileSync(file, "utf8");
      expect(source).toContain("onCancel={closedByHand}");
      expect(source).toContain('trackFunnelEvent("paywall_close"');
    }
  });
});
