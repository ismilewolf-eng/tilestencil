import { jsPDF } from "jspdf";
import type { PaperSize, TilePlan } from "@/lib/geometry";
import { applyRenderMode, fileStem, type ExportImage, type RenderMode, type StencilSettings } from "@/lib/pdf-export";
import { posterSheet } from "@/lib/poster-sheet";

export function rasterSize(width: number, height: number) {
  const scale = Math.min(1, Math.sqrt(16_000_000 / (width * height)), 10_000 / Math.max(width, height));
  return { width: Math.max(1, Math.floor(width * scale)), height: Math.max(1, Math.floor(height * scale)) };
}

export async function exportPosterSheetPdf({ image, plan, mode, stencil, paperSize }: {
  image: ExportImage; plan: TilePlan; mode: RenderMode; stencil: StencilSettings; paperSize: PaperSize;
}) {
  const sheet = posterSheet(plan.targetWidthMm, plan.targetHeightMm, paperSize);
  if (!sheet) throw new Error("Image size exceeds the print-shop page limits.");
  const source = new Image();
  source.src = image.dataUrl;
  await source.decode();
  const canvas = document.createElement("canvas");
  const size = rasterSize(source.naturalWidth, source.naturalHeight);
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  applyRenderMode(ctx, mode, stencil);
  const pdf = new jsPDF({ unit: "mm", format: [sheet.pageWidthMm, sheet.pageHeightMm], orientation: sheet.orientation, compress: true, putOnlyUsedFonts: true });
  const format = mode === "template" ? "PNG" : "JPEG";
  pdf.addImage(canvas.toDataURL(format === "PNG" ? "image/png" : "image/jpeg", 0.92), format,
    sheet.imageXmm, sheet.imageYmm, sheet.imageWidthMm, sheet.imageHeightMm, undefined, "FAST");
  canvas.width = canvas.height = 1;
  pdf.setDrawColor(95, 89, 80);
  pdf.setLineWidth(0.25);
  for (const dx of [-1, 1]) {
    for (const dy of [-1, 1]) {
      const x = sheet.imageXmm + (dx > 0 ? sheet.imageWidthMm : 0);
      const y = sheet.imageYmm + (dy > 0 ? sheet.imageHeightMm : 0);
      pdf.line(x + dx, y, x + 7 * dx, y);
      pdf.line(x, y + dy, x, y + 7 * dy);
    }
  }
  const widthCm = Number((sheet.imageWidthMm / 10).toFixed(3));
  const heightCm = Number((sheet.imageHeightMm / 10).toFixed(3));
  const center = sheet.pageWidthMm / 2;
  const availableWidth = sheet.pageWidthMm - 2;
  function centered(text: string, y: number, fontSize: number) {
    pdf.setFontSize(fontSize);
    pdf.setFontSize(fontSize * Math.min(1, availableWidth / pdf.getTextWidth(text)));
    pdf.text(text, center, y, { align: "center" });
  }
  centered("Print at 100% / Actual Size — do not fit to page", 5, 8);
  centered(`${widthCm} × ${heightCm} cm · Sheet 1/1 · one sheet, no overlap or taping · trim on the corner marks · tilestencil.com`, sheet.pageHeightMm - 5, 6.5);
  return { blob: pdf.output("blob"), name: `${fileStem(image.name)}-print-shop-${widthCm}x${heightCm}cm.pdf` };
}
