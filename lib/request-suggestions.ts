import { localizedPath, type SiteRoute } from "@/lib/locale";

type Suggestion = { route: SiteRoute; label: string };

const templates: Array<Suggestion & { matches: RegExp }> = [
  { route: "gingerbreadHouse", label: "Gingerbread house template", matches: /\b(gingerbread house|house template|candy house)s?\b/i },
  { route: "gingerbreadMan", label: "Gingerbread person template", matches: /\bgingerbread (man|men|girl|boy|person|cookie)s?\b/i },
  { route: "stockingPattern", label: "Christmas stocking pattern", matches: /\b(stocking|christmas sock)s?\b/i },
  { route: "treeSkirt", label: "Christmas tree skirt pattern", matches: /\b(tree skirt|christmas skirt)s?\b/i },
  { route: "christmasStencils", label: "Christmas stencils", matches: /\b(snowflake|reindeer|santa|christmas tree(?! skirts?\b)|ornament|candy cane|wreath|snowman|christmas stencil)s?\b/i },
  { route: "raffleTickets", label: "Raffle ticket template", matches: /\b(raffle|ticket)s?\b/i },
  { route: "addressLabels", label: "Address label template", matches: /\b(address labels?|shipping labels?|5160|8160)\b/i },
  { route: "avery5395", label: "Avery 5395 name badges", matches: /\b(name badges?|name tags?|5395)\b/i },
  { route: "avery5366", label: "Avery 5366 folder labels", matches: /\b(file folders?|folder labels?|5366)\b/i },
  { route: "letterStencils", label: "Letter stencils", matches: /\b(letter stencil|alphabet|banner letter)s?\b/i },
  { route: "gridDrawing", label: "Drawing grid maker", matches: /\b(drawing grid|grid maker)s?\b/i },
];

export function matchExistingTemplates(input: string, currentPath?: string): Suggestion[] {
  const query = input.trim();
  if (query.length < 3) return [];
  const path = currentPath?.split(/[?#]/, 1)[0].replace(/\/+$/, "");
  return templates
    .filter(({ route, matches }) => matches.test(query) && localizedPath("en", route) !== path)
    .slice(0, 2)
    .map(({ route, label }) => ({ route, label }));
}
