import { unprintable } from "@/lib/sheets";

export const AUCTION_FREE = 5;
export const AUCTION_MAX = 200;

export interface AuctionItem {
  number: number;
  title: string;
  donor: string;
  description: string;
  fmv: number;
  startingBid: number;
  increment: number;
  buyNow: number;
}

export interface AuctionSettings {
  event: string;
  organization: string;
  close: string;
  rules: string;
  paper: "letter" | "a4";
  lineCount: 12 | 16 | 20;
  bidder: "number" | "phone";
  prefill: boolean;
}

export const auctionDefaults: AuctionSettings = {
  event: "Spring Benefit Auction", organization: "Riverside School PTA",
  close: "8:00 PM", rules: "Highest valid bid wins. Please write clearly.",
  paper: "letter", lineCount: 16, bidder: "number", prefill: true,
};

const headers: Record<string, keyof AuctionItem> = {
  item: "title", title: "title", "item name": "title", "item title": "title", donor: "donor",
  value: "fmv", fmv: "fmv", "fair market value": "fmv", start: "startingBid", "starting bid": "startingBid",
  increment: "increment", raise: "increment", "min increment": "increment", "minimum raise": "increment",
  "buy now": "buyNow", "buy it now": "buyNow", bin: "buyNow", number: "number", "#": "number",
  "item #": "number", "item number": "number", description: "description",
};
const defaultColumns: (keyof AuctionItem)[] = ["title", "donor", "fmv", "startingBid", "increment", "buyNow", "number", "description"];

function readRows(raw: string) {
  const source = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const first = source.split("\n").find(line => line.trim())?.replace(/"(?:[^"]|"")*"/g, "") ?? "";
  const separator = first.includes("\t") ? "\t" : first.includes("|") ? "|" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let quoted = false;
  let cell = "";
  for (let pos = 0; pos <= source.length; pos++) {
    const char = source[pos] ?? "\n";
    if (char === '"' && (quoted || !cell.trim())) {
      if (quoted && source[pos + 1] === '"') {
        cell += '"';
        pos++;
      } else quoted = !quoted;
    } else if (!quoted && (char === separator || char === "\n")) {
      row.push(cell.trim().replace(/\s+/g, " "));
      cell = "";
      if (char === "\n") {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else cell += char;
  }
  if (quoted) throw new Error("Close the quoted field in your list or paste the rows again.");
  return rows;
}

function openingBid(value: number) {
  if (!value) return 0;
  const unit = value < 20 ? 1 : 5;
  return Math.max(value >= 15 ? 5 : 1, Math.round(value * 35 / (100 * unit)) * unit);
}

export function parseAuctionItems(raw: string, startNumber = 101): AuctionItem[] {
  if (!Number.isSafeInteger(startNumber) || startNumber < 1 || startNumber > 999999) {
    throw new Error("Enter a whole first item number from 1 to 999999.");
  }
  const rows = readRows(raw);
  if (!rows.length) return [];
  const keys = rows[0].map(label => headers[label.toLowerCase()]);
  const hasHeader = keys.includes("title") && (keys.length === 1 || keys.filter(Boolean).length > 1);
  const columns = hasHeader ? keys : defaultColumns;
  if (hasHeader) rows.shift();
  const used = new Set<number>();
  return rows.map((row, index) => {
    const where = "Row " + (index + (hasHeader ? 2 : 1)) + ": ";
    if (row.length > columns.length) throw new Error(where + "too many columns. Put quotes around values containing commas.");
    const field = (key: keyof AuctionItem) => row[columns.indexOf(key)] ?? "";
    function amount(key: "fmv" | "startingBid" | "increment" | "buyNow") {
      const rawAmount = field(key);
      if (!rawAmount) return undefined;
      const token = rawAmount.replace(/^\$\s*/, "");
      const value = Number(token.replaceAll(",", ""));
      if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(token) || value > 99999999 || (key === "increment" && !value)) {
        throw new Error(where + "check " + key + ". Use a positive dollar amount or leave it blank.");
      }
      return value;
    }
    const title = field("title");
    if (!title) throw new Error(where + "add an item title.");
    const number = field("number") ? Number(field("number").replace(/^#/, "")) : startNumber + index;
    if (!Number.isInteger(number) || number < 1 || number > 9999999 || used.has(number)) {
      throw new Error(where + "use a unique whole item number from 1 to 9999999.");
    }
    used.add(number);
    const fmv = amount("fmv") ?? 0;
    const startingBid = amount("startingBid") ?? openingBid(fmv);
    const basis = fmv || startingBid;
    const increment = amount("increment") ?? (basis < 100 ? 5 : basis < 300 ? 10 : basis < 1000 ? 25 : 50);
    return { number, title, donor: field("donor"), description: field("description"), fmv, startingBid, increment, buyNow: amount("buyNow") ?? 0 };
  });
}

export function dollars(value: number) {
  return "$" + (Number.isInteger(value) ? String(value) : value.toFixed(2));
}

export function bidLadder(startingBid: number, increment: number, lineCount: number) {
  const startCents = Math.round(startingBid * 100);
  const stepCents = Math.round(increment * 100);
  return Array.from({ length: lineCount }, (_, index) => dollars((startCents + index * stepCents) / 100));
}

export function auctionProblem(items: AuctionItem[], settings: AuctionSettings) {
  if (!items.length) return "Paste at least one item or use the sample list.";
  if (items.length > AUCTION_MAX) return "Split your list into batches of up to " + AUCTION_MAX + " items.";
  const bad = unprintable([[settings.event, settings.organization, settings.close, settings.rules],
    ...items.map(item => [item.title, item.donor, item.description])]);
  if (bad.length) return "Replace these characters before printing: " + bad.slice(0, 12).join(" ");
  return null;
}

export function auctionBatch(items: AuctionItem[], unlimited: boolean) {
  return unlimited ? items : items.slice(0, AUCTION_FREE);
}
