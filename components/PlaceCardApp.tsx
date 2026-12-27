"use client";

import { useEffect, useMemo, useState } from "react";
import { FullListOffer, useListAccess } from "@/components/FullListOffer";
import { usePostExportOffer } from "@/components/PostExportOffer";
import { trackFunnelEvent } from "@/lib/funnel";
import { verifyPlaceCardPass } from "@/lib/waffo-recovery";
import { FREE_CARDS, cardLayout, cardPosition, lettering, parseGuests, printableCards, readCardDraft, saveCardDraft, type CardDraft, type Format, type Paper } from "@/lib/place-cards";
import { PT_MM, unprintable } from "@/lib/sheets";
import styles from "./PlaceCardApp.module.css";

const sample = `Name,Table,Meal
Elena Rossi,3,Salmon
Noah Brooks,3,Vegan
Sophie Martin,4,Chicken
James Chen,4,Salmon`;

const initial: CardDraft = { text: sample, escort: false, format: "tent4", paper: "letter", script: false };

export function PlaceCardApp() {
  const access = useListAccess("place-cards");
  const offer = usePostExportOffer();
  const [draft, setDraft] = useState(initial);
  const [storageError, setStorageError] = useState(false);
  const { text, escort, format, paper, script } = draft;
  useEffect(() => {
    const saved = readCardDraft();
    if (saved) setDraft(saved);
  }, []);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const guests = useMemo(() => parseGuests(text, escort), [text, escort]);
  const total = guests.length;
  const layout = cardLayout(paper, format);
  const pages = Math.ceil(total / layout.per);
  const limited = total > FREE_CARDS && !access.unlimited;
  const bad = unprintable(guests.map(g => [g.name, g.table, g.meal]));
  const problem = bad.length ? `Replace unsupported characters with Latin letters to print: ${bad.slice(0, 12).join(" ")}`
    : guests.some(g => !g.name) ? "Enter a name in the first column of each row."
    : script && guests.some(g => /[ƒ†‡‰ŠŽšžŸ\u00ad]/.test(g.name)) ? "Switch to Classic to print all characters in these names."
    : guests.some(g => lettering(layout, g, script).some(line => line.pt < 5)) ? "Shorten very long names or meal labels to fit the card."
    : "";

  function update(change: Partial<CardDraft>) {
    const next = { ...draft, ...change };
    setDraft(next);
    setStorageError(!saveCardDraft(next.text ? next : null));
    setStatus("");
    offer.dismiss();
  }
  async function load(file?: File) {
    if (!file) return;
    setBusy(true);
    try { update({ text: await file.text() }); }
    catch { setStatus("Could not read the CSV. Paste your rows instead."); }
    finally { setBusy(false); }
  }
  async function download() {
    if (busy || !total || problem) return;
    const batch = printableCards(guests, access.unlimited);
    setBusy(true);
    setStatus("");
    try {
      if (batch.length > FREE_CARDS && !await verifyPlaceCardPass().catch(() => false)) {
        setStatus("Could not verify the full-list pass. Check your connection and payment status before trying again.");
        return;
      }
      const { exportPlaceCards } = await import("@/lib/place-cards-pdf");
      await exportPlaceCards(batch, paper, format, script);
      setStatus(`PDF ready for ${batch.length} ${batch.length === 1 ? "guest" : "guests"}. Print at 100% / Actual Size.`);
      if (!access.unlimited) trackFunnelEvent("free_pdf_export");
      if (limited && access.price) offer.show();
    } catch (e) {
      setStatus(e instanceof Error && e.message === "too long" ? "Shorten long names or meal labels, then try again."
        : "Could not make the PDF. Try Classic lettering or reload the page.");
    } finally { setBusy(false); }
  }

  return <>
    <header className={styles.heading}>
      <h1>Place card template</h1>
      <p>Print 10 cards free, no watermark. Your list and layout stay in this tab until you close it or select Clear list.</p>
      {storageError && <p role="alert">Tab storage unavailable. Keep this page open and keep a copy of your list.</p>}
    </header>
    <div className={styles.bench}>
      <section className={`grid-card ${styles.panel}`} aria-label="Guest list and card settings">
        <fieldset className="radio-fieldset" disabled={busy}>
          <legend>Card type</legend>
          <div className="segmented-control">
            {["Place Cards", "Escort Cards"].map((label, i) => <label key={label}>
              <input type="radio" name="mode" checked={escort === !!i} onChange={() => update({ escort: !!i })} />
              <span>{label}</span>
            </label>)}
          </div>
        </fieldset>
        <label className="list-field" htmlFor="guest-list">Guest list
          <small>One name per row. Table and meal are optional.</small>
        </label>
        <textarea disabled={busy} id="guest-list" className="list-textarea" rows={3} spellCheck={false} autoComplete="off"
          value={text} placeholder={sample} onFocus={e => { if (text === sample) e.target.select(); }}
          onChange={e => update({ text: e.target.value })} />
        <div className={styles.actions}>
          <label>Open CSV<input disabled={busy} type="file" accept=".csv,text/csv" onChange={e => {
            void load(e.target.files?.[0]); e.target.value = "";
          }} /></label>
          <button disabled={busy} type="button" className="text-button" onClick={() => update(text ? { ...initial, text: "" } : initial)}>{text ? "Clear list" : "Use sample"}</button>
        </div>
        {escort && <p className="grid-note">Sorted A–Z by surname.{guests.some(g => !g.table) && " Some guests have no table number."}</p>}
        <label className="list-field">Layout
          <select disabled={busy} className="list-select" value={format} onChange={e => update({ format: e.target.value as Format })}>
            <option value="tent4">Tent cards · 4 per sheet</option>
            <option value="tent6">Tent cards · 6 per sheet</option>
            <option value="flat">Flat cards · 10 per sheet</option>
          </select>
        </label>
        <div className={styles.pair}>
          <label className="list-field">Paper
            <select disabled={busy} className="list-select" value={paper} onChange={e => update({ paper: e.target.value as Paper })}>
              <option value="letter">US Letter</option><option value="a4">A4</option>
            </select>
          </label>
          <label className="list-field">Lettering
            <select disabled={busy} className="list-select" value={script ? "script" : "classic"} onChange={e => update({ script: e.target.value === "script" })}>
              <option value="classic">Classic</option><option value="script">Great Vibes</option>
            </select>
          </label>
        </div>
        {problem && <p role="alert" className="status-message is-error">{problem}</p>}
        <p className={styles.count} aria-live="polite">{total} {total === 1 ? "card" : "cards"} · {pages} {pages === 1 ? "sheet" : "sheets"} total</p>
        <button className="primary-button export-button" type="button" disabled={busy || !!problem || !total}
          data-delivery={access.purchased ? "placecard:" + access.slug : undefined} onClick={() => void download()}>
          {busy ? "Making PDF…" : limited ? "Download first 10 cards (free)" : access.purchased ? "Paid · Download full PDF" : "Download cards PDF"}
        </button>
        {status && <p role="status" className="grid-note">{status}</p>}
        {limited && access.ready && !access.price && <p className="grid-note">Full-list checkout is unavailable. You can still print the first 10 cards for free.</p>}
        <FullListOffer disabled={!!problem || busy} offer={offer} access={access} total={total} free={FREE_CARDS} noun="cards" />
      </section>
      <section className={`grid-card ${styles.preview}`}>
        <div className={styles.caption}><h2>{total ? "Sheet 1 preview" : "Sheet preview"}</h2><span>{layout.width.toFixed(2)} × {layout.faceH.toFixed(2)} mm {layout.folded ? "folded" : "flat"}</span></div>
        <svg viewBox={`0 0 ${layout.pageW} ${layout.pageH}`} role="img" aria-label="First sheet with cut and fold guides">
          {guests.slice(0, layout.per).map((guest, i) => {
            const { x, y, faces } = cardPosition(layout, i);
            return <g key={i}>
              <rect x={x} y={y} width={layout.width} height={layout.height} fill="none" stroke="#99948b" strokeWidth=".3" />
              {layout.folded && <path d={`M${x} ${y + layout.faceH}h${layout.width}`} stroke="#99948b" strokeWidth=".3" strokeDasharray="2 1.5" />}
              {faces.map(face => <g key={face.angle} transform={`translate(${face.x} ${face.y}) rotate(${face.angle})`}>
                {lettering(layout, guest, script).map(line => <text key={line.baseline} textAnchor="middle" y={line.baseline}
                  fontFamily={line.name ? (script ? "GreatVibes, serif" : "Times New Roman, serif") : "Helvetica, sans-serif"}
                  fontSize={line.pt * PT_MM} fill={line.name ? "#22201b" : "#704027"}>{line.text}</text>)}
              </g>)}
            </g>;
          })}
          {!total && <text x="50%" y="50%" textAnchor="middle" fontSize="6">Add a name to preview your cards</text>}
        </svg>
        <p className="grid-note">Print at <strong>100% / Actual Size</strong>. Cut solid lines.{layout.folded && " Fold on dashes so both names face out."}</p>
      </section>
    </div>
  </>;
}
