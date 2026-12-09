import type { Product } from "@/lib/waffo";

export interface ChristmasOfferInput {
  hasSheetItem: boolean; sheetOffered: boolean; sheetOwned: boolean; // sheetOffered = Boolean(config.sheet)
  hasSvgItem: boolean; svgOwned: boolean;
  packOffered: boolean;                                              // = Boolean(config.pack)
}
export interface ChristmasOfferChoice { primary: Product | null; secondary: "pack" | null }

/** 默认先推 $1.99 单件（sheet 优先，其次 svg）；$4.99 圣诞包排第二。没有单件可卖时才把圣诞包放主位。 */
export function pickChristmasOffer(i: ChristmasOfferInput): ChristmasOfferChoice {
  const single: Product | null = i.hasSheetItem && i.sheetOffered && !i.sheetOwned ? "sheet"
    : i.hasSvgItem && !i.svgOwned ? "svg" : null;
  if (single) return { primary: single, secondary: i.packOffered ? "pack" : null };
  return { primary: i.packOffered ? "pack" : null, secondary: null };
}
