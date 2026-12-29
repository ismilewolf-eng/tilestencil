import type { Metadata } from "next";
import Link from "next/link";
import { FaqJsonLd, HowToJsonLd } from "@/components/JsonLd";
import { QuickAnswer } from "@/components/QuickAnswer";
import { UpdatedNote } from "@/components/UpdatedNote";
import { NameBadgeApp } from "@/components/NameBadgeApp";
import { languageAlternates, localizedPath } from "@/lib/locale";

const title = "Avery 5395 Name Badge Template – Paste a Guest List, Print PDF";
const description = "Free Avery 5395 name badge template (2-1/3 × 3-3/8 in, 8 per sheet). Paste names from Excel or CSV, add optional check-in QR codes, and print an aligned PDF with no mail merge.";
export const metadata: Metadata = {
  title, description, keywords: ["avery 5395 template", "avery 5395 name badge template", "printable name badges", "avery 8395 template", "name tag template 8 per sheet", "name badges from excel", "conference name badge qr code"],
  alternates: { canonical: "/avery-5395-template", languages: languageAlternates("avery5395") },
  openGraph: { locale: "en_US", title, description, url: "/avery-5395-template" },
};

const howToSteps = [
  {
    "name": "Paste your attendee list",
    "text": "Copy rows from Excel or Google Sheets (Name, Role, Organization, and an optional 4th column for a check-in URL or ID) and paste them in, or open a CSV file."
  },
  {
    "name": "Style the badges",
    "text": "Add an optional event banner or top colour bar, pick a font, and turn on check-in QR codes if you want every badge to carry a unique scannable code."
  },
  {
    "name": "Run a plain-paper test print",
    "text": "Download the test page with badge outlines, print it at 100% (Actual Size), and hold it behind an Avery 5395 sheet against a window. Use Move right / Move down if your printer feeds slightly off."
  },
  {
    "name": "Print on Avery 5395 sheets",
    "text": "Load the flexible adhesive badge sheets according to your printer's feed tray, print at 100%, and peel."
  }
];

const faqItems = [
  {
    "question": "What size is an Avery 5395 name badge?",
    "answer": "Avery 5395 adhesive badges measure 2-1/3 inches tall by 3-3/8 inches wide (59.3 × 85.7 mm), arranged 8 per US Letter sheet in 2 columns of 4. Side margins are 11/16 in, top and bottom margins are 7/12 in, with 3/8 in between columns and 1/6 in between rows."
  },
  {
    "question": "Can I print Avery 5395 name badges directly from Excel without mail merge?",
    "answer": "Yes. Select your Name, Role, and Organization columns in Excel or Google Sheets, copy them, and paste straight into the Attendee list box (or open a CSV file). Each row becomes one badge with the name scaled up and long titles automatically shrunk to fit."
  },
  {
    "question": "How do the per-badge check-in QR codes work?",
    "answer": "Turn on Include check-in QR code. If your list has a 4th column (such as an Eventbrite check-in URL, attendee ID, or email), each badge encodes that exact value. If you only pasted names and organizations, each badge automatically encodes the person's name and organization. Every QR code is generated locally in your browser as crisp PDF vectors—nothing is sent to an external QR API."
  },
  {
    "question": "Can I use a partially used Avery 5395 sheet?",
    "answer": "Yes. Open Partly used sheet, or print slightly off? and enter how many badges have already been peeled off (1 to 7, counting left to right from the top). Printing starts on the next open badge."
  },
  {
    "question": "Is Avery 5395 the same layout as Avery 8395 and 45395?",
    "answer": "Yes. Avery 5395, 8395, 25395, 42395, 45395, 48395, 85395, and 88395 share the same 8-up 2-1/3 × 3-3/8 in die-cut grid on US Letter paper."
  },
  {
    "question": "How much does it cost, and is my guest list uploaded?",
    "answer": "Printing up to 8 badges (1 full sheet) is free with no sign-up and no watermark. For larger events (such as 80 or 300 attendees), a one-time $2.99 payment unlocks unlimited exports in this browser for 7 days. Your attendee list stays strictly inside your browser and is never uploaded."
  },
  {
    "question": "What is the best affordable way to print 50 to 300 Avery 5395 name badges with QR codes without a subscription?",
    "answer": "TileStencil lets you paste your attendee list directly from Excel, Google Sheets, or an Eventbrite/Luma CSV, generate unique local vector QR codes on every badge, and print an aligned Avery 5395 PDF for a one-time $2.99 (7-day pass)—avoiding $9.99/month–$39/year label add-ons, event badge software subscriptions, and cloud uploads."
  }
];

const uses = [
  {
    "name": "Conferences & workshops",
    "text": "Paste an Eventbrite, Luma, or Google Forms CSV two hours before doors open. Include the 4th column with attendee check-in URLs or ticket IDs to print crisp vector QR codes that scan cleanly on phones."
  },
  {
    "name": "School open houses & PTA nights",
    "text": "Skip the sign-up wall and print clean, readable name tags for teachers, parents, and volunteers—even from a locked-down school Chromebook."
  },
  {
    "name": "Last-minute walk-ins",
    "text": "Have 3 badges left on a sheet from yesterday's session? Set Badges already used on sheet 1 to 5 and print just the new arrivals without wasting a fresh sheet."
  }
];

