import { AVERY_5366_FORMAT, AVERY_5395_FORMAT, badgeShapes, folderShapes,
  type BadgeEntry, type BadgeStyle, type FolderLabelEntry, type FolderStyle, type Shape } from "@/lib/avery-office";
import { fitFontPt, labelPosition, perSheet, sheetCount, type LabelFormat } from "@/lib/sheets";
import type { LabelFont } from "@/lib/sheets-pdf";

interface SheetOptions { font: LabelFont; skip: number; offsetX: number; offsetY: number; outlines: boolean }
export interface BadgePdfOptions extends SheetOptions, BadgeStyle { badges: BadgeEntry[] }
export interface FolderLabelPdfOptions extends SheetOptions, FolderStyle { labels: FolderLabelEntry[] }

async function exportOffice(format: LabelFormat, count: number, shapes: (index: number) => Shape[], options: SheetOptions, filename: string) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: [format.pageW, format.pageH], compress: true, putOnlyUsedFonts: true });
  const per = perSheet(format);
  const pages = options.outlines ? 1 : sheetCount(format, count, options.skip);
  for (let page = 0; page < pages; page++) {
    if (page) pdf.addPage();
    for (let slot = 0; slot < per; slot++) {
      const pos = labelPosition(format, slot);
      const x = pos.x + options.offsetX, y = pos.y + options.offsetY;
      if (options.outlines) {
        const radius = (format.id === "5395" ? 3 : 1) * 25.4 / 16;
        pdf.setDrawColor("#969696").setLineWidth(0.15).roundedRect(x, y, format.labelW, format.labelH, radius, radius, "S");
      }
      const index = page * per + slot - options.skip;
      if (index < 0 || index >= count) continue;
      for (const shape of shapes(index)) {
        const sx = x + shape.x, sy = y + shape.y;
        if (shape.kind === "rect") pdf.setFillColor(shape.color).rect(sx, sy, shape.w, shape.h, "F");
        else if (shape.kind === "qr") {
          pdf.setFillColor("#000000");
          shape.data.forEach((row, r) => row.forEach((dark, c) => {
            if (dark) pdf.rect(sx + c * shape.module, sy + r * shape.module, shape.module + 0.02, shape.module + 0.02, "F");
          }));
        } else {
          pdf.setFont(options.font, shape.bold ? "bold" : "normal").setFontSize(1);
          const pt = fitFontPt([shape.text], shape.w, format.labelH, shape.maxPt, t => pdf.getTextWidth(t), shape.minPt);
          pdf.setFontSize(pt).setTextColor(shape.color);
          const scale = Math.min(1, shape.w / Math.max(0.01, pdf.getTextWidth(shape.text)));
          const left = sx + (shape.center ? (shape.w - pdf.getTextWidth(shape.text) * scale) / 2 : 0);
          pdf.text(shape.text, left, sy, { horizontalScale: scale });
        }
      }
    }
  }
  pdf.save(options.outlines ? `avery-${format.id}-test-page.pdf` : filename);
  return pages;
}

export function exportBadgesPdf(options: BadgePdfOptions) {
  return exportOffice(AVERY_5395_FORMAT, options.badges.length, i => badgeShapes(options.badges[i], options),
    options, `avery-5395-name-badges-${options.badges.length}.pdf`);
}
export function exportFolderLabelsPdf(options: FolderLabelPdfOptions) {
  return exportOffice(AVERY_5366_FORMAT, options.labels.length, i => folderShapes(options.labels[i], options),
    options, `avery-5366-file-folder-labels-${options.labels.length}.pdf`);
}
