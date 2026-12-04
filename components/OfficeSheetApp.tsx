"use client";

import { useMemo, useState, type ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FullListOffer, useListAccess } from "@/components/FullListOffer";
import { usePostExportOffer } from "@/components/PostExportOffer";
import { trackFunnelEvent } from "@/lib/funnel";
import { AVERY_5366_FORMAT, AVERY_5395_FORMAT, BADGE_ACCENTS, BADGE_FREE, BADGE_MAX, FOLDER_LABEL_FREE,
  FOLDER_LABEL_MAX, FOLDER_STRIPE_HEX, parseBadges, parseFolderLabels, badgeQrPayload, badgeShapes, folderShapes,
  type BadgeStyle, type FolderStyle, type Shape } from "@/lib/avery-office";
import { estimateWidthAt1pt, fitFontPt, labelPosition, perSheet, PT_MM, sheetCount, unprintable } from "@/lib/sheets";
import type { LabelFont } from "@/lib/sheets-pdf";

interface Copy { eyebrow: string; title: string; intro: string; privacyTitle: string; privacyCopy: string; sample: string }

function PreviewShape({ shape }: { shape: Shape }) {
  if (shape.kind === "rect") return <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} fill={shape.color} />;
  if (shape.kind === "qr") {
    const path = shape.data.map((row, y) => row.map((dark, x) => dark ? `M${x} ${y}h1v1h-1z` : "").join("")).join("");
    return <path transform={`translate(${shape.x} ${shape.y}) scale(${shape.module})`} d={path} fill="black" />;
  }
  const pt = fitFontPt([shape.text], shape.w, 30, shape.maxPt, estimateWidthAt1pt, shape.minPt);
  return <text x={shape.x + (shape.center ? shape.w / 2 : 0)} y={shape.y} fontSize={pt * PT_MM}
    textAnchor={shape.center ? "middle" : "start"} fontWeight={shape.bold ? "bold" : "normal"} fill={shape.color}
    textLength={Math.min(shape.w, estimateWidthAt1pt(shape.text) * pt)} lengthAdjust="spacingAndGlyphs">{shape.text}</text>;
}

