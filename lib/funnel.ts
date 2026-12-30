/**
 * Lightweight anonymous aggregate funnel counters.
 *
 * Only allowlisted event names, coarse referral buckets, and normalized site paths are ever
 * sent or stored, aggregated by UTC date (`fn:<YYYY-MM-DD>:<route>:<event>...` -> integer count).
 * Never collects IPs, cookies, user IDs, filenames, images, dimensions, or user input.
 */

import { firstTouchFrom, readFirstTouch, type FirstTouch } from "./attribution";

export const FUNNEL_ENDPOINT = "/api/funnel";

export const FUNNEL_EVENTS = [
  "ai_visit",
  "free_pdf_export",
  "post_export_offer_shown",
  "paywall_open",
  "checkout_paypal_click",
  "checkout_waffo_click",
  "unlock_complete",
  /** The visitor closed a post-export upgrade card with its × button. */
  "offer_dismiss",
  /** The visitor closed an open checkout box by hand without paying. */
  "paywall_close",
] as const;

export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];

export const FUNNEL_PRODUCTS = ["svg", "pack", "sheet", "list", "placecard"] as const;
export type FunnelProduct = (typeof FUNNEL_PRODUCTS)[number];

export function isFunnelProduct(value: unknown): value is FunnelProduct {
  return FUNNEL_PRODUCTS.some(product => product === value);
}

export const FUNNEL_SOURCES = ["chatgpt", "ai", "search", "social", "direct", "other"] as const;
export type FunnelSource = (typeof FUNNEL_SOURCES)[number];
export type ParsedFunnelSource = FunnelSource | "unknown";

export const SESSION_SOURCE_KEY = "ts-funnel-source";
export const AI_VISIT_SESSION_PREFIX = "ts-ai-visit:";

export function isFunnelSource(value: unknown): value is FunnelSource {
  return FUNNEL_SOURCES.some(source => source === value);
}

const CHATGPT_PATTERN = /(?:^|[._-])(chatgpt|openai)(?:$|[._-])/i;
const AI_PATTERN = /(?:^|[._-])(perplexity|claude|anthropic|gemini|copilot|grok|phind|poe|deepseek|kimi|you\.com|x\.ai)(?:$|[._-])/i;
const SEARCH_PATTERN = /(?:^|[._-])(google|bing|duckduckgo|yahoo|ecosia|brave|yandex|baidu|startpage)(?:$|[._-])/i;
const SOCIAL_PATTERN = /(?:^|[._-])(pinterest|reddit|twitter|youtube|youtu|facebook|instagram|tiktok|medium|linkedin|threads)(?:$|[._-])/i;

/** Map a stored or incoming referrer/utm pair into one of six coarse, non-identifying source buckets. */
export function classifyFunnelSource(touch: Pick<FirstTouch, "ref" | "utm"> | null): FunnelSource {
  if (!touch) return "direct";
  const utm = (touch.utm || "").trim().toLowerCase();
  const ref = (touch.ref || "").trim().toLowerCase();
  const combined = `${utm} ${ref}`.trim();
  if (!combined || (ref === "direct" && !utm)) return "direct";
  if (CHATGPT_PATTERN.test(utm) || CHATGPT_PATTERN.test(ref)) return "chatgpt";
  if (AI_PATTERN.test(utm) || AI_PATTERN.test(ref) || ref === "you.com" || ref === "x.ai") return "ai";
  if (SEARCH_PATTERN.test(utm) || SEARCH_PATTERN.test(ref)) return "search";
  if (SOCIAL_PATTERN.test(utm) || SOCIAL_PATTERN.test(ref) || ref === "t.co" || ref === "x.com") return "social";
  return "other";
}

export function rememberSessionSource(source: FunnelSource): void {
  try {
    sessionStorage.setItem(SESSION_SOURCE_KEY, source);
  } catch {
    // Ignore when sessionStorage is blocked.
  }
}

export function detectFunnelSource(): FunnelSource {
  if (typeof window === "undefined") return "direct";
  try {
    const sessionSource = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(SESSION_SOURCE_KEY) : null;
    if (isFunnelSource(sessionSource)) return sessionSource;
  } catch {
    // Ignore blocked sessionStorage.
  }
  const stored = readFirstTouch();
  if (stored) return classifyFunnelSource(stored);
  try {
    const href = window.location?.href;
    const ref = typeof document !== "undefined" ? document.referrer : "";
    if (href) return classifyFunnelSource(firstTouchFrom(href, ref, new Date()));
  } catch {
    // Ignore malformed location in test stubs.
  }
  return "direct";
}

