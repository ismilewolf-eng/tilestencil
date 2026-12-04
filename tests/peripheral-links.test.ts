import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PERIPHERAL_HUB_ROUTES, visibleHubCards } from "@/components/TileStencilApp";
import type { Locale, SiteRoute } from "@/lib/locale";
import { CITED_ROUTES } from "@/lib/site";

const ROOT = process.cwd();

const TARGET_ROUTES: SiteRoute[] = [
  "addressLabels",
  "avery5395",
  "avery5366",
  "stockingPattern",
  "treeSkirt",
  "gingerbreadHouse",
  "gingerbreadMan",
];

const PERIPHERAL_TOOL_ROUTES: SiteRoute[] = [
  "pumpkinStencil",
  "sprayPaintStencil",
  "woodBurningStencil",
  "airbrushStencil",
  "letterStencils",
  "tattooStencil",
  "stencilGuide",
];

describe("peripheral internal linking (zero change on CITED_ROUTES)", () => {
  it("excludes the 5 peripheral target cards from home and every route in CITED_ROUTES", () => {
    expect([...PERIPHERAL_HUB_ROUTES].sort()).toEqual([...TARGET_ROUTES].sort());

    for (const citedRoute of CITED_ROUTES) {
      const shownRoutes = new Set(visibleHubCards("en", citedRoute as SiteRoute).map((c) => c.route));
      for (const target of TARGET_ROUTES) {
        expect(shownRoutes.has(target)).toBe(false);
      }
    }
  });

  it("shows all 5 peripheral target cards on non-CITED English tool pages and hides them on non-English locales", () => {
    for (const peripheralRoute of PERIPHERAL_TOOL_ROUTES) {
      expect(CITED_ROUTES.has(peripheralRoute)).toBe(false);
      const shownRoutes = new Set(visibleHubCards("en", peripheralRoute).map((c) => c.route));
      for (const target of TARGET_ROUTES) {
        expect(shownRoutes.has(target)).toBe(true);
      }
    }

    for (const locale of ["zh-CN", "pt-BR", "es"] as Locale[]) {
      for (const route of ["home", ...PERIPHERAL_TOOL_ROUTES] as SiteRoute[]) {
        const shownRoutes = new Set(visibleHubCards(locale, route).map((c) => c.route));
        for (const target of TARGET_ROUTES) {
          expect(shownRoutes.has(target)).toBe(false);
        }
      }
    }
  });

  it("adds contextual in-body links on peripheral English guide pages and Christmas gallery", () => {
    const patternGuide = readFileSync(join(ROOT, "app", "(en)", "print-pattern-actual-size", "page.tsx"), "utf8");
    expect(patternGuide).toContain('localizedPath("en", "stockingPattern")');
    expect(patternGuide).toContain('localizedPath("en", "treeSkirt")');
    expect(patternGuide).toContain('localizedPath("en", "gingerbreadHouse")');

    const a0Guide = readFileSync(join(ROOT, "app", "(en)", "print-a0-to-a4-actual-size", "page.tsx"), "utf8");
    expect(a0Guide).toContain('localizedPath("en", "treeSkirt")');
    expect(a0Guide).toContain('localizedPath("en", "stockingPattern")');

    const acrobatGuide = readFileSync(join(ROOT, "app", "(en)", "print-posters-without-acrobat", "page.tsx"), "utf8");
    expect(acrobatGuide).toContain('localizedPath("en", "gingerbreadHouse")');
    expect(acrobatGuide).toContain('localizedPath("en", "gingerbreadMan")');
    expect(acrobatGuide).toContain('localizedPath("en", "addressLabels")');

    const bannerGuide = readFileSync(join(ROOT, "app", "(en)", "print-banner-letters", "page.tsx"), "utf8");
    expect(bannerGuide).toContain('localizedPath("en", "gingerbreadMan")');
    expect(bannerGuide).toContain('localizedPath("en", "addressLabels")');

    const galleryPages = readFileSync(join(ROOT, "components", "GalleryPages.tsx"), "utf8");
    expect(galleryPages).toContain('localizedPath("en", "treeSkirt")');
    expect(galleryPages).toContain('localizedPath("en", "gingerbreadHouse")');
    expect(galleryPages).toContain('localizedPath("en", "gingerbreadMan")');
    expect(galleryPages).toContain('localizedPath("en", "addressLabels")');
  });
});
