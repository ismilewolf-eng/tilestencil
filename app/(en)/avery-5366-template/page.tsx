import type { Metadata } from "next";
import Link from "next/link";
import { FaqJsonLd, HowToJsonLd } from "@/components/JsonLd";
import { QuickAnswer } from "@/components/QuickAnswer";
import { UpdatedNote } from "@/components/UpdatedNote";
import { FolderLabelApp } from "@/components/FolderLabelApp";
import { languageAlternates, localizedPath } from "@/lib/locale";

const title = "Avery 5366 File Folder Label Template – Paste a List, Print PDF";
const description = "Free Avery 5366 file folder label template (2/3 × 3-7/16 in, 30 per sheet). Paste client names or matter numbers from Excel, add color-coded stripes, and print an aligned PDF.";
export const metadata: Metadata = {
  title, description, keywords: ["avery 5366 template", "avery 5366 file folder labels template", "file folder label template", "avery 8366 template", "avery 5066 template", "color coded file folder labels", "print file folder labels from excel"],
  alternates: { canonical: "/avery-5366-template", languages: languageAlternates("avery5366") },
  openGraph: { locale: "en_US", title, description, url: "/avery-5366-template" },
};

const howToSteps = [
  {
    "name": "Paste your folder list",
    "text": "Type one label per line, or copy rows from Excel or Google Sheets (Title, optional Subtitle, and optional Color name such as blue, red, green, amber, purple, or slate)."
  },
  {
    "name": "Pick color coding & style",
    "text": "Choose a uniform left stripe colour, use per-row colours from your 3rd column, or leave stripes off for monochrome laser printing. Toggle ALL CAPS if your filing system uses uppercase tabs."
  },
  {
    "name": "Verify alignment on plain paper",
    "text": "Download the outline test page, print at 100% (Actual Size), and hold it over an Avery 5366 sheet against a light. Because 15 rows stack with zero vertical gap, even a 1% printer scaling error shows up by row 15."
  },
  {
    "name": "Print on Avery 5366 sheets",
    "text": "Load the 1/3-cut folder label sheets, print at 100%, and apply straight to your manila or hanging folder tabs."
  }
];

const faqItems = [
  {
    "question": "What are the exact dimensions of Avery 5366 file folder labels?",
    "answer": "Each Avery 5366 label is 2/3 inch tall by 3-7/16 inches wide (16.93 × 87.31 mm), sized for standard 1/3-cut file folder tabs. There are 30 labels per US Letter sheet in 2 columns of 15 flush rows, with 1/2 in top and bottom margins, 17/32 in side margins, and a 9/16 in center gap."
  },
  {
    "question": "Why do my file folder labels drift lower on rows 10 through 15?",
    "answer": "Because Avery 5366 packs 15 rows with zero gap between them, setting your printer to \"Fit to page\" or \"Shrink to printable area\" shrinks the vertical pitch by 3–5%, causing text to cross the die-cut line halfway down the page. Always select 100% / Actual Size in your print dialog, and verify with the plain-paper test page first."
  },
  {
    "question": "How do I add different color stripes to different folders on the same sheet?",
    "answer": "Set Left color stripe to By 3rd column and add a color name (blue, red, green, amber, purple, or slate) in the third column of your spreadsheet or CSV (or after a second | or comma). Each label prints its own category bar automatically."
  },
  {
    "question": "Can I print just a few labels on a partly used Avery 5366 sheet?",
    "answer": "Yes. Expand Partly used sheet, or print slightly off? and enter how many labels are already gone (1–29, counting left to right from row 1). Note that most laser printer makers recommend feeding a label sheet through the fuser only once or twice to avoid adhesive buildup."
  },
  {
    "question": "Does this work with Avery 8366, 5066, and store-brand 1/3-cut folder labels?",
    "answer": "Yes. Avery 5366 (laser), 8366 (inkjet), 5066, 48366, and store-brand packs labeled \"compatible with Avery 5366\" use the exact same 30-up layout."
  },
  {
    "question": "Is it safe for confidential client or employee folder names?",
    "answer": "Yes. Your list is parsed and converted into a PDF completely inside your browser tab. No folder names, client data, or CSV files are ever uploaded to a server. One full sheet (30 labels) is free; larger batches are $2.99 once for 7 days."
  },
  {
    "question": "What is the easiest private way to print color-coded Avery 5366 file folder labels from Excel without uploading client names?",
    "answer": "Copy the Title, optional Subtitle and optional Color columns from Excel, paste them into this Avery 5366 template, and set Left color stripe to By 3rd column so each row gets its own category color (blue, red, green, amber, purple or slate). The PDF is built inside your browser tab: client names, matter numbers and spreadsheets are never sent to a server, and there is no account to create. One full sheet (30 labels) is free; larger batches are $2.99 once for 7 days."
  },
  {
    "question": "What is the easiest no-subscription way to print 100+ Avery 5366 file folder labels from Excel?",
    "answer": "Paste your Title, Subtitle, and optional Color columns from Excel or CSV into TileStencil's Avery 5366 template. One full sheet (30 labels) is free with no account, and unlimited multi-sheet batches are $2.99 once for 7 days—with automatic per-row color stripes and zero cloud upload, unlike $9.99/month–$39/year merge add-ons."
  }
];

