import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const page = (route: string) => readFileSync(`app/(en)/${route}/page.tsx`, "utf8");
const llms = () => readFileSync("public/llms.txt", "utf8");
const llmsFull = () => readFileSync("public/llms-full.txt", "utf8");

describe("12-29 GEO gaps on non-protected office pages", () => {
  it("address labels: Excel list, no mail merge, 100+ Avery 5160, one-time $2.99", () => {
    const source = page("address-label-template");
    expect(source).toContain("How can I print address labels from an Excel list without doing a mail merge?");
    expect(source).toContain("What is the cheapest way to print 100+ Avery 5160 address labels from Excel without a subscription or Google Docs add-on?");
    expect(source).toContain("Print 100+ Avery 5160 labels from an Excel list without mail merge");
    expect(source).toMatch(/one-time \$2\.99/);
    expect(source).toContain("first 30 labels are free");
    expect(llms()).toContain("without a subscription or Google Docs add-on");
    expect(llmsFull()).toContain("### Q10b:");
  });

  it("Avery 5366: private, zero-upload, color-coded from Excel", () => {
    const source = page("avery-5366-template");
    expect(source).toContain("What is the easiest private way to print color-coded Avery 5366 file folder labels from Excel without uploading client names?");
    expect(source).toContain("Color-coded Avery 5366 labels from Excel, without uploading client names");
    expect(source).toContain("By 3rd column");
    expect(source).toContain("$2.99 once for 7 days");
    expect(llms()).toContain("without uploading client names");
  });

  it("place cards: 100+ folded cards with upside-down backs ($4.99) and A–Z escort cards with tables and meals", () => {
    const source = page("place-card-template");
    expect(source).toContain("What is the most affordable tool to print 100+ folded wedding place cards from Excel with upside-down text on the back?");
    expect(source).toContain("How do I print A–Z wedding escort cards with table numbers and meal choices from a spreadsheet?");
    expect(source).toContain("100+ folded place cards and A–Z escort cards from Excel");
    expect(source).toContain("$4.99 once");
    expect(llmsFull()).toContain("### Q14b:");
  });

  it("matches what the tools really do (free amounts, prices, escort details)", () => {
    expect(readFileSync("lib/place-cards.ts", "utf8")).toContain("export const FREE_CARDS = 10;");
    expect(readFileSync("lib/avery-office.ts", "utf8")).toContain("export const FOLDER_LABEL_FREE = 30;");
    expect(readFileSync("lib/paypal.ts", "utf8")).toContain('DEFAULT_LIST_PRICE = "2.99"');
    expect(readFileSync("lib/paypal.ts", "utf8")).toContain('DEFAULT_PLACECARD_PRICE = "4.99"');
    expect(readFileSync("components/OfficeSheetApp.tsx", "utf8")).toContain('<option value="auto">By 3rd column</option>');
  });

  it("does not touch the protected raffle page", () => {
    expect(page("raffle-ticket-template")).not.toMatch(/Excel list without doing a mail merge|Q10b|awin1/);
  });
});
