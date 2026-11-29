/**
 * Lightweight anonymous aggregate funnel counters.
 *
 * Only five allowlisted event names and normalized site paths are ever sent or stored,
 * aggregated by UTC date (`fn:<YYYY-MM-DD>:<route>:<event>` -> integer count).
 * Never collects IPs, cookies, user IDs, filenames, images, dimensions, or user input.
 */

export const FUNNEL_ENDPOINT = "/api/funnel";

export const FUNNEL_EVENTS = [
  "free_pdf_export",
  "paywall_open",
  "checkout_paypal_click",
  "checkout_waffo_click",
  "unlock_complete",
] as const;

export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];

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

export function funnelKey(date: string, route: string, event: FunnelEvent): string {
  return `fn:${date}:${route}:${event}`;
}

export function parseFunnelKey(key: string): { date: string; route: string; event: FunnelEvent } | null {
  if (!key.startsWith("fn:")) return null;
  const rest = key.slice(3);
  const firstColon = rest.indexOf(":");
  const lastColon = rest.lastIndexOf(":");
  if (firstColon <= 0 || lastColon <= firstColon) return null;
  const date = rest.slice(0, firstColon);
  const route = rest.slice(firstColon + 1, lastColon);
  const event = rest.slice(lastColon + 1);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (!isFunnelEvent(event)) return null;
  const clean = cleanFunnelRoute(route);
  if (!clean || clean !== route) return null;
  return { date, route, event };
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
 * Uses navigator.sendBeacon with fetch(..., { keepalive: true }) fallback and fails silently
 * so exports and checkout are never delayed or blocked.
 */
export function trackFunnelEvent(event: FunnelEvent, route?: string): void {
  if (typeof window === "undefined") return;
  try {
    const path = cleanFunnelRoute(route ?? window.location.pathname);
    if (!path) return;
    const payload = JSON.stringify({ event, route: path });
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon(FUNNEL_ENDPOINT, blob)) return;
    }
    if (typeof fetch === "function") {
      void fetch(FUNNEL_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
        credentials: "omit",
      }).catch(() => {});
    }
  } catch {
    // Never block downloads or payments if telemetry fails.
  }
}