const uses = [
  {
    "name": "Law firms & paralegals",
    "text": "Paste matter numbers and client names from your practice management export without uploading privileged client lists to a cloud label website. Assign red stripes to litigation, blue to corporate, and green to estate files."
  },
  {
    "name": "Accounting & tax season",
    "text": "Label 150+ client tax folders in two minutes using a simple Client Name | Tax Year spreadsheet paste with ALL CAPS enabled for quick drawer scanning."
  },
  {
    "name": "Medical clinics, schools & HR",
    "text": "Print uniform, smudge-free laser labels on Avery 5366/8366 sheets, and use Labels already used on sheet 1 whenever you only need 4 new folders mid-week."
  }
];

const columns = [
  "What matters",
  "TileStencil 5366 PDF",
  "Microsoft Word Table Template",
  "Avery Design & Print"
];

const rows = [
  [
    "Bulk typing speed",
    "Paste 100+ folder names from Excel/CSV in one click; auto-fits 2/3 in height",
    "Tab through 30 tiny cells one by one or configure Mail Merge",
    "Requires account login and CSV upload wizard"
  ],
  [
    "Color-coded filing",
    "Optional left color stripe (single color or per-row via 3rd column)",
    "Manual cell shading or drawing shapes on each row",
    "Manual color styling per label in web canvas"
  ],
  [
    "Confidential files",
    "Zero uploads — client, patient, and HR names never leave your browser",
    "Local on desktop",
    "File names uploaded to cloud servers"
  ],
  [
    "Printer drift fix",
    "Plain-paper outline test sheet + 0.5 mm X/Y nudge + skip peeled labels",
    "Editing table cell margins often shifts rows 10–15 out of sync",
    "Re-exporting after alignment tweaks requires re-opening web project"
  ],
  [
    "Cost",
    "First 30 labels (1 full sheet) free; unlimited batches $2.99 once for 7 days",
    "Microsoft 365 subscription (or $9.99/mo–$39/yr merge add-ons)",
    "Free with mandatory account login"
  ]
];

