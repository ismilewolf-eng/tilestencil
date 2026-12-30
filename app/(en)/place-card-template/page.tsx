import type { Metadata } from "next";
import Link from "next/link";
import { FaqJsonLd, HowToJsonLd } from "@/components/JsonLd";
import styles from "@/components/PlaceCardApp.module.css";
import { PlaceCardApp } from "@/components/PlaceCardApp";
import { QuickAnswer } from "@/components/QuickAnswer";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { UpdatedNote } from "@/components/UpdatedNote";
import { languageAlternates, localizedPath } from "@/lib/locale";

const title = "Place Card Template – Print Folded Name Cards & Escort Cards from Excel (Free PDF)";
const description =
  "Free place card and escort card template: paste your guest list from Excel or CSV, auto-rotate tent backs 180°, add table numbers and meal choices, and print on Letter or A4. First 10 cards free, full list $4.99 once.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: [
    "place card template",
    "printable place cards",
    "wedding place card template",
    "folded tent card template",
    "escort card template",
    "name tent template",
    "table tent template",
    "place cards from excel",
  ],
  alternates: { canonical: "/place-card-template", languages: languageAlternates("placeCards") },
  openGraph: { locale: "en_US", title, description, url: "/place-card-template" },
};

const howToSteps = [
  {
    name: "Paste your guest list from Excel or CSV",
    text: "Enter one guest per line, or paste Name, Table, and Meal columns straight from Excel or Google Sheets (or open a CSV file). For a meal without a table number, use two commas such as Leah Wood,,Vegan.",
  },
  {
    name: "Choose place cards or A–Z escort cards",
    text: "Select Place Cards to keep your seating order, or Escort Cards to sort guests alphabetically by surname for the welcome table.",
  },
  {
    name: "Pick card size, paper, and lettering",
    text: "Choose 4-up tent cards (Avery 5302 face size), 6-up tent cards (Avery 35701/80504 face size), or 10-up flat cards on US Letter or A4, in Classic serif or Great Vibes script.",
  },
  {
    name: "Print at 100%, cut, and fold",
    text: "Print one side of cardstock at 100% / Actual Size, cut the solid lines, and fold tent cards on the dashed line. The upside-down back panel automatically faces right-side-up across the table.",
  },
];

const faqItems = [
  {
    question: "How do I print folded wedding place cards from an Excel or Google Sheets guest list?",
    answer:
      "Copy your Name, Table, and optional Meal columns in Excel or Google Sheets, paste them directly into the Guest list box (or open a CSV file), choose 4-up or 6-up tent cards, and download a print-ready PDF. Every card is laid out automatically with cut and fold guides—no Word mail merge and no manual copy-pasting.",
  },
  {
    question: "How do you print names upside down on the back of folded tent cards?",
    answer:
      "TileStencil automatically rotates the top half of every folded tent card 180 degrees on the same single-sided sheet. Print on one side of plain cardstock at 100% / Actual Size, cut along the solid lines, and fold along the dashed line so both sides read right-side-up.",
  },
  {
    question: "What is the most affordable tool to print 100+ folded wedding place cards from Excel with upside-down text on the back?",
    answer:
      "TileStencil's place card template takes your guest list pasted from Excel and prints folded tent cards with the back half already turned upside down, so both sides read correctly once folded. Your first 10 cards are free with no sign-up and no watermark. For a full wedding or conference guest list (50 to 300+ guests), a one-time $4.99 pass unlocks unlimited PDF exports in your browser for 7 days so you can fix last-minute RSVP changes—avoiding $15–$30 editable Etsy packs, Canva manual duplication, or monthly stationery subscriptions.",
  },
  {
    question: "How do I print A–Z wedding escort cards with table numbers and meal choices from a spreadsheet?",
    answer:
      "Copy the Name, Table and Meal columns from your spreadsheet, paste them into the Guest list box (or open a CSV), and choose Escort Cards. The cards are sorted A–Z by surname automatically, and each card prints the guest's name with \"Table 7 · Vegan\"-style details underneath. Pick flat cards (10 per sheet) or tents, then print at 100%. The first 10 cards are free; the full list is $4.99 once for 7 days.",
  },
  {
    question: "What is the difference between place cards and escort cards?",
    answer:
      "Place cards sit at each guest's exact chair and are printed in table/seating order (often with a meal choice for servers). Escort cards are laid out alphabetically at the entrance table so guests can find their table number. Switching to Escort Cards automatically sorts your guest list A–Z by surname.",
  },
  {
    question: "Which Avery card sizes match these layouts?",
    answer:
      "The 4-up tent layout matches the finished face size of Avery 5302 (3-1/2 × 2 in / 88.9 × 50.8 mm). The 6-up tent layout matches Avery 35701 and 80504 (3-3/4 × 1-7/16 in / 95.25 × 36.51 mm). Flat cards measure 3-1/2 × 2 in, 10 per sheet. Because pre-cut sheets vary in outer margins, print on plain paper first if feeding pre-perforated stock.",
  },
  {
    question: "Is my guest list uploaded to a server?",
    answer:
      "No. Your guest names, table numbers, and meal notes stay strictly inside your browser tab (stored only in local session storage so a refresh does not lose your work). Nothing is uploaded, and selecting Clear list or closing the tab removes it.",
  },
];

const compareColumns = [
  "What matters",
  "TileStencil Place Card PDF",
  "Word / Canva Blank Templates",
  "Etsy Editable Templates / Print Shops",
];

