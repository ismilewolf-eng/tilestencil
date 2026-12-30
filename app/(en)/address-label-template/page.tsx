import type { Metadata } from "next";
import Link from "next/link";
import { FaqJsonLd, HowToJsonLd } from "@/components/JsonLd";
import { LabelMakerApp } from "@/components/LabelMakerApp";
import { QuickAnswer } from "@/components/QuickAnswer";
import { UpdatedNote } from "@/components/UpdatedNote";
import { languageAlternates, localizedPath } from "@/lib/locale";

// 2026-11-12: "avery 5160 template" 27,100/mo, "print address labels" 8,100, "avery 8160 template" 5,400,
// "avery 5163 template" 4,400, "address label template" 2,900 (US). First page: the label maker's own
// pages and Google Docs add-ons that charge by the year; no paste-and-print web tool.
const TITLE = "Address Label Template for Avery 5160, 8160 & 5163 – Paste a List, Print";
const DESCRIPTION =
  "Free address label template: paste your addresses or spreadsheet rows and download a PDF aligned to Avery 5160, 8160, 5161, 5163, 5167 or A4 L7160 sheets. No mail merge.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "address label template",
    "avery 5160 template",
    "avery 8160 template",
    "avery 5163 template",
    "print address labels",
    "address labels from excel",
    "christmas card address labels",
    "return address label template",
  ],
  alternates: { canonical: "/address-label-template", languages: languageAlternates("addressLabels") },
  openGraph: { locale: "en_US", title: TITLE, description: DESCRIPTION, url: "/address-label-template" },
};

const howToSteps = [
  { name: "Paste your addresses", text: "Type or paste the addresses with a blank line between them, or copy the rows from Excel or Google Sheets and paste them in. Each row becomes one label." },
  { name: "Pick your label sheet", text: "Choose the sheet you bought, for example Avery 5160 or 8160 (30 labels, 1 × 2-5/8 in). The number is printed on the pack." },
  { name: "Print a test page on plain paper", text: "Download the test page with label outlines, print it at 100% and hold it against a label sheet up to the light. If it is off, nudge it by a millimetre or two." },
  { name: "Print the labels", text: "Download the labels PDF, load the label sheets the way your printer feeds them, and print at 100% or Actual Size." },
];

const faqItems = [
  {
    question: "What size is an Avery 5160 label?",
    answer:
      "Avery 5160 labels are 1 inch tall and 2-5/8 inches wide, 30 to a US Letter sheet in 3 columns of 10. The sheet has a 1/2 inch margin at the top and bottom and 3/16 inch at the sides, with 1/8 inch between columns. Avery 8160, 5260 and 8460 use the same layout, so one template fits all of them.",
  },
  {
    question: "How can I print address labels from an Excel list without doing a mail merge?",
    answer:
      "Select the rows with your addresses in Excel or Google Sheets, copy them, and paste them into the Addresses box on this page. Each row becomes one label, and a city, state and ZIP in separate columns are put back on one line. You can also save the sheet as a CSV file and open it here. There is no mail merge or add-on to set up.",
  },
  {
    question: "Why do my labels print out of line?",
    answer:
      "Almost always because the printer scaled the page. Print at 100% or Actual Size, never Fit to page. If the text is still off by the same amount on every label, your printer feeds the sheet slightly off; use Move right and Move down to shift everything by up to 5 mm, and check with the test page before using a label sheet.",
  },
  {
    question: "Can I use a sheet that already has some labels peeled off?",
    answer:
      "Yes. Open the option for a partly used sheet and enter how many labels are already gone, counting left to right from the top. Printing starts at the next label.",
  },
  {
    question: "Is there a free Avery 5160 template where I can just paste addresses?",
    answer:
      "Yes. Paste your addresses or spreadsheet rows straight into the box, choose Avery 5160 (30 per US Letter sheet), and download up to 30 labels at a time for free with no sign-up and no watermark. You can run it as often as you like. For a longer list, the full PDF is a one-time $2.99, which covers the tool for 7 days so you can fix a typo and print again.",
  },
  {
    question: "What is the cheapest way to print 100+ Avery 5160 address labels from Excel without a subscription or Google Docs add-on?",
    answer:
      "Copy the rows from Excel, paste them into TileStencil's Avery 5160 template and download the PDF; there is no Word mail merge and no Google Docs add-on to install. Up to 30 labels per batch are free, and a one-time $2.99 unlocks unlimited lists for 7 days in your browser with no account and no recurring fee. By comparison, popular Google Docs mail-merge label add-ons typically charge $9.99/month or $29.99–$39/year, and desktop mail merge requires Microsoft Word.",
  },
  {
    question: "Are my addresses uploaded anywhere?",
    answer: "No. The list is read and the PDF is made inside your browser. Nothing you paste or open is sent to a server.",
  },
];

