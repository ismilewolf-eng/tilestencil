import type { Metadata } from "next";
import Link from "next/link";
import { FaqJsonLd } from "@/components/JsonLd";
import { GingerbreadManApp } from "@/components/GingerbreadManApp";
import { QuickAnswer } from "@/components/QuickAnswer";
import { languageAlternates, localizedPath } from "@/lib/locale";

const TITLE = "Free Gingerbread Man & Girl Template – Printable in Any Size";
const DESCRIPTION =
  "Free printable gingerbread girl and boy templates: 4 in cookie, 7 in craft, 14 in poster, 2 ft large, 3 ft door or any size, with or without face, bow and buttons. US Letter or A4.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "gingerbread man template",
    "gingerbread girl template",
    "gingerbread girl and boy template",
    "gingerbread man template printable",
    "gingerbread man outline",
    "large gingerbread man template",
    "2 ft gingerbread man template",
    "life size gingerbread man template",
    "gingerbread man cookie template",
    "gingerbread man cut out",
  ],
  alternates: {
    canonical: "/gingerbread-man-template",
    languages: languageAlternates("gingerbreadMan"),
  },
  openGraph: {
    locale: "en_US",
    title: TITLE,
    description: DESCRIPTION,
    url: "/gingerbread-man-template",
  },
};

const faqItems = [
  {
    question: "Can I print both a gingerbread boy and a gingerbread girl?",
    answer:
      "Yes. Switch Style between Boy and Girl in the tool above to print matching gingerbread girl and boy templates at the exact same height—for example, a matching 2 ft tall pair (24 inches each). The boy keeps the classic silhouette and three buttons; the girl adds a flared dress skirt, hair bow, eyelashes and dress trim.",
  },
  {
    question: "What size gingerbread man or girl template should I print?",
    answer:
      "For cookies, 4 inches tall fits four to a sheet. A 7 inch figure fills one page and suits paper crafts, felt ornaments and coloring. For bulletin boards, 14 inches (3–4 sheets) is easy to see across a room, 2 ft (24 inches, 8 sheets) makes a bold matching boy-and-girl display, and 3 ft (14 sheets) covers most of a classroom door. Choose Custom for any height from 2 inches to 6 feet.",
  },
  {
    question: "How do I print a 2 ft or 3 ft gingerbread man or girl for a door or wall?",
    answer:
      "Choose Large (2 ft) or Door (3 ft)—or type any custom height—then download the PDF and print it at 100% (Actual Size). The figure is split across numbered sheets with corner marks; trim each sheet on the marks, overlap the edges and tape them together in order. A 2 ft figure takes 8 US Letter or A4 sheets, and a 3 ft figure takes 14 sheets. Trace it onto brown kraft paper or poster board and cut it out.",
  },
  {
    question: "Can I use the template to cut gingerbread cookies?",
    answer:
      "Yes. Print the 4 inch size (Boy or Girl), cut one figure out of card stock and lay it on the rolled dough, then cut around it with a small sharp knife. Chill the cut cookies for 10 minutes before baking so the arms, legs and bow keep their shape. Untick the face and buttons checkbox if you want a plain outline to pipe your own icing.",
  },
  {
    question: "Is there a version without the face, bow lines and buttons?",
    answer:
      "Yes. Untick Face and buttons (or Face, bow and buttons for the girl) to print a clean silhouette outline, which works best for kids to decorate, for tracing onto fabric or felt, and for cookie templates.",
  },
  {
    question: "How do I check that it printed at the right size?",
    answer:
      "Every PDF has a 1 inch square and a 5 cm bar. Measure one after printing. If it is smaller, the printer was set to Fit to page or Shrink; change the scale to 100% or Actual Size and print again.",
  },
];