export function OfficeSheetApp({ model, copy, children }: { model: "5395" | "5366"; copy: Copy; children?: ReactNode }) {
  const badge = model === "5395";
  const format = badge ? AVERY_5395_FORMAT : AVERY_5366_FORMAT;
  const free = badge ? BADGE_FREE : FOLDER_LABEL_FREE;
  const max = badge ? BADGE_MAX : FOLDER_LABEL_MAX;
  const noun = badge ? "badges" : "labels";
  const access = useListAccess(`avery-${model}`);
  const offer = usePostExportOffer();
  const [text, setText] = useState(copy.sample);
  const [font, setFont] = useState<LabelFont>("helvetica");
  const [badgeStyle, setBadgeStyle] = useState<BadgeStyle>({ eventBanner: "", accentColor: "navy", showQr: false, align: "center" });
  const [folderStyle, setFolderStyle] = useState<FolderStyle>({ stripeMode: "auto", allCaps: false, boldTitle: true });
  const [skipText, setSkipText] = useState("0");
  const [offsetX, setOffsetX] = useState("0");
  const [offsetY, setOffsetY] = useState("0");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const badges = useMemo(() => badge ? parseBadges(text) : [], [badge, text]);
  const labels = useMemo(() => badge ? [] : parseFolderLabels(text), [badge, text]);
  const total = badge ? badges.length : labels.length;
  const bad = useMemo(() => unprintable(badge ? [[badgeStyle.eventBanner], ...badges.map(b => [b.name, b.role, b.org])] : labels.map(l => [l.title, l.subtitle])), [badge, badges, labels, badgeStyle.eventBanner]);
  const longQr = useMemo(() => badgeStyle.showQr && badges.some(b => Array.from(badgeQrPayload(b)).length > 200), [badges, badgeStyle.showQr]);
  const per = perSheet(format);
  const skip = Math.min(per - 1, Math.max(0, Math.floor(Number(skipText) || 0)));
  const nudge = (s: string) => Math.min(5, Math.max(-5, Number(s) || 0));
  const pages = sheetCount(format, total, skip);
  const limited = total > free && !access.unlimited;
  const disabled = busy || !total || total > max || !!bad.length;

  async function download(mode: "free" | "all" | "test") {
    if (disabled) return;
    const count = mode === "free" && limited ? free : mode === "test" ? per - skip : total;
    const options = { font, skip, offsetX: nudge(offsetX), offsetY: nudge(offsetY), outlines: mode === "test" };
    setBusy(true);
    try {
      const { exportBadgesPdf, exportFolderLabelsPdf } = await import("@/lib/avery-office-pdf");
      const sheets = badge ? await exportBadgesPdf({ ...options, ...badgeStyle, badges: badges.slice(0, count) })
        : await exportFolderLabelsPdf({ ...options, ...folderStyle, labels: labels.slice(0, count) });
      setStatus(`Downloaded ${sheets} ${sheets === 1 ? "sheet" : "sheets"}. Print at 100% (Actual Size).`);
      if (mode === "free") {
        trackFunnelEvent("free_pdf_export");
        if (limited) offer.show();
      }
    } catch { setStatus("The PDF could not be made. Try a smaller batch or reload and try again."); }
    finally { setBusy(false); }
  }

  function updateText(value: string) { setText(value); setStatus(""); offer.dismiss(); }
  async function openCsv(file?: File) {
    if (!file) return;
    try { updateText(await file.text()); }
    catch { setStatus("Could not read that file. Paste the spreadsheet rows instead."); }
  }

  return <div className="site-shell" lang="en">
    <a href="#workspace" className="skip-link">Skip to the template</a>
    <SiteHeader locale="en" route={badge ? "avery5395" : "avery5366"} />
    <main className="workspace" id="workspace">
      <section className="intro">
        <div><p className="eyebrow">{copy.eyebrow}</p><h1>{copy.title}</h1><p className="intro-copy">{copy.intro}</p></div>
        <div className="privacy-note"><div><strong>{copy.privacyTitle}</strong><span>{copy.privacyCopy}</span></div></div>
      </section>
      <div className="stocking-bench">
        <section className="grid-card stocking-preview">
          <p className="section-kicker">WHAT PRINTS</p><h2>Sheet 1 preview</h2>
          <svg className="office-preview" viewBox={`0 0 ${format.pageW} ${format.pageH}`} role="img" aria-label={`First US Letter sheet of ${noun}`}
            fontFamily={{ helvetica: "Arial", times: "Times New Roman", courier: "Courier New" }[font]}>
            {Array.from({ length: per }, (_, slot) => {
              const { x, y } = labelPosition(format, slot);
              const i = slot - skip;
              const shapes = i < 0 || i >= total ? [] : badge ? badgeShapes(badges[i], badgeStyle) : folderShapes(labels[i], folderStyle);
              return <g key={slot} transform={`translate(${x + nudge(offsetX)} ${y + nudge(offsetY)})`}>
                <rect width={format.labelW} height={format.labelH} rx={badge ? 4.7625 : 1.5875} fill={i < 0 ? "#eeeeee" : "white"} stroke="#aaaaaa" strokeWidth={0.3} />
                {shapes.map((shape, n) => <PreviewShape key={n} shape={shape} />)}
              </g>;
            })}
          </svg>
          <p className="grid-note">US Letter · {format.name} · {per} per sheet. Print at 100% / Actual Size.</p>
        </section>
        <section className="grid-card stocking-settings">
          <h2>{badge ? "Attendee list" : "Folder list"}</h2>
          <label className="list-field" htmlFor="office-list">{badge ? "Name, role, organization, optional QR value" : "Title, optional subtitle and color"}</label>
          <textarea id="office-list" className="list-textarea" rows={7} value={text} spellCheck={false}
            onFocus={() => { if (text === copy.sample) updateText(""); }} onChange={e => updateText(e.target.value)} />
          <label className="list-upload">or open a CSV file<input type="file" accept=".csv,text/csv" onChange={e => void openCsv(e.target.files?.[0])} /></label>
          {badge ? <>
            <label className="list-field">Event banner<input className="list-select" value={badgeStyle.eventBanner} onChange={e => setBadgeStyle({ ...badgeStyle, eventBanner: e.target.value })} /></label>
            <label className="list-field">Top color bar<select className="list-select" value={badgeStyle.accentColor} onChange={e => setBadgeStyle({ ...badgeStyle, accentColor: e.target.value as BadgeStyle["accentColor"] })}>
              {Object.keys(BADGE_ACCENTS).map(color => <option key={color}>{color}</option>)}</select></label>
            <label><input type="checkbox" checked={badgeStyle.showQr} onChange={e => setBadgeStyle({ ...badgeStyle, showQr: e.target.checked })} /> Include check-in QR code</label>
            <label className="list-field">Text alignment<select className="list-select" value={badgeStyle.showQr ? "left" : badgeStyle.align} disabled={badgeStyle.showQr}
              onChange={e => setBadgeStyle({ ...badgeStyle, align: e.target.value as BadgeStyle["align"] })}><option>left</option><option>center</option></select></label>
          </> : <>
            <label className="list-field">Left color stripe<select className="list-select" value={folderStyle.stripeMode}
              onChange={e => setFolderStyle({ ...folderStyle, stripeMode: e.target.value as FolderStyle["stripeMode"] })}>
              <option value="auto">By 3rd column</option><option value="none">None</option>
              {Object.entries(FOLDER_STRIPE_HEX).map(([key, c]) => <option key={key} value={key}>{c.label}</option>)}</select></label>
            <label><input type="checkbox" checked={folderStyle.boldTitle} onChange={e => setFolderStyle({ ...folderStyle, boldTitle: e.target.checked })} /> Bold title</label>
            <label><input type="checkbox" checked={folderStyle.allCaps} onChange={e => setFolderStyle({ ...folderStyle, allCaps: e.target.checked })} /> ALL CAPS</label>
          </>}
          <label className="list-field">Lettering<select className="list-select" value={font} onChange={e => setFont(e.target.value as LabelFont)}>
            <option>helvetica</option><option>times</option><option>courier</option></select></label>
          <details className="list-advanced">
              <summary>Partly used sheet, or print slightly off?</summary>
              <div className="list-advanced-grid">
                <label className="gb-input">
                  <span>{badge ? "Badges" : "Labels"} already used on sheet 1</span>
                  <span className="gb-input-box">
                    <input type="number" inputMode="numeric" min={0} max={per - 1} step={1} value={skipText} onChange={(event) => setSkipText(event.target.value)} />
                  </span>
                </label>
                <label className="gb-input">
                  <span>Move right</span>
                  <span className="gb-input-box">
                    <input type="number" inputMode="decimal" min={-5} max={5} step={0.5} value={offsetX} onChange={(event) => setOffsetX(event.target.value)} />
                    <span aria-hidden="true">mm</span>
                  </span>
                </label>
                <label className="gb-input">
                  <span>Move down</span>
                  <span className="gb-input-box">
                    <input type="number" inputMode="decimal" min={-5} max={5} step={0.5} value={offsetY} onChange={(event) => setOffsetY(event.target.value)} />
                    <span aria-hidden="true">mm</span>
                  </span>
                </label>
              </div>
              <p className="list-fits">Use a negative number to move left or up. Print the test page first to see how far your printer is off.</p>
            </details>
          <p>{total} {noun} · {pages} sheets · {per} per sheet</p>
          {total > max && <p role="alert">Split your list into batches of up to {max}.</p>}
          {!!bad.length && <p role="alert">The print font cannot display {bad.slice(0, 12).join(" ")}. Replace these characters to print.</p>}
          {longQr && <p role="status">QR values are limited to 200 characters. Shorten long links to keep the full destination.</p>}
          <button type="button" className="primary-button export-button" disabled={disabled} onClick={() => void download("free")}>
            {limited ? `Download first ${free} ${noun} (free)` : `Download ${noun} PDF`}</button>
          <button type="button" className="secondary-button export-button" disabled={disabled} onClick={() => void download("test")}>Test page with outlines</button>
          {status && <p role="status">{status}</p>}
          {!disabled && <FullListOffer access={access} total={total} free={free} noun={noun} offer={offer} onPaid={() => void download("all")} />}
        </section>
      </div>
      {children}
    </main>
    <SiteFooter locale="en" />
  </div>;
}
