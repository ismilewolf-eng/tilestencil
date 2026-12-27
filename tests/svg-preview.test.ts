import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { SvgPaywall } from "../components/SvgPaywall";
import type { Product } from "../lib/waffo";

function render(product: Product) {
  return renderToStaticMarkup(createElement(SvgPaywall, {
    product, work: "image:local-key", locale: "en",
    config: { paid: true, price: "1.99", currency: "USD" },
    preview: { name: "local-only.png", source: "upload", src: "data:image/png;base64,AAAA", size: "30 × 30 cm" },
    onPaid: () => {}, onClose: () => {},
  }));
}

it("shows the local SVG thumbnail, source and size without exposing the work key", () => {
  const html = render("svg");
  for (const value of ["local-only.png", "data:image/png", "Your upload", "30 × 30 cm"]) expect(html).toContain(value);
  expect(html).not.toContain("local-key");
});

it.each(["sheet", "pack", "list"] as const)("omits SVG details for %s", product => {
  expect(render(product)).not.toMatch(/local-only|data:image|30 × 30|svg-purchase-preview/);
});