export default function GingerbreadManTemplatePage() {
  return (
    <>
      <FaqJsonLd items={faqItems} />
      <GingerbreadManApp>
        <article className="app-guide">
          <QuickAnswer heading="Free gingerbread man and girl template">
            <p>
              This free printable gingerbread girl and boy template prints on a home printer, on US Letter or A4, at the exact height you choose. No
              sign-up. Switch between the classic Boy and the Girl (with dress and hair bow) in one click. Four 4 inch figures fit on one sheet; a 7
              inch figure fills a page.
            </p>
            <p>
              Bigger presets—14 inches for a bulletin board, 2 ft (24 in) for matching boy-and-girl cutouts, or 3 ft for a classroom door—print across
              several sheets at actual size so you can tape them together. Print with the face, bow details and buttons, or as a plain outline to
              decorate.
            </p>
          </QuickAnswer>

          <section>
            <h2>Gingerbread man &amp; girl sizes</h2>
            <div className="pg-table-wrap">
              <table className="pg-table pg-table-figures">
                <thead>
                  <tr>
                    <th scope="col">Size</th>
                    <th scope="col">Height</th>
                    <th scope="col">US Letter</th>
                    <th scope="col">Good for</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Cookie</th>
                    <td data-label="Height">4 in (10 cm)</td>
                    <td data-label="US Letter">4 per sheet</td>
                    <td data-label="Good for">Cookie templates, gift tags, garlands</td>
                  </tr>
                  <tr>
                    <th scope="row">Craft</th>
                    <td data-label="Height">7 in (18 cm)</td>
                    <td data-label="US Letter">1 per sheet</td>
                    <td data-label="Good for">Coloring, felt ornaments, paper dolls</td>
                  </tr>
                  <tr>
                    <th scope="row">Poster</th>
                    <td data-label="Height">14 in (36 cm)</td>
                    <td data-label="US Letter">3–4 sheets</td>
                    <td data-label="Good for">Bulletin boards, window displays</td>
                  </tr>
                  <tr>
                    <th scope="row">Large</th>
                    <td data-label="Height">2 ft (61 cm)</td>
                    <td data-label="US Letter">8 sheets</td>
                    <td data-label="Good for">Matching gingerbread girl and boy cutouts, porch signs</td>
                  </tr>
                  <tr>
                    <th scope="row">Door</th>
                    <td data-label="Height">3 ft (91 cm)</td>
                    <td data-label="US Letter">14 sheets</td>
                    <td data-label="Good for">Classroom doors, walls, yard cutouts</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2>Ideas for the template</h2>
            <ul>
              <li>
                <b>Matching 2 ft gingerbread girl and boy:</b> print both Boy and Girl at the 2 ft (24 in) preset (8 sheets each) to frame a doorway,
                fireplace or holiday photo backdrop at matching scale.
              </li>
              <li>
                <b>Classroom door:</b> print the 3 foot size, trace it onto brown kraft paper and let the class add buttons, icing and their names, or
                make one small figure per student with the 7 inch size.
              </li>
              <li>
                <b>Gingerbread man story:</b> print a sheet of 4 inch figures for retelling the story, and hide them around the school for a gingerbread
                hunt.
              </li>
              <li>
                <b>Felt ornaments:</b> cut two layers of brown felt from the 4 or 7 inch outline, stitch around the edge with white thread and stuff
                lightly.
              </li>
              <li>
                <b>Yard and porch decorations:</b> print a custom size of up to 6 feet, transfer it to plywood with carbon paper and cut it with a
                jigsaw.
              </li>
            </ul>
            <p>
              Making a whole gingerbread scene? The <Link href={localizedPath("en", "gingerbreadHouse")}>gingerbread house template</Link> prints the walls
              and roof at any size, and the <Link href={localizedPath("en", "christmasStencils")}>free Christmas stencils</Link> include a gingerbread man
              stencil with bridges for painting.
            </p>
          </section>

          <h2>Frequently asked questions</h2>
          {faqItems.map((item) => (
            <div className="guide-faq-item" key={item.question}>
              <h3 className="guide-faq-question">{item.question}</h3>
              <p className="guide-faq-answer">{item.answer}</p>
            </div>
          ))}
        </article>
      </GingerbreadManApp>
    </>
  );
}