export const FUNNEL_DEVICES = ["mobile", "desktop"] as const;
export type FunnelDevice = (typeof FUNNEL_DEVICES)[number];
export type ParsedFunnelDevice = FunnelDevice | "legacy";

export function isFunnelDevice(value: unknown): value is FunnelDevice {
  return value === "mobile" || value === "desktop";
}

export function detectFunnelDevice(): FunnelDevice {
  if (typeof window === "undefined") return "desktop";
  const narrow = window.innerWidth > 0 && window.innerWidth <= 768;
  return narrow || window.matchMedia?.("(pointer: coarse)").matches ? "mobile" : "desktop";
}

const EVENT_SET = new Set<string>(FUNNEL_EVENTS);
const ALLOWED_HOSTS = new Set(["tilestencil.com", "www.tilestencil.com", "tilestencil.pages.dev", "localhost", "127.0.0.1"]);

export function isFunnelEvent(value: unknown): value is FunnelEvent {
  return typeof value === "string" && EVENT_SET.has(value);
}

/**
 * Normalize a site route to a safe lowercase pathname without query, hash, or trailing slash
 * (except "/"). Returns null if the value is not a safe internal route path.
 */
export function cleanFunnelRoute(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/")) return null;
  const pathname = trimmed.split(/[?#]/, 1)[0].toLowerCase().replace(/\/{2,}/g, "/");
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (normalized.length === 0 || normalized.length > 80) return null;
  if (normalized !== "/" && !/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(normalized)) return null;
  return normalized;
}

export function utcDateString(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function funnelKey(
  date: string,
  route: string,
  event: FunnelEvent,
  device?: FunnelDevice,
  product?: FunnelProduct,
  source?: FunnelSource,
): string {
  if (device && source) {
    return `fn:${date}:${route}:${event}:${device}:${product ?? "none"}:${source}`;
  }
  return `fn:${date}:${route}:${event}${device ? `:${device}` : ""}${device && product ? `:${product}` : ""}`;
}

export function parseFunnelKey(key: string): {
  date: string;
  route: string;
  event: FunnelEvent;
  device: ParsedFunnelDevice;
  product: FunnelProduct | null;
  source: ParsedFunnelSource;
} | null {
  if (!key.startsWith("fn:")) return null;
  const parts = key.slice(3).split(":");
  if (parts.length < 3 || parts.length > 6) return null;
  const [date, route, event, device, rawProduct, rawSource] = parts;
  if (device !== undefined && !isFunnelDevice(device)) return null;
  let product: FunnelProduct | null = null;
  let source: ParsedFunnelSource = "unknown";
  if (parts.length === 5) {
    if (!isFunnelProduct(rawProduct)) return null;
    product = rawProduct;
  } else if (parts.length === 6) {
    if (rawProduct !== "none") {
      if (!isFunnelProduct(rawProduct)) return null;
      product = rawProduct;
    }
    if (!isFunnelSource(rawSource)) return null;
    source = rawSource;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (!isFunnelEvent(event)) return null;
  const clean = cleanFunnelRoute(route);
  if (!clean || clean !== route) return null;
  return { date, route, event, device: device ?? "legacy", product, source };
}

export function isAllowedFunnelOrigin(origin: string | null): boolean {
  if (!origin) return true;
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return ALLOWED_HOSTS.has(host) || host.endsWith(".tilestencil.pages.dev");
  } catch {
    return false;
  }
}

/**
 * Browser-only fire-and-forget anonymous counter ping.
 * Uses credential-free keepalive fetch and fails silently
 * so exports and checkout are never delayed or blocked.
 */
export function trackFunnelEvent(
  event: FunnelEvent,
  route?: string,
  device?: FunnelDevice,
  product?: FunnelProduct,
  source?: FunnelSource,
): void {
  if (typeof window === "undefined") return;
  try {
    const path = cleanFunnelRoute(route ?? window.location.pathname);
    if (!path) return;
    const resolvedSource = isFunnelSource(source) ? source : detectFunnelSource();
    const payload = JSON.stringify({
      event,
      route: path,
      device: device ?? detectFunnelDevice(),
      product: isFunnelProduct(product) ? product : undefined,
      source: resolvedSource,
    });
    if (typeof fetch === "function") {
      void fetch(FUNNEL_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
        credentials: "omit",
        referrerPolicy: "no-referrer",
      }).catch(() => {});
    }
  } catch {
    // Never block downloads or payments if telemetry fails.
  }
}
