import { encode } from "uqr";
import { parseCsv, type LabelFormat } from "@/lib/sheets";

const IN = 25.4;
const letter = { paper: "letter", pageW: 8.5 * IN, pageH: 11 * IN, cols: 2 } as const;
export const AVERY_5395_FORMAT = {
  ...letter, id: "5395", name: "Name badges", rows: 4, labelW: 3.375 * IN, labelH: 7 / 3 * IN,
  marginLeft: 11 / 16 * IN, marginTop: 7 / 12 * IN, pitchX: 3.75 * IN, pitchY: 2.5 * IN,
  fits: "Avery 5395, 8395, 25395, 42395, 45395, 48395, 85395, 88395",
} satisfies LabelFormat;
export const AVERY_5366_FORMAT = {
  ...letter, id: "5366", name: "File folder labels", rows: 15, labelW: 3.4375 * IN, labelH: 2 / 3 * IN,
  marginLeft: 17 / 32 * IN, marginTop: IN / 2, pitchX: 4 * IN, pitchY: 2 / 3 * IN,
  fits: "Avery 5366, 5066, 8366, 48366",
} satisfies LabelFormat;
export const BADGE_FREE = 8;
export const BADGE_MAX = 2000;
export const FOLDER_LABEL_FREE = 30;
export const FOLDER_LABEL_MAX = 3000;

export interface BadgeEntry { name: string; role: string; org: string; qr: string }
export const FOLDER_STRIPE_HEX = {
  blue: { label: "Blue", hex: "#1d4ed8", rgb: [29, 78, 216] },
  red: { label: "Red", hex: "#b91c1c", rgb: [185, 28, 28] },
  green: { label: "Green", hex: "#15803d", rgb: [21, 128, 61] },
  amber: { label: "Amber", hex: "#b45309", rgb: [180, 83, 9] },
  purple: { label: "Purple", hex: "#6d28d9", rgb: [109, 40, 217] },
  slate: { label: "Slate", hex: "#475569", rgb: [71, 85, 105] },
} as const;
export type FolderStripeColor = "none" | keyof typeof FOLDER_STRIPE_HEX;
export interface FolderLabelEntry { title: string; subtitle: string; color?: FolderStripeColor }

function officeRows(text: string, header: RegExp): string[][] {
  const src = text.replace(/\r\n?/g, "\n").replace(/^\uFEFF/, "").replace(/^\n+|\n+$/g, "");
  const lines = src.split("\n").filter(line => line.trim());
  let rows: string[][];
  if (src.includes("\t")) rows = lines.map(line => line.split("\t"));
  else if (src.includes("|")) rows = lines.map(line => line.split("|"));
  else if (src.includes(",")) rows = parseCsv(src);
  else rows = /\n *\n/.test(src) ? src.split(/\n *\n+/).map(block => block.split("\n")) : lines.map(line => [line]);
  rows = rows.map(row => row.map(cell => cell.trim())).filter(row => row[0]);
  if (rows.length > 1 && rows[0].every(cell => !/\d/.test(cell)) && header.test(rows[0][0])) rows.shift();
  return rows;
}

export function parseBadges(text: string): BadgeEntry[] {
  return officeRows(text, /^(full\s*name|name|attendee|guest)( name)?$/i).map(([name, ...cells]) => {
    const qrIndex = cells.findIndex(value => /^(QR:|https?:\/\/)/i.test(value));
    const qr = qrIndex >= 0 ? cells.splice(qrIndex, 1)[0] : cells[2] || "";
    return { name, role: cells[0] || "", org: cells[1] || "", qr: qr.replace(/^QR:\s*/i, "") };
  });
}

export function badgeQrPayload(entry: BadgeEntry, _eventTitle = "") {
  return entry.qr || [entry.name, entry.org, entry.role].filter(Boolean).join(" | ");
}

export function qrMatrix(payload: string) {
  return encode(Array.from(payload).slice(0, 200).join(""), { ecc: "M", border: 0 });
}

