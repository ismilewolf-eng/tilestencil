#!/usr/bin/env node
/**
 * Read-only CLI to view daily per-page anonymous conversion funnel counts from Cloudflare KV.
 *
 * Usage:
 *   node scripts/funnel-report.mjs                 # Last 14 UTC days
 *   node scripts/funnel-report.mjs --days 7        # Last 7 UTC days
 *   node scripts/funnel-report.mjs --date 2026-11-28
 *   node scripts/funnel-report.mjs --route /christmas-stocking-pattern
 *   node scripts/funnel-report.mjs --product pack --json
 */

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const NAMESPACE_ID = process.env.TILESTENCIL_KV_ID || "9724b900c59d4c4e9d7eb610fee47115";
const PRODUCTS = ["pack", "sheet", "svg", "list", "placecard"];
const EVENTS = ["free_pdf_export", "post_export_offer_shown", "paywall_open", "checkout_paypal_click", "checkout_waffo_click", "unlock_complete"];
const WRANGLER_BIN = resolve(process.cwd(), "node_modules/wrangler/bin/wrangler.js");

function parseArgs(argv) {
  const opts = { days: 14, date: null, route: null, device: "all", product: "all", json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") opts.json = true;
    else if (arg === "--days" && argv[i + 1]) opts.days = Math.max(1, Number.parseInt(argv[++i], 10) || 14);
    else if (arg === "--device") {
      opts.device = argv[++i];
      if (!["all", "mobile", "desktop", "legacy"].includes(opts.device)) throw new Error("Expected --device mobile|desktop|legacy|all");
    }
    else if (arg === "--product") {
      opts.product = argv[++i];
      if (!["all", ...PRODUCTS].includes(opts.product)) throw new Error("Expected --product pack|sheet|svg|list|placecard|all");
    }
    else if (arg === "--date" && argv[i + 1]) opts.date = argv[++i];
    else if (arg === "--route" && argv[i + 1]) opts.route = argv[++i].toLowerCase().replace(/\/+$/, "") || "/";
  }
  return opts;
}

function runWrangler(args) {
  const output = existsSync(WRANGLER_BIN)
    ? execFileSync(process.execPath, [WRANGLER_BIN, ...args], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      })
    : execFileSync("npx", ["wrangler", ...args], {
        encoding: "utf8",
        shell: process.platform === "win32",
        stdio: ["ignore", "pipe", "pipe"],
      });
  return output.trim();
}

function parseKey(key) {
  if (!key.startsWith("fn:")) return null;
  const parts = key.slice(3).split(":");
  if (parts.length < 3 || parts.length > 5) return null;
  const [date, route, event, device, product] = parts;
  if (product !== undefined && !PRODUCTS.includes(product)) return null;
  if (device !== undefined && !["mobile", "desktop"].includes(device)) return null;
  if (route.length > 80 || !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(route)) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !EVENTS.includes(event)) return null;
  return { date, route, event, device: device ?? "legacy", product: product ?? "untagged" };
}

function pct(num, den) {
  if (!den) return "-";
  return `${((num / den) * 100).toFixed(1)}%`;
}

function emptyRow() {
  return {
    free_pdf_export: 0,
    post_export_offer_shown: 0,
    paywall_open: 0,
    checkout_paypal_click: 0,
    checkout_waffo_click: 0,
    unlock_complete: 0,
  };
}

function addRow(target, row) {
  for (const e of EVENTS) target[e] += row[e];
}

