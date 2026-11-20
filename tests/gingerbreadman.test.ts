import { describe, expect, it } from "vitest";
import {
  ASPECT,
  GIRL_ASPECT,
  GIRL_OUTLINE,
  MAN_PRESETS,
  OUTLINE,
  figureFor,
  formatLength,
  manLayout,
  sizeProblem,
} from "../lib/gingerbreadman";
import { exportManPdf } from "../lib/gingerbreadman-pdf";

describe("gingerbread man & girl template", () => {
  it("stores both boy and girl outlines scaled to a height of 1", () => {
    for (const [outline, aspect] of [
      [OUTLINE, ASPECT],
      [GIRL_OUTLINE, GIRL_ASPECT],
    ] as const) {
      const ys = outline.map((p) => p[1]);
      const xs = outline.map((p) => p[0]);
      expect(Math.min(...ys)).toBeCloseTo(0, 2);
      expect(Math.max(...ys)).toBeCloseTo(1, 2);
      expect(Math.min(...xs)).toBeCloseTo(0, 2);
      expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(aspect, 2);
      for (let i = 0; i < outline.length; i++) {
        const next = outline[(i + 1) % outline.length];
        expect(outline[i][0] === next[0] && outline[i][1] === next[1]).toBe(false);
      }
    }
  });

  it("includes a 2 ft (24 in) preset alongside cookie, craft, poster and door", () => {
    expect(MAN_PRESETS.map((p) => p.note)).toEqual(["4 in", "7 in", "14 in", "2 ft", "3 ft"]);
    const large = MAN_PRESETS.find((p) => p.id === "large");
    expect(large).toBeDefined();
    expect(large!.heightMm).toBeCloseTo(24 * 25.4, 2);
    expect(formatLength(large!.heightMm, "in")).toBe("2 ft");
  });

  it("fits four cookie-size figures on one sheet and splits 2 ft and 3 ft across sheets for boy and girl", () => {
    const cookiePreset = MAN_PRESETS.find((p) => p.id === "cookie")!;
    const largePreset = MAN_PRESETS.find((p) => p.id === "large")!;
    const doorPreset = MAN_PRESETS.find((p) => p.id === "door")!;

    for (const variant of ["boy", "girl"] as const) {
      const cookie = manLayout(cookiePreset.heightMm, "letter", variant);
      expect(cookie.kind).toBe("grid");
      expect(cookie.copies).toHaveLength(4);
      expect(cookie.widthMm).toBeCloseTo(cookiePreset.heightMm * figureFor(variant).aspect, 2);

      const twoFt = manLayout(largePreset.heightMm, "letter", variant);
      expect(twoFt.kind).toBe("tiles");
      expect(twoFt.tiles.length).toBe(8);

      const door = manLayout(doorPreset.heightMm, "letter", variant);
      expect(door.kind).toBe("tiles");
      expect(door.tiles.length).toBe(14);
      expect(door.tiles.length).toBeLessThan(door.plan!.tiles.length);
    }
  });

  it("keeps grid copies inside the sheet and apart for boy and girl", () => {
    for (const variant of ["boy", "girl"] as const) {
      for (const paper of ["letter", "a4"] as const) {
        const l = manLayout(MAN_PRESETS[0].heightMm, paper, variant);
        for (const [x, y] of l.copies) {
          expect(x).toBeGreaterThanOrEqual(8 - 0.01);
          expect(x + l.widthMm).toBeLessThanOrEqual(l.paper.widthMm - 8 + 0.01);
          expect(y + l.heightMm).toBeLessThanOrEqual(l.paper.heightMm - 8 + 0.01);
        }
      }
    }
  });

  it("exports grid and tiled PDFs for both boy and girl", async () => {
    const largePreset = MAN_PRESETS.find((p) => p.id === "large")!;
    expect(await exportManPdf({ heightMm: MAN_PRESETS[0].heightMm, details: true, paperSize: "letter", label: "Cookie (4 in tall)", variant: "girl", save: false })).toBe(1);
    expect(await exportManPdf({ heightMm: largePreset.heightMm, details: true, paperSize: "letter", label: "Large (2 ft tall)", variant: "boy", save: false })).toBe(8);
    expect(await exportManPdf({ heightMm: largePreset.heightMm, details: true, paperSize: "letter", label: "Large (2 ft tall)", variant: "girl", save: false })).toBe(8);
    expect(await exportManPdf({ heightMm: largePreset.heightMm, details: false, paperSize: "a4", label: "Large (2 ft tall)", variant: "girl", save: false })).toBe(8);
  });

  it("names sizes the way people measure them", () => {
    expect(formatLength(36 * 25.4, "in")).toBe("3 ft");
    expect(formatLength(24 * 25.4, "in")).toBe("2 ft");
    expect(formatLength(4 * 25.4, "in")).toBe("4 in");
    expect(formatLength(3.5 * 25.4, "in")).toBe("3 1/2 in");
    expect(sizeProblem(10, "in")).toMatch(/between 2 in and 6 ft/);
  });
});
