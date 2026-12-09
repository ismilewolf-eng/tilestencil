import { expect, it } from "vitest";
import { posterSheet, posterSheetSlug, shouldOfferPosterSheet } from "@/lib/poster-sheet";
import { rasterSize } from "@/lib/poster-sheet-pdf";
import { toMillimeters } from "@/lib/geometry";

it("keeps the artwork at actual size within the 10 mm trim margins", () => {
  expect(posterSheet(600, 840, "letter")).toMatchObject({ pageWidthMm: 620, pageHeightMm: 860, orientation: "portrait", standard: "36 × 48 in" });
  expect(posterSheet(840, 600, "a4")).toMatchObject({ standard: "A0", orientation: "landscape", imageXmm: 10, imageYmm: 10, imageWidthMm: 840, imageHeightMm: 600 });
  const imperial = posterSheet(toMillimeters(24, "in"), toMillimeters(36, "in"), "letter");
  expect(imperial?.pageWidthMm).toBeCloseTo(629.6);
  expect(imperial?.pageHeightMm).toBeCloseTo(934.4);
});
it.each([[1100, 1300], [1, 4990], [0, 20], [-1, 20], [NaN, 10]])("rejects unsupported dimensions %s × %s", (w, h) => {
  expect(posterSheet(w, h, "a4")).toBeNull();
});
it("accepts the exact roll limits and offers only multi-page original or grayscale exports", () => {
  const sheet = posterSheet(1098, 4980, "a4");
  expect(sheet).toMatchObject({standard: null});
  for (const mode of ["original", "grayscale", "template"] as const) {
    expect(shouldOfferPosterSheet({mode, tiles: 2, sheet})).toBe(mode !== "template");
    expect(shouldOfferPosterSheet({mode, tiles: 1, sheet})).toBe(false);
    expect(shouldOfferPosterSheet({mode, tiles: 3, sheet: null})).toBe(false);
  }
});
it.each([[9000, 6900], [4001, 4000], [50000, 1], [1, 19200], [512, 128]])("bounds both canvas dimensions and area", (w, h) => {
  const {width, height} = rasterSize(w, h);
  expect(width * height).toBeLessThanOrEqual(16_000_000);
  expect(Math.max(width, height)).toBeLessThanOrEqual(10000);
  expect(Math.min(width, height)).toBeGreaterThanOrEqual(1);
});
it("creates a repeatable local key within 60 characters", () => {
  const image = { name: "猫-long-file".repeat(10) + ".png", widthPx: 10000, heightPx: 2345 };
  const key = posterSheetSlug(image);
  expect(key).toEqual(posterSheetSlug({...image}));
  expect(key).toMatch(/^poster-sheet-[a-z0-9-]+-10000x2345$/);
  expect(key.length).toBeLessThanOrEqual(60);
});
