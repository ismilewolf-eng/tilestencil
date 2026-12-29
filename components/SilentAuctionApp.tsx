"use client";

import { useMemo, useState, type ReactNode } from "react";
import { FullListOffer, useListAccess } from "@/components/FullListOffer";
import { usePostExportOffer } from "@/components/PostExportOffer";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { trackFunnelEvent } from "@/lib/funnel";
import { AUCTION_FREE, auctionBatch, auctionDefaults, auctionProblem, parseAuctionItems, type AuctionSettings } from "@/lib/silent-auction";
import { auctionPages, drawAuctionPage, rule, sectionNames, sections, stroke, type AuctionMode, type Section } from "@/lib/silent-auction-layout";
import { PT_MM } from "@/lib/sheets";
import styles from "./SilentAuctionApp.module.css";

const sample = [
  "Item,Donor,Value,Start,Increment,Buy Now,Description",
  "Lake cabin weekend,The Chen Family,650,225,25,850,Two nights for four guests with kayaks included.",
  "Dinner for two,Maple Bistro,120,,,,Three courses with dessert.",
  "Pottery workshop,Clay House,90,30,5,125,Two seats in a beginners class.",
  "Behind the scenes zoo tour,City Zoo,300,,,,Private tour for a family of four.",
  "Coffee tasting basket,Northside Roasters,75,,,,Local beans and a hand grinder.",
  "Family portraits,Oak Studio,250,,,,Outdoor session with five digital prints.",
].join("\n");

function Preview({ sheet, section }: { sheet: ReturnType<typeof drawAuctionPage>; section: Section }) {
  return <svg className={styles.paper} viewBox={"0 0 " + sheet.width + " " + sheet.height} role="img"
    aria-label={sectionNames[section] + ", first sheet"} fontFamily="Arial, Helvetica, sans-serif">
    {sheet.marks.map((mark, index) => {
      if (mark.kind === "box") return <rect key={index} x={mark.left} y={mark.top} width={mark.width} height={mark.height}
        fill={mark.fill ?? "none"} stroke={mark.fill ? "none" : rule} strokeWidth={stroke} />;
      if (mark.kind === "line") return <line key={index} x1={mark.left} y1={mark.top} x2={mark.right} y2={mark.bottom}
        stroke={rule} strokeWidth={stroke} strokeDasharray={mark.dashed ? "2 1.5" : undefined} />;
      return <text key={index} x={mark.left} y={mark.top} fontSize={mark.size * PT_MM} fontWeight={mark.bold ? 700 : 400} fill={mark.color}>{mark.content}</text>;
    })}
  </svg>;
}

