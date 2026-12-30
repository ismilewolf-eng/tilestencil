import { cleanFunnelRoute, funnelKey, isAllowedFunnelOrigin, isFunnelDevice, isFunnelEvent, isFunnelProduct, isFunnelSource, utcDateString } from "../../lib/funnel";

import { hasPage, localizedPath, siteRoutes, type Locale } from "../../lib/locale";

const locales: Locale[] = ["en", "zh-CN", "pt-BR", "es"];
const allowedRoutes = new Set(siteRoutes.flatMap(route =>
  locales.filter(locale => hasPage(locale, route)).map(locale => localizedPath(locale, route))
));
allowedRoutes.add("/self-test-a2-verify");

type KV = {
  get: (key: string) => Promise<string | null>;
  put: (key: string, value: string, options?: { expirationTtl?: number; metadata?: Record<string, unknown> }) => Promise<void>;
};
type Context = { env: { REQUESTS?: KV }; request: Request };

const YEAR_SECONDS = 365 * 24 * 60 * 60;

/**
 * POST /api/funnel { event, route } — increment one anonymous aggregate daily counter in KV.
 * Stores only `fn:<YYYY-MM-DD>:<route>:<event> -> "<count>"` with `{ count }` metadata.
 * Never reads or stores IP addresses, cookies, user agents, filenames, or user input.
 * Accepted events are exactly FUNNEL_EVENTS (incl. the manual-close counters `offer_dismiss`
 * and `paywall_close`); anything else is rejected with `invalid_event`.
 */
export async function onRequestPost({ env, request }: Context): Promise<Response> {
  if (!isAllowedFunnelOrigin(request.headers.get("origin"))) {
    return Response.json({ ok: false, reason: "origin" }, { status: 403, headers: { "cache-control": "no-store" } });
  }
  if (!env.REQUESTS) {
    return Response.json({ ok: false }, { status: 503, headers: { "cache-control": "no-store" } });
  }

  type Payload = { event?: unknown; route?: unknown; device?: unknown; product?: unknown; source?: unknown };
  let body: Payload;
  try {
    const raw = await request.text();
    body = (raw ? JSON.parse(raw) : {}) as Payload;
  } catch {
    return Response.json({ ok: false, reason: "invalid" }, { status: 400, headers: { "cache-control": "no-store" } });
  }

  if (!isFunnelEvent(body?.event)) {
    return Response.json({ ok: false, reason: "invalid_event" }, { status: 400, headers: { "cache-control": "no-store" } });
  }
  const route = cleanFunnelRoute(body.route);
  if (!route || !allowedRoutes.has(route)) {
    return Response.json({ ok: false, reason: "invalid_route" }, { status: 400, headers: { "cache-control": "no-store" } });
  }

  if (body.device !== undefined && !isFunnelDevice(body.device)) {
    return Response.json({ ok: false, reason: "invalid_device" }, { status: 400, headers: { "cache-control": "no-store" } });
  }
  if (Object.keys(body).some(field => !["event", "route", "device", "product", "source"].includes(field))) {
    return Response.json({ ok: false, reason: "invalid_field" }, { status: 400 });
  }
  if (body.product !== undefined && (!isFunnelProduct(body.product) || !isFunnelDevice(body.device))) {
    return Response.json({ ok: false, reason: "invalid_product" }, { status: 400 });
  }
  if (body.source !== undefined && (!isFunnelSource(body.source) || !isFunnelDevice(body.device))) {
    return Response.json({ ok: false, reason: "invalid_source" }, { status: 400 });
  }
  const key = funnelKey(utcDateString(), route, body.event, body.device, body.product, body.source);
  const currentRaw = await env.REQUESTS.get(key);
  const current = currentRaw ? Number.parseInt(currentRaw, 10) : 0;
  const next = Number.isFinite(current) && current > 0 ? current + 1 : 1;

  await env.REQUESTS.put(key, String(next), {
    expirationTtl: YEAR_SECONDS,
    metadata: { count: next },
  });

  return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