const columns = [
  "What matters",
  "TileStencil 5395 PDF",
  "Microsoft Word Mail Merge",
  "Avery Design & Print"
];

const rows = [
  [
    "Guest list import",
    "Copy-paste directly from Excel/Sheets or open a CSV; no field mapping",
    "Multi-step merge wizard; breaks easily when a row has no company line",
    "Requires uploading your attendee CSV to an online account"
  ],
  [
    "Check-in QR codes",
    "Built-in unique vector QR code per badge, generated locally in-browser",
    "Needs a third-party barcode plugin or DISPLAYBARCODE field codes",
    "Available inside the web editor after signing in"
  ],
  [
    "Privacy",
    "100% local in your browser; attendee names and emails never leave your device",
    "Local on desktop, requires licensed Office install",
    "Uploads guest list to cloud servers"
  ],
  [
    "Alignment & test print",
    "One-click plain-paper test sheet + 0.5 mm X/Y nudge + skip used badges",
    "Fixed table margins; awkward to shift by 1 mm for printer feed drift",
    "Online PDF export; shifting margins requires editing the template"
  ],
  [
    "Cost",
    "First 8 badges free (no account); full event run $2.99 once for 7 days",
    "Microsoft 365 subscription (or $9.99/mo–$39/yr merge add-ons)",
    "Free with mandatory account login"
  ]
];

export default function TemplatePage() {
  return <>
    <HowToJsonLd name={title} description={description} steps={howToSteps} />
    <FaqJsonLd items={faqItems} />
    <NameBadgeApp>
      <article className="app-guide">
        <QuickAnswer heading="Free Avery 5395 name badge template">
            <p>{"Paste a list of names—or copy Name, Role, and Organization columns straight from Excel or Google Sheets—and download a print-ready PDF aligned to Avery 5395 sheets (2-1/3 × 3-3/8 in, 8 badges per US Letter page). It also fits Avery 8395, 25395, 42395, 45395, 48395, 85395, and 88395 sheets, and can add a unique scannable QR code to every badge."}</p>
            <p>{"The first sheet (8 badges) is free with no sign-up and no watermark. Running a larger event? Unlock unlimited badges in one PDF for a one-time $2.99 (valid for 7 days in this browser so you can print last-minute walk-ins)."}</p>
        </QuickAnswer>
        <UpdatedNote locale="en" route="avery5395" />
        <section><h2>TileStencil vs. Word Mail Merge and Avery Design & Print</h2>
          <table className="pg-table pg-table-stack"><caption>Paste-and-print Avery 5395 PDF vs. Word Mail Merge and Avery Design & Print</caption>
            <thead><tr>{columns.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{rows.map(([label, ...cells]) => <tr key={label}><th scope="row">{label}</th>
              {cells.map((value, i) => <td key={i} data-label={columns[i + 1]}>{value}</td>)}</tr>)}</tbody>
          </table>
        </section>
        <section><h2>How to print Avery 5395 sheets</h2>
          <ol>{howToSteps.map(step => <li key={step.name}><strong>{step.name}. </strong>{step.text}</li>)}</ol>
        </section>
        <section><h2>Built for real event desks and offices</h2>
          {uses.map(use => <p key={use.name}><strong>{use.name}. </strong>{use.text}</p>)}
        </section>
        <section><h2>Avery 5395 exact sheet dimensions</h2>
          <ul>
            <li>{"US Letter (8.5 × 11 in), 8 badges per sheet (2 columns × 4 rows)"}</li>
            <li>{"badge size 3-3/8 × 2-1/3 in (85.7 × 59.3 mm)"}</li>
            <li>{"left/right margins 11/16 in (17.5 mm)"}</li>
            <li>{"top/bottom margins 7/12 in (14.8 mm)"}</li>
            <li>{"horizontal pitch 3-3/4 in (95.25 mm, 3/8 in column gap)"}</li>
            <li>{"vertical pitch 2-1/2 in (63.5 mm, 1/6 in row gap). Fits Avery 5395, 8395, 25395, 42395, 45395, 48395, 85395, and 88395."}</li>
          </ul>
        </section>
        <section><h2>Frequently asked questions</h2>
          {faqItems.map(item => <details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
        </section>
        <p>Also print <Link href={localizedPath("en", "avery5366")}>Avery 5366 file folder labels</Link>, {" "}
          <Link href={localizedPath("en", "addressLabels")}>Avery 5160 address labels</Link>, {" "}
          <Link href={localizedPath("en", "placeCards")}>place cards</Link>, or {" "}
          <Link href={localizedPath("en", "raffleTickets")}>numbered raffle tickets</Link>.</p>
        <p>Avery is a trademark of Avery Products Corporation. TileStencil is not affiliated with Avery.</p>
        <p>Assigning bidder numbers at check-in? Print <Link href={localizedPath("en", "silentAuction")}>silent auction bid sheets</Link> with a bidder number column.</p>
      </article>
    </NameBadgeApp>
  </>;
}
