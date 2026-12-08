import { describe, expect, it } from "vitest";
import { matchExistingTemplates } from "@/lib/request-suggestions";

describe("template suggestions", () => {
  it.each([
    [" Candy House ", "gingerbreadHouse"], ["gingerbread girl", "gingerbreadMan"],
    ["Christmas socks", "stockingPattern"], ["Christmas tree skirt", "treeSkirt"],
    ["candy cane", "christmasStencils"], ["tickets", "raffleTickets"],
    ["Avery 8160", "addressLabels"], ["name tags", "avery5395"], ["5366", "avery5366"],
    ["banner letters", "letterStencils"], ["grid maker", "gridDrawing"],
  ])("matches %s", (input, route) => {
    expect(matchExistingTemplates(input)).toEqual([{ route, label: expect.any(String) }]);
  });
  it("ignores short input, unrelated words and the current template", () => {
    for (const input of ["", "  ab  ", "ticketing", "gingerbread house with gridded windows"]) {
      expect(matchExistingTemplates(input, "/gingerbread-house-template/")).toEqual([]);
    }
  });
  it("limits links after excluding the current page", () => {
    const routes = matchExistingTemplates("gingerbread house, raffle tickets, snowflakes and stockings", "/gingerbread-house-template");
    expect(routes.map(item => item.route)).toEqual(["stockingPattern", "christmasStencils"]);
  });
});