export function parseFolderLabels(text: string): FolderLabelEntry[] {
  return officeRows(text, /^(folder( title)?|file|label|tab|title|matter|case|client|name)$/i).map(([title, subtitle = "", raw = ""]) => {
    const alias: Record<string, string> = { yellow: "amber", orange: "amber", grey: "slate", gray: "slate" };
    const color = alias[raw.toLowerCase()] ?? raw.toLowerCase();
    return { title, subtitle, color: Object.hasOwn(FOLDER_STRIPE_HEX, color) ? color as FolderStripeColor : "none" };
  });
}

export const BADGE_ACCENTS = { none: "", navy: "#193456", forest: "#245440", burgundy: "#793246", slate: "#475569" };
export interface BadgeStyle { eventBanner: string; accentColor: keyof typeof BADGE_ACCENTS; showQr: boolean; align: "center" | "left" }
export interface FolderStyle { stripeMode: FolderStripeColor | "auto"; allCaps: boolean; boldTitle: boolean }
export type Shape =
  | { kind: "rect"; x: number; y: number; w: number; h: number; color: string }
  | { kind: "text"; x: number; y: number; w: number; text: string; maxPt: number; minPt: number; bold: boolean; color: string; center: boolean }
  | { kind: "qr"; x: number; y: number; module: number; data: boolean[][] };

export function badgeShapes(entry: BadgeEntry, style: BadgeStyle): Shape[] {
  const { labelW: w, labelH: h } = AVERY_5395_FORMAT;
  const shapes: Shape[] = [];
  const banner = !!style.eventBanner || style.accentColor !== "none";
  const color = BADGE_ACCENTS[style.accentColor];
  if (color) shapes.push({ kind: "rect", x: 0, y: 0, w, h: 8.5, color });
  else if (banner) shapes.push({ kind: "rect", x: 4.5, y: 8.3, w: w - 9, h: 0.2, color: "#777777" });
  if (style.eventBanner) shapes.push({ kind: "text", text: style.eventBanner, x: 4.5, y: 5.8, w: w - 9,
    maxPt: 11, minPt: 7, color: color ? "#ffffff" : "#555555", bold: true, center: false });
  const middle = (h + (banner ? 8.5 : 0)) / 2;
  if (style.showQr) {
    const qr = qrMatrix(badgeQrPayload(entry));
    const mod = Math.min(20 / qr.size, 24 / (qr.size + 8));
    shapes.push({ kind: "qr", module: mod, data: qr.data, x: w - 16.5 - mod * qr.size / 2, y: middle - mod * qr.size / 2 });
  }
  const width = w - 9 - (style.showQr ? 27.5 : 0);
  const lines = [entry.name, entry.role, entry.org];
  let y = middle - (lines.filter(Boolean).length - 1) * 3.8 + 2;
  lines.forEach((text, i) => {
    if (!text) return;
    shapes.push({ kind: "text", x: 4.5, y, w: width, text, maxPt: [22,12,11][i], minPt: [10,8,7.5][i],
      bold: i === 0, color: i === 2 ? "#555555" : "#151515", center: !style.showQr && style.align === "center" });
    y += 7.6;
  });
  return shapes;
}

export function folderShapes(entry: FolderLabelEntry, style: FolderStyle): Shape[] {
  const { labelW: w, labelH: h } = AVERY_5366_FORMAT;
  const shapes: Shape[] = [];
  const stripe = style.stripeMode === "auto" ? entry.color : style.stripeMode;
  const x = stripe && stripe !== "none" ? 8 : 3.2;
  if (stripe && stripe !== "none") shapes.push({ kind: "rect", x: 0.6, y: 0.6, w: 5, h: h - 1.2, color: FOLDER_STRIPE_HEX[stripe].hex });
  shapes.push({ kind: "text", text: style.allCaps ? entry.title.toUpperCase() : entry.title, x, y: entry.subtitle ? 7.6 : h / 2 + 1.4,
    w: w - x - 3.2, color: "#111111", bold: style.boldTitle, center: false, minPt: 7, maxPt: entry.subtitle ? 10.5 : 12.5 });
  if (entry.subtitle) shapes.push({ kind: "text", text: entry.subtitle, x, y: 12.2, w: w - x - 3.2,
    color: "#555555", bold: false, center: false, minPt: 6, maxPt: 8 });
  return shapes;
}
