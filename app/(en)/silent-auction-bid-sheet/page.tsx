import type { Metadata } from "next";
import Link from "next/link";
import { FaqJsonLd, HowToJsonLd } from "@/components/JsonLd";
import { QuickAnswer } from "@/components/QuickAnswer";
import { SilentAuctionApp } from "@/components/SilentAuctionApp";
import { UpdatedNote } from "@/components/UpdatedNote";
import { languageAlternates, localizedPath } from "@/lib/locale";

const title = "Silent Auction Bid Sheet Template – Print Bid Sheets, Display Cards & Tally from Excel (Free PDF)";
const description = "Free silent auction bid sheet maker: paste your item list from Excel or CSV to print numbered bid sheets, table display cards, an item catalog, and checkout tally sheet in one PDF. First 5 items free, full event $2.99 once.";
const url = localizedPath("en", "silentAuction");
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: url, languages: languageAlternates("silentAuction") },
  openGraph: { locale: "en_US", title, description, url },
};

const steps = [
  { name: "Paste the donations", text: "Replace the sample with one row per item. Use a Number column for existing tags, or set the first item number to match your table signs." },
  { name: "Check the bidding rules", text: "Enter your event name, organization and closing time. Choose 12, 16 or 20 rows and decide whether bidders should leave a phone number or use a bidder number." },
  { name: "Print and assemble", text: "Pick US Letter or A4 and download the pack. Print single-sided at 100% / Actual Size. Cut around each card and fold on the dashed line. Keep the tally sheet at checkout." },
];
const faqs = [
  { question: "Can I make silent auction bid sheets in bulk from Excel or CSV?", answer: "Yes. Copy up to 200 rows from Excel or Google Sheets, or open a UTF-8 CSV. With headers, put Item, Donor, Value, Start, Increment, Buy Now, Number and Description in any order. Only Item is required. Quote CSV fields containing commas." },
  { question: "Can I pre-fill each bid amount?", answer: "Turn on Pre-fill bid amounts. An opening bid of $40 with a $5 increment prints $40, $45, $50 and so on. Turn it off to let guests write in their bids." },
  { question: "What comes in the Complete Print Pack?", answer: "You get one bid sheet per item, four folded display cards per page, an item catalog and a winner tally with payment and pickup checkboxes. Each section uses the same item numbers. Download one PDF or print the sections separately." },
  { question: "How are the starting bid and minimum raise calculated?", answer: "Leave Start blank for about 35% of fair market value, rounded to $5 or to $1 for items under $20. The default raise is $5 below $100, $10 from $100 to under $300, $25 from $300 to under $1,000 and $50 above that. Without a value, the raise uses the starting bid. Enter your own amounts to override the defaults." },
  { question: "How much does this cost compared with $12–$19 tools?", answer: "The first five items in every section are free, without a watermark or account. For a longer list, $2.99 once unlocks unlimited exports in this browser for seven days. You can correct a donor name or add a late item and reprint during that week." },
  { question: "Is my auction list private?", answer: "Yes. Spreadsheet parsing, previews and PDF creation run entirely in your browser. TileStencil does not upload item or donor details. Paid checkout is separate and does not need your list. Keep a local copy before leaving the page." },
];
const columns = ["Option", "Cost", "When to use it"];
const comparison = [
  ["TileStencil Complete Pack PDF", "$2.99 once for 7 days", "Print all four matching sections from one list. The first 5 items are free."],
  ["BidSheetKit", "$19 one-time", "Compare the included print formats and reprint terms with your event needs."],
  ["TicketAndStub", "$12 one-time", "Print bid sheets for a larger list of up to 500 items."],
  ["Blank Word / Canva Templates", "Free or paid template", "Customize a few sheets by hand and copy numbers to your checkout list."],
  ["Auction SaaS (BetterUnite / OneCause)", "Subscriptions or event plans vary", "Run online bidding and manage guests rather than collecting paper bids."],
];

export default function SilentAuctionPage() {
  return <>
    <HowToJsonLd name={title} description={description} steps={steps} />
    <FaqJsonLd items={faqs} />
    <SilentAuctionApp>
      <article className="app-guide">
        <QuickAnswer heading="Free silent auction bid sheet template">
          <p>Paste a spreadsheet to make a numbered PDF for every auction table. For 5 donations, the free pack prints 5 bid sheets, 2 display card sheets, 1 catalog page and 1 checkout tally: 9 pages in all.</p>
        </QuickAnswer>
        <UpdatedNote locale="en" route="silentAuction" />
        <section><h2>How to print a silent auction pack</h2>
          <ol>{steps.map(step => <li key={step.name}><strong>{step.name}. </strong>{step.text}</li>)}</ol>
        </section>
        <section><h2>Paper bid sheets or an online auction?</h2>
          <table className="pg-table pg-table-stack">
            <caption>Silent auction printing options. Check current vendor prices and terms before buying.</caption>
            <thead><tr>{columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
            <tbody>{comparison.map(([name, ...cells]) => <tr key={name}><th scope="row">{name}</th>
              {cells.map((value, index) => <td key={index} data-label={columns[index + 1]}>{value}</td>)}
            </tr>)}</tbody>
          </table>
        </section>
        <section><h2>Frequently asked questions</h2>
          {faqs.map(item => <details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
        </section>
        <p>For the rest of your fundraiser, print <Link href={localizedPath("en", "raffleTickets")}>numbered raffle tickets</Link>,{" "}
          <Link href={localizedPath("en", "placeCards")}>place cards</Link>,{" "}
          <Link href={localizedPath("en", "avery5395")}>name badges</Link> and{" "}
          <Link href={localizedPath("en", "addressLabels")}>thank-you mailing labels</Link>.</p>
      </article>
    </SilentAuctionApp>
  </>;
}