export default function AddressLabelTemplatePage() {
  return (
    <>
      <HowToJsonLd name="How to print address labels from a list" description="Paste a list of addresses, choose the label sheet, test on plain paper, then print." steps={howToSteps} />
      <FaqJsonLd items={faqItems} />
      <LabelMakerApp>
        <article className="app-guide">
          <QuickAnswer heading="Free Avery 5160 & address label template">
            <p>
              Paste a list of addresses or copy rows straight from Excel or Google Sheets (no mail merge, no add-on, no sign-up) and download a
              print-ready PDF aligned to your label sheet. It fits Avery 5160 and 8160 (1 × 2-5/8 in, 30 per US Letter sheet), 5161 (20), 5163 (10),
              5167 return-address labels (80) and A4 L7160 and L7163 sheets.
            </p>
            <p>
              Up to 30 labels at a time are free with no watermark and nothing uploaded. For a longer list (such as 75–500 holiday card or wedding
              addresses), the full PDF is a one-time $2.99 (7-day pass) instead of a $9.99/month or $29.99–$39/year mail-merge add-on.
            </p>
          </QuickAnswer>
          <UpdatedNote locale="en" route="addressLabels" />

          <section aria-labelledby="excel-answer-heading">
            <h2 id="excel-answer-heading">Print 100+ Avery 5160 labels from an Excel list without mail merge</h2>
            <p>
              You do not need Word mail merge, Google Docs, an add-on, or a subscription. The labels are laid out in your browser from the rows you
              paste.
            </p>
            <ol>
              <li>In Excel, select your address rows (name, street, city, state and ZIP can stay in separate columns) and copy them.</li>
              <li>Paste them into the Addresses box and choose Avery 5160 (30 labels per US Letter sheet). Each row becomes one label.</li>
              <li>
                Print the plain-paper test page at 100%, then download the labels PDF. The first 30 labels are free; a list of 100, 300 or 500
                addresses is a one-time $2.99 for 7 days of unlimited reprints, with no account and nothing that renews.
              </li>
            </ol>
          </section>

          <section aria-labelledby="compare-heading">
            <h2 id="compare-heading">TileStencil vs. Mail Merge Add-Ons, Word, and Avery Design &amp; Print</h2>
            <div className="pg-table-wrap">
              <table className="pg-table pg-table-stack">
                <caption>Paste-and-print Avery 5160 PDF vs. Google Docs add-ons, Word Mail Merge, and Avery Design &amp; Print</caption>
                <thead>
                  <tr>
                    <th scope="col">What matters</th>
                    <th scope="col">TileStencil 5160 PDF</th>
                    <th scope="col">Google Docs Label Add-Ons</th>
                    <th scope="col">Word Mail Merge</th>
                    <th scope="col">Avery Design &amp; Print</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Import from Excel / Sheets</th>
                    <td data-label="TileStencil 5160 PDF">Copy-paste rows or open CSV directly; no field mapping or add-on install</td>
                    <td data-label="Google Docs Label Add-Ons">Requires installing a Workspace add-on and granting Drive/Sheets permissions</td>
                    <td data-label="Word Mail Merge">Multi-step merge wizard; extra blank lines break layout easily</td>
                    <td data-label="Avery Design &amp; Print">Requires uploading your spreadsheet to an online account</td>
                  </tr>
                  <tr>
                    <th scope="row">Privacy</th>
                    <td data-label="TileStencil 5160 PDF">100% local in your browser; names and addresses never leave your device</td>
                    <td data-label="Google Docs Label Add-Ons">Reads Google Sheets through third-party add-on scopes</td>
                    <td data-label="Word Mail Merge">Local on desktop, requires licensed Office install</td>
                    <td data-label="Avery Design &amp; Print">Uploads address list to cloud servers</td>
                  </tr>
                  <tr>
                    <th scope="row">Alignment &amp; partial sheets</th>
                    <td data-label="TileStencil 5160 PDF">One-click plain-paper test page + 0.5 mm X/Y nudge + skip already-peeled labels</td>
                    <td data-label="Google Docs Label Add-Ons">Outputs a Docs table; nudging printer drift requires editing page margins</td>
                    <td data-label="Word Mail Merge">Fixed table margins; tricky to skip half-used sheets</td>
                    <td data-label="Avery Design &amp; Print">Online PDF export; shifting margins requires editing the template</td>
                  </tr>
                  <tr>
                    <th scope="row">Price</th>
                    <td data-label="TileStencil 5160 PDF">Up to 30 labels free (no account); full list $2.99 once for 7 days</td>
                    <td data-label="Google Docs Label Add-Ons">Typically $9.99/mo or $29.99–$39/yr subscription after a small trial</td>
                    <td data-label="Word Mail Merge">Requires Microsoft 365 subscription</td>
                    <td data-label="Avery Design &amp; Print">Free with mandatory account login</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2>How to print address labels</h2>
            <ol>
              {howToSteps.map((step) => (
                <li key={step.name}>
                  <b>{step.name}.</b> {step.text}
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2>Label sheets this template fits</h2>
            <ul>
              <li>
                <b>1 × 2-5/8 in, 30 per sheet:</b> Avery 5160, 5260, 8160, 8460. The usual address label.
              </li>
              <li>
                <b>1 × 4 in, 20 per sheet:</b> Avery 5161, 5261, 8161. Room for long names and company lines.
              </li>
              <li>
                <b>2 × 4 in, 10 per sheet:</b> Avery 5163, 5263, 8163. Shipping labels.
              </li>
              <li>
                <b>1/2 × 1-3/4 in, 80 per sheet:</b> Avery 5167, 5267, 8167. Return address labels; keep to three short lines.
              </li>
              <li>
                <b>A4:</b> L7160 and J8160 (63.5 × 38.1 mm, 21 per sheet), L7163 and J8163 (99.1 × 38.1 mm, 14 per sheet).
              </li>
            </ul>
            <p>Store-brand sheets that say &quot;same size as 5160&quot; on the pack use the same layout.</p>
          </section>

          <section>
            <h2>Tips for a clean print</h2>
            <ul>
              <li>Fan the label sheets before loading them and feed a few at a time, so they do not stick together.</li>
              <li>Laser sheets and inkjet sheets are different. Use the kind made for your printer or the ink will smear.</li>
              <li>Choose Centered for invitations and Left for everyday mail; long lines shrink on their own to stay inside the label.</li>
            </ul>
            <p>
              Printing something bigger than a sheet? See <Link href={localizedPath("en", "posterGuide")}>how to print an image across several pages</Link>.
            </p>
          </section>

          <h2>Frequently asked questions</h2>
          {faqItems.map((item) => (
            <div className="guide-faq-item" key={item.question}>
              <h3 className="guide-faq-question">{item.question}</h3>
              <p className="guide-faq-answer">{item.answer}</p>
            </div>
          ))}
          <p className="list-fits">
            Avery and its product numbers are trademarks of Avery Products Corporation. TileStencil is not affiliated with Avery; the numbers are used
            only to say which sheet layouts this template matches.
          </p>
          <p>Other office templates include <Link href={localizedPath("en", "avery5395")}>Avery 5395 name badges</Link>, <Link href={localizedPath("en", "placeCards")}>place cards</Link> and {" "}<Link href={localizedPath("en", "avery5366")}>Avery 5366 file folder labels</Link>.</p>
          <p>Mailing donor thank-you notes? Use the same donor names on your <Link href={localizedPath("en", "silentAuction")}>silent auction bid sheets</Link>.</p>
        </article>
      </LabelMakerApp>
    </>
  );
}
