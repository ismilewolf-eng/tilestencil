import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { designFiles, GALLERY_CATEGORIES } from "@/lib/gallery";
import { DESIGN_NOTES } from "@/lib/gallery-notes";

describe("free stencil gallery", () => {
  for (const category of GALLERY_CATEGORIES) {
    it(`${category.id}: every design ships its files, belongs to a group, and is ours or freely licensed`, () => {
      const groups = new Set(category.groups.map((group) => group.id));
      const slugs = new Set<string>();
      for (const design of category.designs) {
        expect(slugs.has(design.slug), design.slug).toBe(false);
        slugs.add(design.slug);
        expect(groups.has(design.group), design.slug).toBe(true);
        for (const file of Object.values(designFiles(design))) {
          expect(existsSync(join(process.cwd(), "public", file)), file).toBe(true);
        }
        if (!design.own) {
          expect(["Public domain", "CC0"]).toContain(design.license);
          expect(design.source).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
        }
      }
    });
  }

  it("provides unique non-empty en/zh notes for christmas, flowers, animals, and shapes while leaving halloween untouched", () => {
    const notedCategories = new Set(["christmas", "flowers", "animals", "shapes"]);
    const enSet = new Set<string>();
    const zhSet = new Set<string>();

    for (const category of GALLERY_CATEGORIES) {
      for (const design of category.designs) {
        const key = `${category.id}-${design.slug}`;
        if (notedCategories.has(category.id)) {
          const note = DESIGN_NOTES[key];
          expect(note, `missing DESIGN_NOTES entry for ${key}`).toBeDefined();
          const en = note.en.trim();
          const zh = note.zh.trim();
          expect(en.length, `empty en note for ${key}`).toBeGreaterThan(0);
          expect(zh.length, `empty zh note for ${key}`).toBeGreaterThan(0);
          expect(enSet.has(en), `duplicate en note: ${en}`).toBe(false);
          expect(zhSet.has(zh), `duplicate zh note: ${zh}`).toBe(false);
          enSet.add(en);
          zhSet.add(zh);
        } else {
          expect(DESIGN_NOTES[key], `unexpected note for ${key}`).toBeUndefined();
        }
      }
    }
  });
});
