import { auctionProblem, type AuctionItem, type AuctionSettings } from "@/lib/silent-auction";
import { auctionPages, drawAuctionPage, rule, stroke, type AuctionMode } from "@/lib/silent-auction-layout";

export async function createAuctionPdf(items: AuctionItem[], settings: AuctionSettings, mode: AuctionMode) {
  const problem = auctionProblem(items, settings);
  if (problem) throw new Error(problem);
  const { jsPDF } = await import("jspdf");
  const pages = auctionPages(items, mode);
  const pdf = new jsPDF({ unit: "mm", format: settings.paper, compress: true, putOnlyUsedFonts: true });
  pages.forEach((page, index) => {
    if (index) pdf.addPage();
    pdf.setDrawColor(rule).setLineWidth(stroke);
    const { marks } = drawAuctionPage(page, settings, index + 1, pages.length);
    for (const mark of marks) {
      if (mark.kind === "box") {
        if (mark.fill) pdf.setFillColor(mark.fill);
        pdf.rect(mark.left, mark.top, mark.width, mark.height, mark.fill ? "F" : "S");
      } else if (mark.kind === "line") {
        if (mark.dashed) pdf.setLineDashPattern([2, 1.5], 0);
        pdf.line(mark.left, mark.top, mark.right, mark.bottom);
        if (mark.dashed) pdf.setLineDashPattern([], 0);
      } else {
        pdf.setFont("helvetica", mark.bold ? "bold" : "normal").setFontSize(mark.size).setTextColor(mark.color);
        pdf.text(mark.content, mark.left, mark.top);
      }
    }
  });
  return pdf;
}

export async function exportAuctionPdf(items: AuctionItem[], settings: AuctionSettings, mode: AuctionMode) {
  const pdf = await createAuctionPdf(items, settings, mode);
  pdf.save("silent-auction-" + mode + ".pdf");
  return pdf.getNumberOfPages();
}
