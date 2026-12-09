import { expect, it } from "vitest";
import { pickChristmasOffer } from "@/lib/christmas-offer";

const stocking = { hasSheetItem: true, sheetOffered: true, sheetOwned: false, hasSvgItem: true, svgOwned: false, packOffered: true };
it.each([
  ["multi-page stocking", {}, "sheet", "pack"],
  ["single-page stocking", {hasSheetItem:false}, "svg", "pack"],
  ["gingerbread", {hasSheetItem:false, sheetOffered:false}, "svg", "pack"],
  ["tree skirt", {hasSheetItem:false, hasSvgItem:false}, "pack", null],
  ["sheet purchased", {sheetOwned:true}, "svg", "pack"],
  ["both purchased", {sheetOwned:true, svgOwned:true}, "pack", null],
  ["sheet unavailable", {sheetOffered:false}, "svg", "pack"],
  ["pack unavailable", {sheetOffered:false, packOffered:false}, "svg", null],
  ["nothing available", {hasSheetItem:false, hasSvgItem:false, packOffered:false}, null, null],
] as const)("%s", (_, changes, primary, secondary) => {
  expect(pickChristmasOffer({...stocking, ...changes})).toEqual({primary, secondary});
});
