#!/usr/bin/env node
/**
 * SSR guard: byte-compare the static HTML crawlers receive, before vs after a change.
 * Usage: node scripts/ssr-guard.mjs <baselineOut> <candidateOut> [--allow a.html,zh/b.html] [--allow-added new.html]
 * Strips only build-hash noise: non-JSON-LD <script> blocks, preload/modulepreload/prefetch links,
 * and /_next/static/ hashed paths. Everything else (title, meta, JSON-LD, headings, text, links) must match byte for byte.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const [baseDir, candDir] = args;
if (!baseDir || !candDir || !existsSync(baseDir) || !existsSync(candDir)) {
  console.error("Usage: node scripts/ssr-guard.mjs <baselineOut> <candidateOut> [--allow a.html,b.html] [--allow-added new.html]");
  process.exit(2);
}
const allowAt = args.indexOf("--allow");
const allow = new Set(allowAt >= 0 && args[allowAt + 1] ? args[allowAt + 1].split(",").map(s => s.trim()) : []);
const addedAt = args.indexOf("--allow-added");
const allowedAdded = new Set(addedAt >= 0 && args[addedAt + 1] ? args[addedAt + 1].split(",").map(s => s.trim()) : []);
const PROTECTED = ["index.html", "photo-to-stencil.html", "free-stencils/halloween.html", "cricut-stencil-maker.html",
  "rasterbator-alternative.html", "print-image-on-multiple-pages.html", "raffle-ticket-template.html",
  "christmas-stocking-pattern.html", "gingerbread-house-template.html", "christmas-tree-skirt-pattern.html",
  "gingerbread-man-template.html", "free-stencils/christmas.html", "es/block-posters-gratis.html"];

function walk(dir, prefix = "") {
  const files = [];
  for (const entry of readdirSync(join(dir, prefix), { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) { if (rel !== "_next") files.push(...walk(dir, rel)); }
    else if (entry.name.endsWith(".html")) files.push(rel);
  }
  return files;
}
const normalize = html => html
  .replace(/<script\b(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/gi, "")
  .replace(/<link\b[^>]*\brel="(?:preload|modulepreload|prefetch)"[^>]*>/gi, "")
  .replace(/\/_next\/static\/[^"'\s)>]+/g, "/_next/static/*");
const strip = s => s.replace(/<[^>]+>/g, "").trim();
const pick = html => ({
  title: (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] ?? "",
  description: (html.match(/<meta name="description" content="([^"]*)"/i) || [])[1] ?? "",
  canonical: (html.match(/<link rel="canonical" href="([^"]*)"/i) || [])[1] ?? "",
  jsonLd: [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).join("\n"),
  h1: [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => strip(m[1])).join(" | "),
  h2: [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map(m => strip(m[1])).join(" | "),
  links: [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)].map(m => m[1]).join(" "),
});

const baseFiles = new Set(walk(baseDir));
const candFiles = new Set(walk(candDir));
let failed = false;
const changed = [];
for (const f of [...new Set([...baseFiles, ...candFiles])].sort()) {
  if (!baseFiles.has(f) && allowedAdded.has(f) && !PROTECTED.includes(f)) {
    console.log(`ADDED ${f} (allowed)`);
    continue;
  }
  if (!baseFiles.has(f) || !candFiles.has(f)) { console.log(`${baseFiles.has(f) ? "REMOVED" : "ADDED"} ${f}`); failed = true; continue; }
  const a = normalize(readFileSync(join(baseDir, f), "utf8"));
  const b = normalize(readFileSync(join(candDir, f), "utf8"));
  if (a === b) continue;
  changed.push(f);
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  console.log(`CHANGED ${f} @${i}\n  before: ${a.slice(Math.max(0, i - 80), i + 160)}\n  after:  ${b.slice(Math.max(0, i - 80), i + 160)}`);
  if (PROTECTED.includes(f) || !allow.has(f)) failed = true;
}
for (const f of PROTECTED) {
  if (!candFiles.has(f)) { console.log(`MISSING protected ${f}`); failed = true; continue; }
  const before = pick(readFileSync(join(baseDir, f), "utf8"));
  const after = pick(readFileSync(join(candDir, f), "utf8"));
  for (const k of Object.keys(before)) if (before[k] !== after[k]) { console.log(`PROTECTED ${f} ${k} differs`); failed = true; }
  if (/class="post-offer/.test(readFileSync(join(candDir, f), "utf8"))) { console.log(`PROTECTED ${f} contains post-offer markup`); failed = true; }
}
console.log(`${baseFiles.size} baseline / ${candFiles.size} candidate HTML files; changed: ${changed.length ? changed.join(", ") : "none"}; allowed: ${[...allow].join(", ") || "none"}`);
console.log(failed ? "SSR GUARD: FAIL" : "SSR GUARD: PASS (13 protected pages identical)");
process.exit(failed ? 1 : 0);
