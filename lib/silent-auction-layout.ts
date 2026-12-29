import { bidLadder, dollars, type AuctionItem, type AuctionSettings } from "@/lib/silent-auction";
import { estimateWidthAt1pt, PT_MM } from "@/lib/sheets";

export const sections = ["bid-sheets", "display-cards", "catalog", "tally"] as const;
export type Section = typeof sections[number];
export type AuctionMode = Section | "pack";
export const sectionNames = { "bid-sheets": "Bid Sheet", "display-cards": "Display Card", catalog: "Item Catalog", tally: "Checkout Tally" };
const perPage = { "bid-sheets": 1, "display-cards": 4, catalog: 24, tally: 18 };

export function auctionPages(items: AuctionItem[], mode: AuctionMode) {
  return (mode === "pack" ? sections : [mode]).flatMap(section => {
    const capacity = perPage[section];
    return Array.from({ length: Math.ceil(items.length / capacity) }, (_, index) => ({
      section, items: items.slice(index * capacity, (index + 1) * capacity),
    }));
  });
}

export type Mark =
  | { kind: "text"; left: number; top: number; content: string; size: number; bold: boolean; color: string }
  | { kind: "box"; left: number; top: number; width: number; height: number; fill?: string }
  | { kind: "line"; left: number; top: number; right: number; bottom: number; dashed: boolean };

const ink = "#22201b";
const accent = "#a34f2b";
const pale = "#f6f1e8";
export const rule = "#998f80";
export const stroke = 0.23;
const price = (amount: number) => amount ? dollars(amount) : "-";

