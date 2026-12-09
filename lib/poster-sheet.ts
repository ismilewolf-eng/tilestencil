import type { PaperSize } from "@/lib/geometry";
import type { RenderMode } from "@/lib/pdf-export";

export const POSTER_SHEET_MARGIN_MM = 10;     // 四周白边：放裁切标记和 100% 提示
export const POSTER_SHEET_MAX_SHORT_MM = 1118; // 44 in 宽幅卷筒
export const POSTER_SHEET_MAX_LONG_MM = 5000;  // 低于 jsPDF 单页上限 14400pt ≈ 5080 mm
const IN = 25.4;
const STANDARD: Record<"letter" | "iso", Array<[string, number, number]>> = {
  letter: [["18 × 24 in", 18 * IN, 24 * IN], ["24 × 36 in", 24 * IN, 36 * IN], ["36 × 48 in", 36 * IN, 48 * IN]],
  iso: [["A2", 420, 594], ["A1", 594, 841], ["A0", 841, 1189]],
};

export interface PosterSheet {
  pageWidthMm: number; pageHeightMm: number; orientation: "portrait" | "landscape";
  imageXmm: number; imageYmm: number; imageWidthMm: number; imageHeightMm: number;
  /** 能放下这一页的最小标准纸名（打印店报价用）；比 A0 / 36×48 in 还大时为 null（按卷筒定制尺寸打印）。 */
  standard: string | null;
}

export function posterSheet(targetWidthMm: number, targetHeightMm: number, paperSize: PaperSize): PosterSheet | null {
  if (!(targetWidthMm > 0 && targetHeightMm > 0)) return null;
  const m = POSTER_SHEET_MARGIN_MM;
  const pageWidthMm = targetWidthMm + 2 * m, pageHeightMm = targetHeightMm + 2 * m;
  const short = Math.min(pageWidthMm, pageHeightMm), long = Math.max(pageWidthMm, pageHeightMm);
  if (short > POSTER_SHEET_MAX_SHORT_MM || long > POSTER_SHEET_MAX_LONG_MM) return null;
  const family = paperSize === "letter" ? "letter" : "iso";
  const standard = STANDARD[family].find(([, s, l]) => short <= s + 0.01 && long <= l + 0.01)?.[0] ?? null;
  return { pageWidthMm, pageHeightMm, orientation: pageWidthMm > pageHeightMm ? "landscape" : "portrait",
    imageXmm: m, imageYmm: m, imageWidthMm: targetWidthMm, imageHeightMm: targetHeightMm, standard };
}

export function shouldOfferPosterSheet(a: { mode: RenderMode; tiles: number; sheet: PosterSheet | null }): boolean {
  return a.mode !== "template" && a.tiles >= 2 && a.sheet !== null;
}

/** 只存在本机 sessionStorage 里的解锁键，不上传任何东西。 */
export function posterSheetSlug(image: { name: string; widthPx: number; heightPx: number }): string {
  const stem = image.name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase().slice(0, 40) || "image";
  const suffix = `-${image.widthPx}x${image.heightPx}`;
  return `poster-sheet-${stem.slice(0, 47 - suffix.length)}${suffix}`;
}
