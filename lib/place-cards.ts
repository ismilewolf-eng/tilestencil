import { estimateWidthAt1pt, fitFontPt, parseCsv, PT_MM } from "./sheets";

export const FREE_CARDS = 10;
export type Paper = "letter" | "a4";
export type Format = "tent4" | "tent6" | "flat";
export type Guest = { name: string; table: string; meal: string };
export type CardDraft = { text: string; escort: boolean; format: Format; paper: Paper; script: boolean };
const draftKey = "tilestencil:place-cards:draft";

export function saveCardDraft(draft: CardDraft | null) {
  try {
    if (draft) sessionStorage.setItem(draftKey, JSON.stringify(draft));
    else sessionStorage.removeItem(draftKey);
    return true;
  } catch {
    try { sessionStorage.removeItem(draftKey); } catch {}
    return false;
  }
}

export function readCardDraft(): CardDraft | null {
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey) ?? "null");
    if (typeof draft?.text === "string" && typeof draft.escort === "boolean" && typeof draft.script === "boolean" &&
        ["tent4", "tent6", "flat"].includes(draft.format) && ["letter", "a4"].includes(draft.paper)) return draft;
  } catch {}
  return null;
}

export function printableCards(guests: Guest[], unlocked: boolean) {
  return unlocked ? guests : guests.slice(0, FREE_CARDS);
}

const surname = (name: string) => name.includes(",") ? name.split(",")[0].trim() : name.split(" ").at(-1)!;

export function parseGuests(text: string, sortBySurname: boolean): Guest[] {
  // Preserve commas inside a pasted spreadsheet cell (e.g. "Smith, Ana").
  const records = text.includes("\t") ? text.split(/\r\n?|\n/).filter(line => line.trim()).map(line => line.split("\t")) : parseCsv(text);
  const rows = records.map(row => row.map(cell => cell.trim().replace(/\s+/g, " ").normalize()));
  const header = rows[0];
  const hasHeader = /^(full name|guest name|name|guest)$/i.test(header?.[0] ?? "");
  const mealOnly = hasHeader && /^(meal|meal choice|food)$/i.test(header[1]);
  const guests = rows.slice(hasHeader ? 1 : 0).map(([name, second = "", third = ""]) =>
    ({ name, table: mealOnly ? "" : second, meal: mealOnly ? second : third }));
  if (sortBySurname) {
    const collator = new Intl.Collator("en", { sensitivity: "base" });
    guests.sort((a, b) => collator.compare(surname(a.name), surname(b.name)) || collator.compare(a.name, b.name));
  }
  return guests;
}

const inch = 25.4;
export function cardLayout(paper: Paper, format: Format) {
  const [pageW, pageH] = paper === "letter" ? [8.5 * inch, 11 * inch] : [210, 297];
  const folded = format !== "flat";
  const rows = format === "flat" ? 5 : format === "tent4" ? 2 : 3;
  const width = (format === "tent6" ? 3.75 : 3.5) * inch;
  const faceH = (format === "tent6" ? 1 + 7 / 16 : 2) * inch;
  const height = folded ? faceH * 2 : faceH;
  const per = rows * 2;
  return { pageW, pageH, width, faceH, height, folded, per,
    left: (pageW - 2 * width) / 2, top: (pageH - rows * height) / 2 };
}

type Layout = ReturnType<typeof cardLayout>;
export function cardPosition(l: Layout, index: number) {
  const slot = index % l.per;
  const x = l.left + slot % 2 * l.width;
  const y = l.top + Math.floor(slot / 2) * l.height;
  const mid = x + l.width / 2;
  const faces = [{ x: mid, y: y + l.height - l.faceH / 2, angle: 0 }];
  if (l.folded) faces.push({ x: mid, y: y + l.faceH / 2, angle: 180 });
  return { page: Math.floor(index / l.per), x, y, faces };
}

// Relative to the centre of a finished face. Rotate the entire composition at the fold.
export function lettering(l: Layout, guest: Guest, script: boolean,
  measure: (text: string, name: boolean) => number = estimateWidthAt1pt) {
  const table = guest.table && (/^table\b/i.test(guest.table) ? guest.table : "Table " + guest.table);
  const detail = [table, guest.meal].filter(Boolean).join("   ·   ");
  const lines = [{ text: guest.name, name: true, max: script ? 32 : 25, offset: detail ? -4 : 0 }];
  if (detail) lines.push({ text: detail, name: false, max: 11, offset: 8 });
  return lines.map(({ text, name, max, offset }) => {
    const pt = fitFontPt([text], l.width - 11, name ? 16 : 6, max, t => measure(t, name), 0);
    return { text, name, pt, baseline: offset + pt * PT_MM * 0.31 };
  });
}
