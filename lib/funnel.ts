/**
 * Lightweight anonymous aggregate funnel counters.
 *
 * Only allowlisted event names and normalized site paths are ever sent or stored,
 * aggregated by UTC date (`fn:<YYYY-MM-DD>:<route>:<event>` -> integer count).
 * Never collects IPs, cookies, user IDs, filenames, images, dimensions, or user input.
 */

export const FUNNEL_ENDPOINT = "/api/funnel";

export const FUNNEL_EVENTS = [
  "free_pdf_export",
  "post_export_offer_shown",
  "paywall_open",
  "checkout_paypal_click",
  "checkout_waffo_click",
  "unlock_complete",
] as const;

export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];

export const FUNNEL_PRODUCTS = ["svg", "pack", "sheet", "list", "placecard"] as const;
export type FunnelProduct = (typeof FUNNEL_PRODUCTS)[number];

export function isFunnelProduct(value: unknown): value is FunnelProduct {
  return FUNNEL_PRODUCTS.some(product => product === value);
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

export function funnelKey(date: string, route: string, event: FunnelEvent, device?: FunnelDevice, product?: FunnelProduct): string {
  return `fn:${date}:${route}:${event}${device ? `:${device}` : ""}${device && product ? `:${product}` : ""}`;
}

export function parseFunnelKey(key: string): { date: string; route: string; event: FunnelEvent; device: ParsedFunnelDevice; product: FunnelProduct | null } | null {
  if (!key.startsWith("fn:")) return null;
  const parts = key.slice(3).split(":");
  if (parts.length < 3 || parts.length > 5) return null;
  const [date, route, event, device, product] = parts;
  if (product !== undefined && !isFunnelProduct(product)) return null;
  if (device !== undefined && !isFunnelDevice(device)) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (!isFunnelEvent(event)) return null;
  const clean = cleanFunnelRoute(route);
  if (!clean || clean !== route) return null;
  return { date, route, event, device: device ?? "legacy", product: product ?? null };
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
export function trackFunnelEvent(event: FunnelEvent, route?: string, device?: FunnelDevice, product?: FunnelProduct): void {
  if (typeof window === "undefined") return;
  try {
    const path = cleanFunnelRoute(route ?? window.location.pathname);
    if (!path) return;
    const payload = JSON.stringify({ event, route: path, device: device ?? detectFunnelDevice(), product: isFunnelProduct(product) ? product : undefined });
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