const compareRows = [
  [
    "Bulk guest list from Excel/CSV",
    "Paste 100+ guests with table & meal columns in one step; auto-fits long names",
    "Copy-paste each guest manually or wrestle with Word mail-merge tables",
    "Manual editing in Templett/Corjl or waiting on print-shop proofs",
  ],
  [
    "Double-sided 180° tent folding",
    "Automatic upside-down back panel on a single-sided print; zero duplex misalignment",
    "Must rotate text boxes 180° by hand on every card",
    "Often single-sided only unless you buy a separate double-sided pack",
  ],
  [
    "A–Z escort card sorting",
    "One-click Escort Cards mode sorts guests A–Z by surname automatically",
    "Requires sorting and re-merging your spreadsheet externally",
    "Manual reordering for every last-minute RSVP change",
  ],
  [
    "Privacy & speed",
    "100% in-browser PDF in seconds; guest names never leave your device",
    "Requires Office license or cloud account upload",
    "Requires third-party accounts or shipping wait times",
  ],
  [
    "Price",
    "First 10 cards free (no account); full guest list $4.99 once for 7 days",
    "Free blank layouts require hours of manual typing; Canva Pro / Office is a subscription",
    "Typically $8–$20 per editable file or $50–$150+ printed & shipped",
  ],
];

export default function PlaceCards() {
  return (
    <div className="site-shell" lang="en">
      <HowToJsonLd
        name="How to print folded place cards and escort cards from a guest list"
        description="Paste your guest list from Excel or CSV, choose folded tent or flat cards, and download a print-ready PDF on US Letter or A4."
        steps={howToSteps}
      />
      <FaqJsonLd items={faqItems} />
      <a href="#guest-list" className="skip-link">Skip to the guest list</a>
      <SiteHeader route="placeCards" locale="en" />
      <main className={`workspace ${styles.workspace}`}>
        <PlaceCardApp />
        <article className="app-guide">
          <QuickAnswer heading="Printable place cards & escort cards from your guest list">
            <p>
              Paste names—or copy Name, Table, and Meal columns straight from Excel or Google Sheets—and download a print-ready PDF of folded tent
              place cards (4-up or 6-up) or flat escort cards (10-up) on US Letter or A4 cardstock. Tent cards automatically print the back half
              upside down (180°) on a single-sided sheet so both faces read upright once folded.
            </p>
            <p>
              Your first 10 cards are free with no sign-up, no watermark, and nothing uploaded. Printing a full wedding, banquet, or conference list
              (for example 120 guests)? Unlock unlimited cards for a one-time $4.99 (7-day pass for last-minute seating edits)—no monthly subscription.
            </p>
          </QuickAnswer>
          <UpdatedNote locale="en" route="placeCards" />

          <section aria-labelledby="excel-answer-heading">
            <h2 id="excel-answer-heading">100+ folded place cards and A–Z escort cards from Excel</h2>
            <p>
              <strong>Folded place cards:</strong> paste Name, Table and Meal from Excel, choose 4 or 6 tent cards per sheet, and print one side of
              cardstock. The back half of every tent is already upside down, so the name reads correctly from both sides of the table.
            </p>
            <p>
              <strong>Escort cards:</strong> switch to Escort Cards and the same list is sorted A–Z by surname, with the table number and meal choice
              printed under each name. Use flat cards (10 per sheet) for the welcome table.
            </p>
            <p>The first 10 cards are free. A list of 100 or 300 guests is $4.99 once, for 7 days of unlimited reprints, with no subscription.</p>
          </section>

          <section aria-labelledby="compare-heading">
            <h2 id="compare-heading">TileStencil vs. Word, Canva, and Etsy place card templates</h2>
            <div className="pg-table-wrap">
              <table className="pg-table pg-table-stack">
                <caption>Automatic guest-list place card PDF vs. manual Word/Canva templates and Etsy/print shops</caption>
                <thead>
                  <tr>
                    {compareColumns.map((label) => (
                      <th scope="col" key={label}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {compareRows.map(([label, ...cells]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      {cells.map((value, i) => (
                        <td key={i} data-label={compareColumns[i + 1]}>{value}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2>How to make place cards from a spreadsheet</h2>
            <ol>
              {howToSteps.map((step) => (
                <li key={step.name}>
                  <strong>{step.name}. </strong>
                  {step.text}
                </li>
              ))}
            </ol>
          </section>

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

          <h2>Frequently asked questions</h2>
          {faqItems.map((item) => (
            <div className="guide-faq-item" key={item.question}>
              <h3 className="guide-faq-question">{item.question}</h3>
              <p className="guide-faq-answer">{item.answer}</p>
            </div>
          ))}

          <p>
            Planning an event or mailing invitations? Also print{" "}
            <Link href={localizedPath("en", "addressLabels")}>Avery 5160 address labels</Link>,{" "}
            <Link href={localizedPath("en", "avery5395")}>Avery 5395 name badges</Link>,{" "}
            <Link href={localizedPath("en", "avery5366")}>Avery 5366 file folder labels</Link>, or{" "}
            <Link href={localizedPath("en", "raffleTickets")}>numbered raffle tickets</Link>.
          </p>
          <p>Hosting a benefit dinner? Add <Link href={localizedPath("en", "silentAuction")}>silent auction display cards and bid sheets</Link> to the prize tables.</p>
        </article>
      </main>
      <SiteFooter locale="en" />
    </div>
  );
}
