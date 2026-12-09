import { expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { PostExportOffer } from "@/components/PostExportOffer";

it("returns no initial markup", () => {
  expect(renderToStaticMarkup(createElement(PostExportOffer, {
    showKey: 0, kicker: "", title: "", body: "", primary: { label: "", onClick() {} }, onDismiss() {},
  }))).toBe("");
});

it("requires a built, unpaid template before showing the stencil offer", () => {
  const source = readFileSync("components/TileStencilApp.tsx", "utf8");
  expect(source).toContain('renderMode === "template" && stencilBuild && svgPayment?.paid === true && image && unlockedImage !== image && offer.showKey > 0');
});

it.each(["", "photo-to-stencil", "free-stencils/halloween", "cricut-stencil-maker", "rasterbator-alternative",
  "print-image-on-multiple-pages", "raffle-ticket-template", "christmas-stocking-pattern", "gingerbread-house-template",
  "christmas-tree-skirt-pattern", "gingerbread-man-template", "free-stencils/christmas"])("keeps protected page source free of upgrade markup and office links: /%s", route => {
    const page = readFileSync(`app/(en)/${route ? route + "/" : ""}page.tsx`, "utf8");
    expect(page).not.toMatch(/post-offer|avery-53(?:95|66)/);
});

it("records the displayed product", () => {
  expect(readFileSync("components/PostExportOffer.tsx", "utf8")).toContain('trackFunnelEvent("post_export_offer_shown", undefined, undefined, product)');
});

it("loads the sheet exporter on demand and labels the sheet offer impression", () => {
  const source = readFileSync("components/TileStencilApp.tsx", "utf8");
  expect(source).toContain('await import("@/lib/poster-sheet-pdf")');
  expect(source).toContain('product="sheet"');
});