function formatLine(label, r) {
  const checkout = r.checkout_paypal_click + r.checkout_waffo_click;
  return [
    label.padEnd(36),
    String(r.free_pdf_export).padStart(7),
    String(r.post_export_offer_shown).padStart(7),
    String(r.paywall_open).padStart(7),
    String(r.checkout_paypal_click).padStart(7),
    String(r.checkout_waffo_click).padStart(7),
    String(r.unlock_complete).padStart(7),
    pct(r.paywall_open, r.free_pdf_export).padStart(9),
    pct(r.paywall_open, r.post_export_offer_shown).padStart(9),
    pct(checkout, r.paywall_open).padStart(9),
    pct(r.unlock_complete, checkout).padStart(9),
  ].join(" ");
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const prefix = opts.date ? `fn:${opts.date}:` : "fn:";
  const raw = runWrangler(["kv", "key", "list", "--namespace-id", NAMESPACE_ID, "--prefix", prefix, "--remote"]);
  const entries = JSON.parse(raw || "[]");

  const cutoff = opts.date
    ? null
    : new Date(Date.now() - (opts.days - 1) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  /** @type {Map<string, Map<string, ReturnType<typeof emptyRow>>>} */
  const byDate = new Map();
  /** @type {Map<string, ReturnType<typeof emptyRow>>} */
  const byDevice = new Map(["desktop", "mobile"].filter(d => opts.device === "all" || d === opts.device).map(d => [d, emptyRow()]));
  const byProduct = Object.fromEntries([...PRODUCTS, "untagged"]
    .filter(product => opts.product === "all" || product === opts.product)
    .map(product => [product, emptyRow()]));
  const byRouteProduct = {};
  const byRoute = new Map();
  const total = emptyRow();

  for (const entry of entries) {
    const parsed = parseKey(entry.name);
    if (!parsed || (opts.device !== "all" && parsed.device !== opts.device)) continue;
    if (opts.product !== "all" && opts.product !== parsed.product) continue;
    if (opts.date && parsed.date !== opts.date) continue;
    if (cutoff && parsed.date < cutoff) continue;
    if (opts.route && parsed.route !== opts.route) continue;

    let count = Number(entry.metadata?.count);
    if (!Number.isFinite(count)) {
      const value = runWrangler(["kv", "key", "get", entry.name, "--namespace-id", NAMESPACE_ID, "--remote"]);
      count = Number.parseInt(value, 10) || 0;
    }

    if (!byDate.has(parsed.date)) byDate.set(parsed.date, new Map());
    const routeMap = byDate.get(parsed.date);
    if (!routeMap.has(parsed.route)) routeMap.set(parsed.route, emptyRow());
    routeMap.get(parsed.route)[parsed.event] += count;

    if (!byRoute.has(parsed.route)) byRoute.set(parsed.route, emptyRow());
    byRoute.get(parsed.route)[parsed.event] += count;
    if (!byDevice.has(parsed.device)) byDevice.set(parsed.device, emptyRow());
    byDevice.get(parsed.device)[parsed.event] += count;
    byProduct[parsed.product][parsed.event] += count;
    const products = byRouteProduct[parsed.route] ??= {};
    const row = products[parsed.product] ??= emptyRow();
    row[parsed.event] += count;
    total[parsed.event] += count;
  }

  if (opts.json) {
    const dates = Object.fromEntries(
      [...byDate.entries()]
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([d, m]) => [d, Object.fromEntries([...m.entries()].sort(([a], [b]) => a.localeCompare(b)))]),
    );
    const routes = Object.fromEntries([...byRoute.entries()].sort(([a], [b]) => a.localeCompare(b)));
    console.log(JSON.stringify({ range: opts.date || `last_${opts.days}_days`, total, byDevice: Object.fromEntries(byDevice), byRoute: routes, byDate: dates, byProduct, byRouteProduct }, null, 2));
    return;
  }

  const header = [
    "Route".padEnd(36),
    "PDF".padStart(7),
    "Offer".padStart(7),
    "Paywall".padStart(7),
    "PayPal".padStart(7),
    "Waffo".padStart(7),
    "Unlock".padStart(7),
    "PW/PDF".padStart(9),
    "PW/Off".padStart(9),
    "Chk/PW".padStart(9),
    "Unl/Chk".padStart(9),
  ].join(" ");
  const divider = "-".repeat(header.length);

  console.log(`TileStencil Anonymous Funnel (${opts.date ? `UTC ${opts.date}` : `last ${opts.days} UTC days`}${opts.route ? `, route=${opts.route}` : ""})`);
  if (byDate.size === 0) {
    console.log("(no funnel events recorded in this range)");
    return;
  }

  console.log("\n=== Totals by Device ===");
  console.log(header.replace("Route", "Device").trimEnd());
  for (const [device, row] of byDevice) console.log(formatLine(device, row));

  console.log("\n=== Totals by Route ===");
  console.log(header);
  console.log(divider);
  for (const [route, row] of [...byRoute.entries()].sort((a, b) => b[1].free_pdf_export + b[1].paywall_open - (a[1].free_pdf_export + a[1].paywall_open))) {
    console.log(formatLine(route, row));
  }
  console.log(divider);
  console.log(formatLine("TOTAL", total));

  const paidHeader = ["Offer", "PW/Off", "Paywall", "PayPal", "Waffo", "Unlock", "Chk/PW", "Unl/Chk"];
  function paidLine(label, values) {
    console.log(label.padEnd(42), ...values.map(value => String(value).padStart(8)));
  }
  function paidValues(row) {
    const checkout = row.checkout_paypal_click + row.checkout_waffo_click;
    return [row.post_export_offer_shown, pct(row.paywall_open, row.post_export_offer_shown), row.paywall_open, row.checkout_paypal_click, row.checkout_waffo_click, row.unlock_complete,
      pct(checkout, row.paywall_open), pct(row.unlock_complete, checkout)];
  }

  console.log("\n=== Totals by Product (Paywall -> Unlock) ===");
  paidLine("Product", paidHeader);
  for (const [product, row] of Object.entries(byProduct)) paidLine(product, paidValues(row));

  if (total.post_export_offer_shown || total.paywall_open || total.checkout_paypal_click || total.checkout_waffo_click || total.unlock_complete) {
    console.log("\n=== Totals by Route and Product ===");
    paidLine("Route / Product", paidHeader);
    for (const [route, products] of Object.entries(byRouteProduct).sort()) {
      for (const [product, row] of Object.entries(products)) {
        if (row.post_export_offer_shown || row.paywall_open || row.checkout_paypal_click || row.checkout_waffo_click || row.unlock_complete) {
          paidLine(route + " / " + product, paidValues(row));
        }
      }
    }
  }

  console.log("\n=== Daily Breakdown (UTC) ===");
  for (const [date, routeMap] of [...byDate.entries()].sort(([a], [b]) => b.localeCompare(a))) {
    console.log(`\n[${date}]`);
    console.log(header);
    const dayTotal = emptyRow();
    for (const [route, row] of [...routeMap.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      console.log(formatLine(route, row));
      addRow(dayTotal, row);
    }
    console.log(divider);
    console.log(formatLine("DAY TOTAL", dayTotal));
  }
}

main();