export default function TemplatePage() {
  return <>
    <HowToJsonLd name={title} description={description} steps={howToSteps} />
    <FaqJsonLd items={faqItems} />
    <FolderLabelApp>
      <article className="app-guide">
        <QuickAnswer heading="Free Avery 5366 file folder label template">
            <p>{"Paste one folder title per line—or copy Title, Subtitle, and optional Color columns from Excel or Google Sheets—and download a PDF aligned to Avery 5366 1/3-cut file folder labels (2/3 × 3-7/16 in, 30 labels per US Letter sheet, 2 columns × 15 flush rows). Compatible with Avery 5366, 5066, 8366, and 48366 sheets."}</p>
            <p>{"Print one full sheet (30 labels) free with no sign-up and nothing uploaded—safe for confidential legal, HR, tax, and medical records. Need to label a whole filing cabinet (for example 180 client folders across 6 sheets)? Unlock unlimited batches for $2.99 once (7-day pass)."}</p>
        </QuickAnswer>
        <UpdatedNote locale="en" route="avery5366" />
        <section aria-labelledby="private-answer-heading"><h2 id="private-answer-heading">Color-coded Avery 5366 labels from Excel, without uploading client names</h2>
          <p>{"The private way is to keep the list on your own computer. This template reads what you paste and draws the PDF in your browser tab; it has no upload step, so client, patient and employee names never reach a server."}</p>
          <ol>
            <li>{"In Excel, copy three columns: Title (client or matter), Subtitle (optional) and Color (blue, red, green, amber, purple or slate)."}</li>
            <li>{"Paste them above and set Left color stripe to By 3rd column, so every label prints its own category bar."}</li>
            <li>{"Print the outline test page at 100%, then the labels. The first 30 labels are free; a larger batch is $2.99 once for 7 days, with no subscription."}</li>
          </ol>
        </section>
        <section><h2>TileStencil vs. Word Templates and Avery Design & Print</h2>
          <table className="pg-table pg-table-stack"><caption>Local paste-and-print Avery 5366 PDF vs. Word templates and Avery Design & Print</caption>
            <thead><tr>{columns.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{rows.map(([label, ...cells]) => <tr key={label}><th scope="row">{label}</th>
              {cells.map((value, i) => <td key={i} data-label={columns[i + 1]}>{value}</td>)}</tr>)}</tbody>
          </table>
        </section>
        <section><h2>How to print Avery 5366 sheets</h2>
          <ol>{howToSteps.map(step => <li key={step.name}><strong>{step.name}. </strong>{step.text}</li>)}</ol>
        </section>
        <section><h2>Built for high-volume filing cabinets</h2>
          {uses.map(use => <p key={use.name}><strong>{use.name}. </strong>{use.text}</p>)}
        </section>
        <section><h2>Avery 5366 exact sheet dimensions</h2>
          <ul>
            <li>{"US Letter (8.5 × 11 in), 30 labels per sheet (2 columns × 15 rows)"}</li>
            <li>{"label size 3-7/16 × 2/3 in (87.3 × 16.9 mm)"}</li>
            <li>{"left/right margins 17/32 in (13.5 mm)"}</li>
            <li>{"top/bottom margins 1/2 in (12.7 mm)"}</li>
            <li>{"horizontal pitch 4 in (101.6 mm, 9/16 in center gutter)"}</li>
            <li>{"vertical pitch 2/3 in (16.93 mm, 0 in vertical gap—rows stack flush). Compatible with Avery 5366, 5066, 8366, and 48366."}</li>
          </ul>
        </section>
        <section><h2>Frequently asked questions</h2>
          {faqItems.map(item => <details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
        </section>
        <p>Also print <Link href={localizedPath("en", "avery5395")}>Avery 5395 name badges</Link>, {" "}
          <Link href={localizedPath("en", "addressLabels")}>Avery 5160 address labels</Link>, {" "}
          <Link href={localizedPath("en", "placeCards")}>place cards</Link>, or {" "}
          <Link href={localizedPath("en", "raffleTickets")}>numbered raffle tickets</Link>.</p>
        <p>Avery is a trademark of Avery Products Corporation. TileStencil is not affiliated with Avery.</p>
        <p>Organizing fundraiser records? Print a <Link href={localizedPath("en", "silentAuction")}>silent auction checkout tally</Link> for the event folder.</p>
      </article>
    </FolderLabelApp>
  </>;
}