export function drawAuctionPage(page: { section: Section; items: AuctionItem[] }, settings: AuctionSettings, pageNumber: number, totalPages: number) {
  const { items, section } = page;
  const [width, height] = settings.paper === "letter" ? [215.9, 279.4] : [210, 297];
  const margin = 12;
  const span = width - margin * 2;
  const bottom = height - 18;
  const marks: Mark[] = [];
  function label(left: number, top: number, content: string, maxWidth: number, points = 10, bold = false, color = ink) {
    if (!content) return;
    const measure = (value: string) => estimateWidthAt1pt(value) * (bold ? 1.18 : 1.1);
    const size = Math.max(7, Math.min(points, maxWidth / measure(content)));
    if (size * measure(content) > maxWidth + 0.01) {
      let end = Math.min(content.length, Math.floor(maxWidth / (size * PT_MM * 0.3)));
      while (end > 0 && size * measure(content.slice(0, end) + "...") > maxWidth) end--;
      content = content.slice(0, end) + "...";
    }
    marks.push({ kind: "text", left, top, content, size, bold, color });
  }
  function line(left: number, top: number, right: number, end: number, dashed = false) {
    marks.push({ kind: "line", left, top, right, bottom: end, dashed });
  }
  function box(left: number, top: number, width: number, height: number, fill?: string) {
    marks.push({ kind: "box", left, top, width, height, fill });
  }
  function check(left: number, center: number) { box(left, center - 2, 4, 4); }
  function grid(top: number, end: number, headers: string[], fractions: number[], rows: string[][], tally = false) {
    const rowHeight = (end - top - 9) / (tally ? perPage.tally : section === "catalog" ? perPage.catalog : rows.length);
    const last = top + 9 + rowHeight * rows.length;
    box(margin, top, span, 9, ink);
    box(margin, top + 9, span, last - top - 9);
    rows.forEach((_, index) => {
      const pos = top + 9 + rowHeight * index;
      if (index % 2) box(margin + stroke, pos, span - 2 * stroke, rowHeight - stroke, "#faf8f4");
      if (index) line(margin, pos, margin + span, pos);
    });
    let left = margin;
    headers.forEach((name, col) => {
      const cellWidth = fractions[col] * span / 100;
      label(left + 2, top + 6, name, cellWidth - 4, 9, true, "#ffffff");
      if (col) line(left, top + 9, left, last);
      rows.forEach((row, index) => {
        const center = top + 9 + rowHeight * (index + 0.5);
        if (tally && col >= 4) check(left + cellWidth / 2 - 2, center);
        else label(left + 2, center + 1.2, row[col], cellWidth - 4, 10, col === 0);
      });
      left += cellWidth;
    });
  }

  if (section === "display-cards") {
    const cardWidth = span / 2;
    const cardHeight = (bottom - margin) / 2;
    items.forEach((item, index) => {
      const left = margin + index % 2 * cardWidth;
      const top = margin + Math.floor(index / 2) * cardHeight;
      const fold = top + cardHeight / 2;
      const inside = cardWidth - 10;
      box(left, top, cardWidth, cardHeight);
      line(left, fold, left + cardWidth, fold, true);
      label(left + 5, fold + 10, "Item #" + item.number, inside, 14, true, accent);
      label(left + 5, fold + 22, item.title, inside, 18, true);
      label(left + 5, fold + 30, item.donor && "Donated by " + item.donor, inside, 10);
      line(left + 5, fold + 36, left + cardWidth - 5, fold + 36);
      label(left + 5, fold + 43, "VALUE", inside / 2, 9, true);
      label(left + 5, fold + 52, price(item.fmv), inside / 2, 16, true);
      label(left + cardWidth / 2, fold + 43, "STARTING BID", inside / 2, 9, true);
      label(left + cardWidth / 2, fold + 52, price(item.startingBid), inside / 2, 16, true, accent);
    });
  } else {
    label(margin, 14, settings.organization, span - 55, 10, true, accent);
    label(margin, 24, settings.event || "Silent Auction", span - 55, 19, true);
    box(width - margin - 51, 11, 51, 14, accent);
    label(width - margin - 47, 20, section === "bid-sheets" ? "Item #" + items[0].number : sectionNames[section], 43, 15, true, "#ffffff");
    if (section === "bid-sheets") {
      const item = items[0];
      line(margin, 29, width - margin, 29);
      label(margin, 39, item.title, span, 22, true);
      label(margin, 46, item.donor && "Donated by " + item.donor, span, 11, true);
      label(margin, 52, item.description, span, 10);
      box(margin, 56, span, 18, pale);
      const values = [item.fmv, item.startingBid, item.increment, item.buyNow];
      ["VALUE", "STARTING BID", "MIN INCREMENT", "BUY IT NOW"].forEach((name, index) => {
        const left = margin + span / 4 * index;
        if (index) line(left, 56, left, 74);
        label(left + 3, 62, name, span / 4 - 6, 9, true);
        label(left + 3, 71, price(values[index]), span / 4 - 6, 16, true, accent);
      });
      label(margin, 81, [settings.close && "Bidding closes: " + settings.close, settings.rules].filter(Boolean).join("   |   "), span, 10);
      const ladder = bidLadder(item.startingBid, item.increment, settings.lineCount);
      grid(85, bottom - 17, settings.bidder === "number" ? ["#", "Bidder #", "Name", "Bid ($)"] : ["#", "Name", "Phone", "Bid ($)"],
        settings.bidder === "number" ? [7, 23, 48, 22] : [7, 40, 31, 22],
        ladder.map((amount, index) => [String(index + 1), "", "", settings.prefill ? amount : ""]));
      box(margin, bottom - 13, span, 13, pale);
      label(margin + 3, bottom - 5, "Winner", 20, 10, true);
      line(margin + 21, bottom - 4, width - 87, bottom - 4);
      check(width - 78, bottom - 6.5);
      label(width - 71, bottom - 5, "Paid", 17, 10, true);
      check(width - 51, bottom - 6.5);
      label(width - 44, bottom - 5, "Picked Up", 30, 10, true);
    } else if (section === "catalog") {
      grid(32, bottom, ["Item #", "Item Name", "Donor", "Value", "Start Bid", "Buy Now"], [11, 30, 20, 13, 13, 13],
        items.map(item => [String(item.number), item.title, item.donor, price(item.fmv), price(item.startingBid), price(item.buyNow)]));
    } else {
      grid(32, bottom - 20, ["Item #", "Title", "Winning Bidder # / Name", "Final Bid $", "Paid", "Picked Up"], [10, 23, 28, 17, 9, 13],
        items.map(item => [String(item.number), item.title, "", ""]), true);
      box(margin, bottom - 14, span, 14);
      label(margin + 4, bottom - 5, "Page total  $", 35, 11, true);
      line(margin + 32, bottom - 4, width / 2 - 6, bottom - 4);
      label(width / 2 + 4, bottom - 5, "Grand total  $", 35, 11, true);
      line(width / 2 + 35, bottom - 4, width - margin - 4, bottom - 4);
    }
  }
  label(margin, height - 10, section === "display-cards" ? "Cut solid lines. Fold dashed lines.   |   100% / Actual Size" : sectionNames[section] + "   |   Print at 100% / Actual Size", span - 40, 9);
  label(width - margin - 32, height - 10, "Page " + pageNumber + " of " + totalPages, 32, 9, true);
  return { width, height, marks };
}
