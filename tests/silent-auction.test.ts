import { describe, expect, it } from "vitest";
import { AUCTION_FREE, AUCTION_MAX, auctionBatch, auctionDefaults, auctionProblem, bidLadder, parseAuctionItems } from "@/lib/silent-auction";
import { auctionPages, drawAuctionPage, sections } from "@/lib/silent-auction-layout";
import { createAuctionPdf } from "@/lib/silent-auction-pdf";

function list(count: number) {
  return parseAuctionItems(Array.from({ length: count }, (_, index) => "Prize " + (index + 1) + ",School,125").join("\n"));
}

describe("silent auction import", () => {
  it("maps reordered spreadsheet columns, blanks and custom numbers", () => {
    const items = parseAuctionItems("\uFEFF#\tTitle\tFMV\tRaise\tStarting Bid\tBIN\tDonor\r\n#509\tTrip\t$1,050\t15\t50\t900\tLake, Inc.\r\n\n\tLunch\t80", 501);
    expect(items).toEqual([
      { number: 509, title: "Trip", donor: "Lake, Inc.", fmv: 1050, startingBid: 50, increment: 15, buyNow: 900, description: "" },
      { number: 502, title: "Lunch", donor: "", fmv: 80, startingBid: 30, increment: 5, buyNow: 0, description: "" },
    ]);
  });
  it("keeps CSV commas, escaped quotes, line breaks and currency cells", () => {
    const items = parseAuctionItems('Item,Donor,Value,Start,Increment,Buy Now,Number,Description\n"Dinner, wine","A ""B""","$1,000",,,1200,21,"Friday\nnight"');
    expect(items[0]).toMatchObject({ title: "Dinner, wine", donor: 'A "B"', number: 21, description: "Friday night", fmv: 1000, startingBid: 350, increment: 50, buyNow: 1200 });
  });
  it("accepts pipe lists without headers or just one title per line", () => {
    expect(parseAuctionItems('Pottery | "Arts | Crafts" | 45 | 20 | 2 | 50')[0]).toMatchObject({ title: "Pottery", donor: "Arts | Crafts", startingBid: 20, increment: 2, buyNow: 50 });
    expect(parseAuctionItems("Bag\n\nHat\nShoes").map(item => item.number)).toEqual([101, 102, 103]);
    expect(parseAuctionItems("  \n")).toEqual([]);
  });
  it.each([[15, 5, 5], [18, 6, 5], [20, 5, 5], [99, 35, 5], [100, 35, 10], [299, 105, 10], [300, 105, 25], [999, 350, 25], [1000, 350, 50]])(
    "suggests a clean starting amount and step for $%i", (value, start, step) => {
      expect(parseAuctionItems("Prize,," + value)[0]).toMatchObject({ startingBid: start, increment: step });
    });
  it("uses starting bid without FMV and formats the bid ladder to cents", () => {
    expect(parseAuctionItems("Item,Start\nPrize,310")[0].increment).toBe(25);
    expect(bidLadder(20, 5, 3)).toEqual(["$20", "$25", "$30"]);
    expect(bidLadder(0.1, 0.1, 3)).toEqual(["$0.10", "$0.20", "$0.30"]);
  });
  it("rejects duplicate IDs, invalid amounts, missing titles and incomplete quotes", () => {
    expect(() => parseAuctionItems("Number,Item\n1,Hat\n1,Scarf")).toThrow(/unique/);
    expect(() => parseAuctionItems("Trip", 1.5)).toThrow(/whole/);
    expect(() => parseAuctionItems("Trip,Donor,-1")).toThrow(/fmv/);
    expect(() => parseAuctionItems("Trip,,,,0")).toThrow(/increment/);
    expect(() => parseAuctionItems(",Shop,60")).toThrow(/title/);
    expect(() => parseAuctionItems('"Trip,Shop,60')).toThrow(/quoted/);
  });
  it("checks printable characters in all items and settings before export", async () => {
    expect(auctionProblem(parseAuctionItems("Café"), auctionDefaults)).toBeNull();
    expect(auctionProblem(list(1), { ...auctionDefaults, rules: "限定" })).toContain("限");
    await expect(createAuctionPdf(parseAuctionItems("Trip,店"), auctionDefaults, "pack")).rejects.toThrow(/店/);
  });
  it("caps every free section at five and allows at most 200 items", () => {
    expect([AUCTION_FREE, AUCTION_MAX]).toEqual([5, 200]);
    const items = list(6);
    const free = auctionBatch(items, false);
    expect(free).toEqual(items.slice(0, 5));
    expect(auctionBatch(items, true)).toEqual(items);
    expect(auctionBatch(list(3), false)).toHaveLength(3);
    expect(auctionPages(free, "pack")).toHaveLength(9);
    expect(auctionProblem(list(200), auctionDefaults)).toBeNull();
    expect(auctionProblem(list(201), auctionDefaults)).toContain("200");
  });
});

describe("auction print layouts", () => {
  it("keeps identical numbers across all four sections including partial last pages", () => {
    const items = list(49);
    const pages = auctionPages(items, "pack");
    expect(pages).toHaveLength(49 + 13 + 3 + 3);
    for (const section of sections) expect(pages.filter(page => page.section === section).flatMap(page => page.items)).toEqual(items);
  });
  it.each([12, 16, 20] as const)("prints %i bid rows and can leave them blank", lineCount => {
    const [page] = auctionPages(list(1), "bid-sheets");
    const { marks } = drawAuctionPage(page, { ...auctionDefaults, lineCount }, 1, 1);
    const printed = marks.filter(mark => mark.kind === "text" && mark.top > 94 && mark.content.startsWith("$"));
    expect(printed).toHaveLength(lineCount);
    const blank = drawAuctionPage(page, { ...auctionDefaults, lineCount, bidder: "phone", prefill: false }, 1, 1);
    expect(blank.marks).toContainEqual(expect.objectContaining({ content: "Phone" }));
    expect(blank.marks.some(mark => mark.kind === "text" && mark.top > 94 && mark.content.startsWith("$"))).toBe(false);
  });
  for (const paper of ["letter", "a4"] as const) {
    const settings = { ...auctionDefaults, paper };
    it("centers each fold and stays within " + paper, () => {
      const pages = auctionPages(list(5), "display-cards");
      const { marks, width, height } = drawAuctionPage(pages[0], settings, 1, 2);
      const folds = marks.filter(mark => mark.kind === "line" && mark.dashed);
      expect(folds).toHaveLength(4);
      expect(folds[3].left).toBeCloseTo(width / 2);
      expect(folds[3].top).toBeCloseTo(12 + (height - 30) * 0.75);
      expect(drawAuctionPage(pages[1], settings, 2, 2).marks.filter(mark => mark.kind === "line" && mark.dashed)).toHaveLength(1);
    });
    it.each([...sections, "pack"] as const)("creates a vector " + paper + " %s PDF", async mode => {
      const pdf = await createAuctionPdf(list(6), settings, mode);
      expect(pdf.getNumberOfPages()).toBe({ "bid-sheets": 6, "display-cards": 2, catalog: 1, tally: 1, pack: 10 }[mode]);
      expect(pdf.internal.pageSize.getWidth()).toBeCloseTo(paper === "letter" ? 215.9 : 210, 1);
      expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(paper === "letter" ? 279.4 : 297, 1);
      const output = pdf.output();
      expect(output.startsWith("%PDF")).toBe(true);
      expect(output).not.toContain("/Subtype /Image");
    });
  }
});
