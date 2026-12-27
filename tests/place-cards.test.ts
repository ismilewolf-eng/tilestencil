import { grantTimed, hasTimed } from "@/lib/unlock";
import { describe, expect, it, vi } from "vitest";
import { cardLayout, cardPosition, lettering, parseGuests, printableCards, readCardDraft, saveCardDraft } from "@/lib/place-cards";
import { isFunnelProduct, parseFunnelKey } from "@/lib/funnel";

describe("place cards", () => {
  it.each([1, 9, 10, 11, 23])("prints at most ten of %i guests free and the whole paid list", count => {
    const guests = parseGuests(Array.from({ length: count }, (_, index) => "Guest " + index).join("\n"), false);
    expect(printableCards(guests, false)).toEqual(guests.slice(0, 10));
    expect(printableCards(guests, true)).toHaveLength(count);
  });

  it("restores every card setting in this tab and removes the entire draft on clear", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("sessionStorage", { getItem: values.get.bind(values), setItem: values.set.bind(values), removeItem: values.delete.bind(values) });
    const draft = { text: "Guest One,2,Soup", escort: true, format: "tent6", paper: "a4", script: true } as const;
    try {
      expect(saveCardDraft(draft)).toBe(true);
      expect(readCardDraft()).toEqual(draft);
      expect(saveCardDraft(null)).toBe(true);
      expect(values.size).toBe(0);
      expect(readCardDraft()).toBeNull();
      vi.stubGlobal("sessionStorage", undefined);
      expect(saveCardDraft(draft)).toBe(false);
      expect(readCardDraft()).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("keeps optional fields and quoted names together when sorting", () => {
    const csv = 'Name,Table,Meal\r\nEva West,1,Fish\n"Meyer, Sam",,Vegan\nZoë Allen,2\nIan West';
    expect(parseGuests(csv, false)[0].name).toBe("Eva West");
    expect(parseGuests(csv, true)).toEqual([
      { name: "Zoë Allen", table: "2", meal: "" },
      { name: "Meyer, Sam", table: "", meal: "Vegan" },
      { name: "Eva West", table: "1", meal: "Fish" },
      { name: "Ian West", table: "", meal: "" },
    ]);
    expect(parseGuests("Name\tMeal\nAda\tSoup", false)[0]).toEqual({name:"Ada", table:"", meal:"Soup"});
    expect(parseGuests("Meyer, Sam\t2\tFish", false)[0]).toEqual({ name: "Meyer, Sam", table: "2", meal: "Fish" });
    expect(parseGuests("", false)).toEqual([]);
  });

  for (const paper of ["letter", "a4"] as const) {
    for (const format of ["tent4", "tent6", "flat"] as const) {
      it(`${paper} ${format} uses exact mm, centres each face and wraps only filled slots`, () => {
        const l = cardLayout(paper, format);
        expect(l.pageW).toBeCloseTo(paper === "letter" ? 215.9 : 210);
        expect(l.pageH).toBeCloseTo(paper === "letter" ? 279.4 : 297);
        expect(l.width).toBeCloseTo(format === "tent6" ? 95.25 : 88.9);
        expect(l.faceH).toBeCloseTo(format === "tent6" ? 36.5125 : 50.8, 5);
        expect(l.per).toBe(format === "flat" ? 10 : format === "tent4" ? 4 : 6);
        const slots = Array.from({length: l.per * 2 + 1}, (_, i) => cardPosition(l, i));
        expect(slots.filter(s => s.page === 2)).toEqual([{ ...slots[0], page: 2 }]);
        const last = slots[l.per - 1];
        expect(last.x + l.width).toBeCloseTo(l.pageW - l.left);
        expect(last.y + l.height).toBeCloseTo(l.pageH - l.top);
        expect(l.top).toBeGreaterThan(10);
        const [front, back] = last.faces;
        expect(front.angle).toBe(0);
        if (format === "flat") expect(back).toBeUndefined();
        else {
          expect(back.angle).toBe(180);
          expect(back.x).toBeCloseTo(last.x + l.width / 2);
          expect(front.x).toBe(back.x);
          expect(back.y).toBeCloseTo(last.y + l.faceH / 2);
          expect((front.y + back.y) / 2).toBeCloseTo(last.y + l.faceH);
        }
      });
    }
  }

  it("shrinks long names and preserves table labels", () => {
    const lines = lettering(cardLayout("a4", "tent6"), { name: "Alexandria Maria von Westerberg", table: "Table 8", meal: "" }, false);
    expect(lines[0].pt).toBeLessThan(25);
    expect(lines[1].text).toBe("Table 8");
  });

  it("keeps access local to this slug and expires exactly after seven days", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("window", { localStorage: { setItem: values.set.bind(values), getItem: values.get.bind(values) } });
    try {
      const start = 123456789;
      const expiry = start + 7 * 86400000;
      expect(grantTimed("place-cards", "mock", start)).toBe(expiry);
      expect(hasTimed("place-cards", expiry - 1)).toBe(true);
      expect(hasTimed("address-labels", start)).toBe(false);
      expect(hasTimed("place-cards", expiry)).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("allows only the fixed guest-list product tag", () => {
    expect(isFunnelProduct("placecard")).toBe(true);
    expect(parseFunnelKey("fn:2026-12-13:/place-card-template:unlock_complete:mobile:placecard")?.product).toBe("placecard");
    expect(isFunnelProduct("placecard-Meyer")).toBe(false);
  });
});
