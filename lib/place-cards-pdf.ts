import { cardLayout, cardPosition, lettering, type Format, type Guest, type Paper } from "./place-cards";
import type { jsPDF } from "jspdf";

async function embedScript(pdf: jsPDF) {
  const response = await fetch("/fonts/great-vibes/GreatVibes-Regular.ttf");
  if (!response.ok) throw new Error("font");
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  pdf.addFileToVFS("GreatVibes.ttf", btoa(binary));
  pdf.addFont("GreatVibes.ttf", "GreatVibes", "normal");
}

export async function exportPlaceCards(guests: Guest[], paper: Paper, format: Format, script: boolean) {
  const { jsPDF } = await import("jspdf");
  const l = cardLayout(paper, format);
  const pages = Math.ceil(guests.length / l.per);
  const pdf = new jsPDF({ unit: "mm", format: [l.pageW, l.pageH], orientation: "portrait", compress: true, putOnlyUsedFonts: true });
  if (script) await embedScript(pdf);
  const font = (name: boolean) => name ? (script ? "GreatVibes" : "times") : "helvetica";
  for (const [i, guest] of guests.entries()) {
    const { x, y, page, faces } = cardPosition(l, i);
    if (i % l.per === 0) {
      if (i) pdf.addPage([l.pageW, l.pageH], "portrait");
      pdf.setFont("helvetica", "bold").setFontSize(10).setTextColor(34, 32, 27);
      const instruction = l.folded ? "Cut solid lines  /  Fold dashed lines" : "Cut solid lines";
      pdf.text(`100% / Actual Size     •     ${instruction}     •     Page ${page + 1} of ${pages}`,
        l.pageW / 2, l.pageH - 6, { align: "center" });
    }
    pdf.setDrawColor(140, 135, 125).setLineWidth(0.18).rect(x, y, l.width, l.height);
    if (l.folded) {
      pdf.setLineDashPattern([2, 1.5], 0);
      pdf.line(x, y + l.faceH, x + l.width, y + l.faceH);
      pdf.setLineDashPattern([], 0);
    }
    const lines = lettering(l, guest, script, (text, name) =>
      pdf.setFont(font(name), "normal").setFontSize(1).getTextWidth(text));
    for (const face of faces) {
      const sign = face.angle ? -1 : 1;
      for (const line of lines) {
        if (line.pt < 5) throw new Error("too long");
        pdf.setFont(font(line.name), "normal").setFontSize(line.pt);
        pdf.setTextColor(line.name ? "#22201b" : "#704027");
        // jsPDF rotates about the left baseline anchor, so invert both offsets.
        pdf.text(line.text, face.x - sign * pdf.getTextWidth(line.text) / 2,
          face.y + sign * line.baseline, { angle: face.angle });
      }
    }
  }
  pdf.save(`place-cards-${guests.length}.pdf`);
}