export function SilentAuctionApp({ children }: { children: ReactNode }) {
  const access = useListAccess("silent-auction");
  const offer = usePostExportOffer();
  const [raw, setRaw] = useState(sample);
  const [start, setStart] = useState("101");
  const [settings, setSettings] = useState(auctionDefaults);
  const [section, setSection] = useState<Section>("bid-sheets");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const { items, error } = useMemo(() => {
    try { return { items: parseAuctionItems(raw, Number(start)), error: "" }; }
    catch (issue) { return { items: [], error: issue instanceof Error ? issue.message : "Check the item list." }; }
  }, [raw, start]);
  const total = items.length;
  const limited = total > AUCTION_FREE && !access.unlimited;
  const problem = error || auctionProblem(items, settings);
  const disabled = !!problem || busy;
  const batch = auctionBatch(items, access.unlimited);
  const pages = problem ? [] : auctionPages(batch, section);
  const sheet = pages.length ? drawAuctionPage(pages[0], settings, 1, pages.length) : null;
  const paper = settings.paper === "letter" ? "US Letter · 8.5 × 11 in" : "A4 · 210 × 297 mm";

  function resetStatus() { setStatus(""); offer.dismiss(); }
  function changeList(value: string) { setRaw(value); resetStatus(); }
  function update(changes: Partial<AuctionSettings>) { setSettings({ ...settings, ...changes }); resetStatus(); }
  async function openCsv(file?: File) {
    if (!file) return;
    try { changeList(await file.text()); }
    catch { setStatus("Could not open that file. Paste the spreadsheet rows instead."); }
  }
  async function download(scope: "free" | "all", mode: AuctionMode = "pack") {
    if (disabled) return;
    setBusy(true);
    setStatus("");
    try {
      const { exportAuctionPdf } = await import("@/lib/silent-auction-pdf");
      const count = await exportAuctionPdf(scope === "all" ? items : batch, settings, mode);
      setStatus("Downloaded " + count + (count === 1 ? " page" : " pages") + ". Print at 100% / Actual Size.");
      if (scope === "free" && !access.purchased) {
        trackFunnelEvent("free_pdf_export");
        if (limited) offer.show();
      }
    } catch { setStatus("Could not make the PDF. Try a smaller batch or reload and paste again."); }
    finally { setBusy(false); }
  }

  return <div className="site-shell" lang="en">
    <a href="#workspace" className="skip-link">Skip to the generator</a>
    <SiteHeader locale="en" route="silentAuction" />
    <main className="workspace" id="workspace">
      <section className="intro">
        <div><p className="eyebrow">FUNDRAISER PRINT SHOP</p><h1>Silent Auction Bid Sheet Maker</h1>
          <p className="intro-copy">Paste your item list once. Print bid sheets, table cards, a catalog and a checkout tally with matching numbers.</p></div>
        <div className="privacy-note"><div><strong>First 5 items free</strong><span>No watermark or account. Your list stays in this browser. Full event: $2.99 once for 7 days.</span></div></div>
      </section>
      <div className="stocking-bench">
        <section className="grid-card stocking-preview">
          <p className="section-kicker">WHAT PRINTS</p><h2>Sheet 1 preview</h2>
          <div className={styles.tabs} role="group" aria-label="Preview section">
            {sections.map(key => <button key={key} type="button" aria-pressed={section === key} onClick={() => setSection(key)}>{sectionNames[key]}</button>)}
          </div>
          {sheet ? <Preview sheet={sheet} section={section} /> : <p>{problem}</p>}
          <p className="grid-note">{paper} · Print at 100% / Actual Size.{section === "display-cards" && " Cut the outlines and fold on the dashed lines."}</p>
        </section>
        <section className="grid-card stocking-settings">
          <h2>Auction items</h2>
          <label className="list-field" htmlFor="auction-list">Paste from Excel or Google Sheets
            <small>Item, Donor, Value, Start, Increment, Buy Now, Number, Description. Only the title is required. Include headers to reorder columns.</small>
          </label>
          <textarea className="list-textarea" id="auction-list" value={raw} wrap="off" spellCheck={false} rows={7}
            onFocus={event => { if (raw === sample) event.currentTarget.select(); }} onChange={event => changeList(event.target.value)} />
          <div className={styles.actions}>
            <label>Open CSV<input type="file" accept=".csv,text/csv,.tsv" onChange={event => {
              void openCsv(event.target.files?.[0]); event.target.value = "";
            }} /></label>
            <button type="button" onClick={() => changeList("")}>Clear list</button>
            <button type="button" onClick={() => changeList(sample)}>Use sample</button>
          </div>
          <label className="list-field">Event title<input className="list-input" value={settings.event} onChange={event => update({ event: event.target.value })} /></label>
          <div className={styles.pair}>
            <label className="list-field">First item #<input className="list-input" type="number" min={1} max={999999} value={start} onChange={event => { setStart(event.target.value); resetStatus(); }} /></label>
            <label className="list-field">Paper<select className="list-select" value={settings.paper} onChange={event => update({ paper: event.target.value as AuctionSettings["paper"] })}>
              <option value="letter">US Letter</option><option value="a4">A4</option></select></label>
          </div>
          <details className="list-advanced">
            <summary className={styles.summary}>Organization, closing time and bid rows</summary>
            <label className="list-field">Organization<input className="list-input" value={settings.organization} onChange={event => update({ organization: event.target.value })} /></label>
            <label className="list-field">Bidding closes<input className="list-input" value={settings.close} onChange={event => update({ close: event.target.value })} /></label>
            <label className="list-field">Rules<input className="list-input" value={settings.rules} onChange={event => update({ rules: event.target.value })} /></label>
            <label className="list-field">Bid rows<select className="list-select" value={settings.lineCount} onChange={event => update({ lineCount: Number(event.target.value) as AuctionSettings["lineCount"] })}>
              {[12, 16, 20].map(count => <option key={count}>{count}</option>)}</select></label>
            <label className="list-field">Bidder details<select className="list-select" value={settings.bidder} onChange={event => update({ bidder: event.target.value as AuctionSettings["bidder"] })}>
              <option value="number">Bidder # &amp; Name</option><option value="phone">Name &amp; Phone</option></select></label>
          </details>
          <label className={styles.check}><input type="checkbox" checked={settings.prefill} onChange={event => update({ prefill: event.target.checked })} />Pre-fill bid amounts</label>
          {problem ? <p role="alert" className={styles.error}>{problem}</p> : <p className={styles.count}>
            {limited ? "Free: first 5 of " + total + " items" : total + (total === 1 ? " item" : " items")} · {auctionPages(batch, "pack").length} pages · {paper}
          </p>}
          <button type="button" className="primary-button export-button" disabled={disabled} onClick={() => void download("free")}>
            {busy ? "Making PDF..." : "Download Complete Print Pack (All 4)"}</button>
          <div className={styles.exports}>
            {sections.map(key => <button type="button" key={key} disabled={disabled} onClick={() => void download("free", key)}>
              {key === "bid-sheets" ? "Bid Sheets only" : key === "display-cards" ? "Display Cards" : sectionNames[key]}</button>)}
          </div>
          {status && <p role="status">{status}</p>}
          {!problem && <FullListOffer access={access} total={total} free={AUCTION_FREE} noun="items" offer={offer} onPaid={() => void download("all")} />}
        </section>
      </div>
      {children}
    </main>
    <SiteFooter locale="en" />
  </div>;
}
