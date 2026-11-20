/**
 * Cut-ready SVGs of the Christmas pattern pages (2026-11-10): the same outlines the PDFs print,
 * as closed paths in millimetres for Cricut, Silhouette and laser cutters. Cut lines are solid
 * black strokes; optional details (door, windows, face, buttons) are a second group in red so
 * cutting software can switch them to "draw", "score" or off.
 */
import { figureFor, scaled, type ManVariant } from "@/lib/gingerbreadman";
import { housePieces, type HouseSize, type Material } from "@/lib/gingerbread";
import { stockingPattern, type StockingSize } from "@/lib/stocking";

type Point = [number, number];

const n = (v: number) => (Math.round(v * 100) / 100).toString();
const path = (poly: Point[], dx = 0, dy = 0) => `M${poly.map(([x, y]) => `${n(x + dx)} ${n(y + dy)}`).join("L")}Z`;
const openPath = (poly: Point[], dx = 0, dy = 0) => `M${poly.map(([x, y]) => `${n(x + dx)} ${n(y + dy)}`).join("L")}`;

function doc(widthMm: number, heightMm: number, title: string, cut: string[], details: string[] = []): string {
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${n(widthMm)}mm" height="${n(heightMm)}mm" viewBox="0 0 ${n(widthMm)} ${n(heightMm)}">`,
    `<title>${title} (tilestencil.com)</title>`,
    `<g id="cut" fill="none" stroke="#000" stroke-width="0.25">${cut.map((d) => `<path d="${d}"/>`).join("")}</g>`,
    details.length ? `<g id="details" fill="none" stroke="#d00" stroke-width="0.25">${details.join("")}</g>` : "",
    `</svg>`,
    "",
  ]
    .filter((line, i, all) => line !== "" || i === all.length - 1)
    .join("\n");
}

const PAD = 2;

/** Stocking, cuff and loop on their cutting lines (seam allowance included), laid out as in the PDF. */
export function stockingSvg(size: StockingSize): string {
  const pattern = stockingPattern(size);
  const xs = pattern.pieces.flatMap((p) => p.cut.map((q) => q[0]));
  const ys = pattern.pieces.flatMap((p) => p.cut.map((q) => q[1]));
  const dx = PAD - Math.min(...xs);
  const dy = PAD - Math.min(...ys);
  return doc(
    Math.max(...xs) + dx + PAD,
    Math.max(...ys) + dy + PAD,
    `Christmas stocking pattern, ${pattern.size.label}`,
    pattern.pieces.map((p) => path(p.cut, dx, dy)),
  );
}

/** Front/back, side wall and roof side by side; door and windows as details. Cut each piece twice. */
export function houseSvg(size: HouseSize, material: Material, openings: boolean): string {
  const pieces = housePieces(size, material, "in", openings);
  const gap = 6;
  let x = PAD;
  const cut: string[] = [];
  const details: string[] = [];
  for (const piece of pieces) {
    cut.push(path(piece.outline, x, PAD));
    for (const opening of piece.openings) details.push(`<path d="${path(opening, x, PAD)}"/>`);
    x += piece.widthMm + gap;
  }
  return doc(x - gap + PAD, Math.max(...pieces.map((p) => p.heightMm)) + 2 * PAD, "Gingerbread house template", cut, details);
}

/** The gingerbread man or girl outline at this height; face, buttons, bow and dress trim as details. */
export function manSvg(heightMm: number, details: boolean, variant: ManVariant = "boy"): string {
  const fig = figureFor(variant);
  const outline = scaled(fig.outline, heightMm, PAD, PAD);
  const width = Math.max(...outline.map((p) => p[0])) + PAD;
  const detailElements: string[] = [];
  if (details) {
    for (const [x, y] of fig.eyes) {
      detailElements.push(`<circle cx="${n(PAD + x * heightMm)}" cy="${n(PAD + y * heightMm)}" r="${n(fig.eyeRadius * heightMm)}"/>`);
    }
    for (const [x, y] of fig.buttons) {
      detailElements.push(`<circle cx="${n(PAD + x * heightMm)}" cy="${n(PAD + y * heightMm)}" r="${n(fig.buttonRadius * heightMm)}"/>`);
    }
    if (fig.bowKnot && fig.bowKnotRadius) {
      detailElements.push(`<circle cx="${n(PAD + fig.bowKnot[0] * heightMm)}" cy="${n(PAD + fig.bowKnot[1] * heightMm)}" r="${n(fig.bowKnotRadius * heightMm)}"/>`);
    }
    for (const seg of [...(fig.eyelashes ?? []), ...(fig.bowCreases ?? [])]) {
      detailElements.push(`<path d="${openPath(scaled(seg, heightMm, PAD, PAD))}"/>`);
    }
    if (fig.hemTrim) {
      detailElements.push(`<path d="${openPath(scaled(fig.hemTrim, heightMm, PAD, PAD))}"/>`);
    }
    const sx = PAD + fig.smile[0] * heightMm;
    const sy = PAD + fig.smile[1] * heightMm;
    const s = heightMm * fig.smileScale;
    const smilePts: Point[] = [];
    for (let i = 0; i <= 16; i++) {
      const a = (Math.PI * (25 + (130 * i) / 16)) / 180;
      smilePts.push([sx + 0.065 * s * Math.cos(a), sy - 0.005 * s + 0.04 * s * Math.sin(a)]);
    }
    detailElements.push(`<path d="${openPath(smilePts)}"/>`);
  }
  return doc(width, heightMm + 2 * PAD, fig.title, [path(outline)], detailElements);
}

const MAT_MM = 11.5 * 25.4;
const LONG_MAT_MM = 23.5 * 25.4;

/** What the largest piece fits on, said plainly so nobody pays for a file their machine cannot cut. */
export function fitNote(pieces: Array<[number, number]>): string {
  const short = Math.max(...pieces.map(([w, h]) => Math.min(w, h)));
  const long = Math.max(...pieces.map(([w, h]) => Math.max(w, h)));
  if (long <= MAT_MM) return "At this size every piece fits a 12 × 12 in cutting mat.";
  if (short <= MAT_MM && long <= LONG_MAT_MM) return "At this size the largest piece needs a 12 × 24 in mat.";
  return "At this size the largest piece is too big for a Cricut or Silhouette mat. The SVG suits a laser or large-format cutter.";
}

const box = (poly: Point[]): [number, number] => {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
};

export const stockingFit = (size: StockingSize) => fitNote(stockingPattern(size).pieces.map((p) => box(p.cut)));
export const houseFit = (size: HouseSize, material: Material) => fitNote(housePieces(size, material, "in", false).map((p) => [p.widthMm, p.heightMm]));
export const manFit = (heightMm: number, variant: ManVariant = "boy") => fitNote([[heightMm * figureFor(variant).aspect, heightMm]]);
