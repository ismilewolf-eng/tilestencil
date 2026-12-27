import type { Metadata } from "next";
import styles from "@/components/PlaceCardApp.module.css";
import { PlaceCardApp } from "@/components/PlaceCardApp";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { languageAlternates } from "@/lib/locale";

const title = "Place Card Template – Print Name Cards from Your Guest List (Free PDF)";
const description = "Paste names or open a CSV to print folded place cards or flat escort cards with table numbers and meal choices. First 10 cards free on Letter or A4.";
export const metadata: Metadata = {
  title: { absolute: title }, description,
  alternates: { canonical: "/place-card-template", languages: languageAlternates("placeCards") },
  openGraph: { title, description, url: "/place-card-template" },
};

export default function PlaceCards() {
  return <div className="site-shell" lang="en">
    <a href="#guest-list" className="skip-link">Skip to the guest list</a>
    <SiteHeader route="placeCards" locale="en" />
    <main className={`workspace ${styles.workspace}`}>
      <PlaceCardApp />
      <article className="app-guide">
        <section>
          <h2>Place cards for assigned seats</h2>
          <p>Paste one guest per line in seating order. Add a table number and a short meal label if they help your servers. For a meal without a table number, use two commas, as in <code>Leah Wood,,Vegan</code>.</p>
          <p>Print one side of plain cardstock at <strong>100% / Actual Size</strong>. Cut the solid lines. For tents, fold the dashed line with the ink facing out. The upside-down name will face the person across the table.</p>
        </section>
        <section>
          <h2>Escort cards for the welcome table</h2>
          <p>Choose Escort Cards to sort guests A–Z by the last word of each name. For a family name with several words, enter it first in quotes, like <code>&quot;de la Cruz, Ana&quot;,8</code>. Lay the cards out in order so each guest can find their table.</p>
        </section>
        <section>
          <h2>Which Avery card sizes match?</h2>
          <p>These are finished face sizes, width by height. The PDF uses a centered grid for cutting your own cards. Pre-cut sheets can have different margins and gaps. Check alignment with a plain-paper test before using them.</p>
          <ul>
            <li>Four tents per sheet match the face size of <a href="https://www.avery.com/templates/5302">Avery 5302</a> at 88.9 × 50.8 mm.</li>
            <li>Six tents match <a href="https://www.avery.com/templates/35701">Avery 35701</a> and <a href="https://www.avery.com/templates/80504">Avery 80504</a> at 95.25 × 36.51 mm, rounded to two decimals.</li>
            <li><a href="https://www.avery.com/templates/5309">Avery 5309</a> is a single large tent per sheet at 279.4 × 88.9 mm. It does not fit these layouts.</li>
          </ul>
          <p>Flat cards measure 3½ × 2 inches (88.9 × 50.8 mm), ten per sheet. TileStencil is independent of Avery.</p>
        </section>
      </article>
    </main>
    <SiteFooter locale="en" />
  </div>;
}
