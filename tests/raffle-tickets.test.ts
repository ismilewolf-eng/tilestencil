import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TICKET_COUNT_PRESETS } from "@/components/RaffleTicketApp";
import { localizedPath } from "@/lib/locale";
import { CITED_ROUTES } from "@/lib/site";
import { TICKET_FREE, ticketProblem } from "@/lib/sheets";

const ROOT = process.cwd();

describe("raffle ticket template optimization", () => {
  it("exposes 100 (Free), 250, 500, and 1,000 quick presets within valid bounds", () => {
    expect(TICKET_COUNT_PRESETS).toEqual([
      { count: 100, label: "100 (Free)" },
      { count: 250, label: "250" },
      { count: 500, label: "500" },
      { count: 1000, label: "1,000" },
    ]);
    expect(TICKET_FREE).toBe(100);
    for (const preset of TICKET_COUNT_PRESETS) {
      expect(ticketProblem({ start: 1, count: preset.count })).toBeNull();
    }

    const appSource = readFileSync(join(ROOT, "components", "RaffleTicketApp.tsx"), "utf8");
    expect(appSource).toContain("TICKET_COUNT_PRESETS.map");
    expect(appSource).toContain('type="number"');
    expect(appSource).toContain("1–{TICKET_FREE} free");
    expect(appSource).not.toContain("<UpdatedNote");
  });

  it("keeps raffleTickets in CITED_ROUTES and adds comparison table and long-tail FAQ wording", () => {
    expect(CITED_ROUTES.has("raffleTickets")).toBe(true);
    expect(localizedPath("en", "raffleTickets")).toBe("/raffle-ticket-template");

    const pageSource = readFileSync(join(ROOT, "app", "(en)", "raffle-ticket-template", "page.tsx"), "utf8");
    const quickAnswerEnd = pageSource.indexOf("</QuickAnswer>");
    const compareStart = pageSource.indexOf("TileStencil Auto-Numbered PDF");
    expect(quickAnswerEnd).toBeGreaterThan(-1);
    expect(compareStart).toBeGreaterThan(quickAnswerEnd);

    expect(pageSource).toContain("Word / Mail Merge");
    expect(pageSource).toContain("Canva Blank Templates");
    expect(pageSource.toLowerCase()).toContain("with numbers pdf");
    expect(pageSource.toLowerCase()).toContain("name and phone number stub");
    expect(pageSource).toContain("without Word mail merge");
    expect(pageSource).toContain("1-100 free");
    expect(pageSource).not.toContain("<UpdatedNote");
  });

  it("adds internal links to /raffle-ticket-template from homepage, banner guide, stocking pattern, and Christmas gallery", () => {
    const tileApp = readFileSync(join(ROOT, "components", "TileStencilApp.tsx"), "utf8");
    expect(tileApp).toContain('route: "raffleTickets"');
    expect(tileApp).toContain("Numbered raffle ticket template");
    expect(tileApp).toContain("Numbered raffle tickets (PDF)");
    expect(tileApp).toContain('card.route !== "raffleTickets" || route === "home" || !CITED_ROUTES.has(route)');

    const bannerPage = readFileSync(join(ROOT, "app", "(en)", "print-banner-letters", "page.tsx"), "utf8");
    expect(bannerPage).toContain('localizedPath("en", "raffleTickets")');
    expect(bannerPage).toContain("numbered raffle ticket template");

    const stockingPage = readFileSync(join(ROOT, "app", "(en)", "christmas-stocking-pattern", "page.tsx"), "utf8");
    expect(stockingPage).toContain('localizedPath("en", "raffleTickets")');
    expect(stockingPage).toContain("printable raffle tickets with stubs");

    const galleryPages = readFileSync(join(ROOT, "components", "GalleryPages.tsx"), "utf8");
    expect(galleryPages).toContain('localizedPath("en", "raffleTickets")');
    expect(galleryPages).toContain("numbered raffle tickets (PDF)");
  });
});
