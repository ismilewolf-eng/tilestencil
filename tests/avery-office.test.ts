import { describe, expect, it } from "vitest";
import { AVERY_5366_FORMAT as folder, AVERY_5395_FORMAT as badge, BADGE_FREE, FOLDER_LABEL_FREE, badgeQrPayload,
  parseBadges, parseFolderLabels, qrMatrix } from "@/lib/avery-office";
import { labelPosition, perSheet, sheetCount } from "@/lib/sheets";

describe.each([[badge, BADGE_FREE, 8], [folder, FOLDER_LABEL_FREE, 30]] as const)("office sheet $0.id", (f, free, per) => {
  it("has symmetric margins and exact pagination, including a partly peeled sheet", () => {
    expect(perSheet(f)).toBe(per);
    expect(free).toBe(per);
    const last = labelPosition(f, per - 1);
    expect(f.pageW - last.x - f.labelW).toBeCloseTo(f.marginLeft, 9);
    expect(f.pageH - last.y - f.labelH).toBeCloseTo(f.marginTop, 9);
    for (let skip = 0; skip < per; skip++) {
      expect(sheetCount(f, per - skip, skip)).toBe(1);
      expect(sheetCount(f, per - skip + 1, skip)).toBe(2);
    }
    expect(labelPosition(f, per)).toEqual(labelPosition(f, 0));
  });
});

it("stacks folder labels without vertical gaps", () => expect(folder.pitchY - folder.labelH).toBe(0));
it("reads tabular, CSV and block badge lists and chooses explicit or fallback QR payloads", () => {
  const [a,b] = parseBadges('Name,Role,Org,QR\n"Lee, Sam",Host,HQ,abc\nJane,Lead,HQ,');
  expect(a.name).toBe("Lee, Sam");
  expect(badgeQrPayload(a)).toBe("abc");
  expect(badgeQrPayload(b)).toBe("Jane | HQ | Lead");
  expect(parseBadges("Name\tRole\nAmy\tHost")[0].role).toBe("Host");
  expect(parseBadges("Amy\nHost\nHQ\nQR: A1\n\nJoe\nhttps://example.org")[1].qr).toBe("https://example.org");
  expect(parseBadges("Amy,Host,HQ")[0].org).toBe("HQ");
});

it.each(["Title\tSubtitle\tColor\nTax\t2026\tyellow", "Title,Subtitle,Color\nTax,2026,orange", "Tax | 2026 | amber"])("parses folder colors", src => {
  expect(parseFolderLabels(src)).toEqual([{ title: "Tax", subtitle: "2026", color: "amber" }]);
});
it("accepts simple folder lists", () => expect(parseFolderLabels("One\nTwo").map(x => x.title)).toEqual(["One", "Two"]));
it("encodes deterministic square QR matrices with all three finder patterns", () => {
  const { data, size } = qrMatrix("checkin/172");
  expect(size).toBeGreaterThanOrEqual(21);
  expect(data).toHaveLength(size);
  expect(data.every(row => row.length === size)).toBe(true);
  expect(qrMatrix("checkin/172").data).toEqual(data);
  for (const [x,y] of [[0,0], [size-7,0], [0,size-7]]) {
    for (let r=0; r<7; r++) for (let c=0; c<7; c++) {
      expect(data[y+r][x+c]).toBe(Math.max(Math.abs(r-3), Math.abs(c-3)) !== 2);
    }
  }
});
