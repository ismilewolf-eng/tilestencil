import { cleanFunnelRoute, funnelKey, isAllowedFunnelOrigin, isFunnelDevice, isFunnelEvent, utcDateString } from "../../lib/funnel";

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
 */
export async function onRequestPost({ env, request }: Context): Promise<Response> {
  if (!isAllowedFunnelOrigin(request.headers.get("origin"))) {
    return Response.json({ ok: false, reason: "origin" }, { status: 403, headers: { "cache-control": "no-store" } });
  }
  if (!env.REQUESTS) {
    return Response.json({ ok: false }, { status: 503, headers: { "cache-control": "no-store" } });
  }

  let body: { event?: unknown; route?: unknown; device?: unknown };
  try {
    const raw = await request.text();
    body = (raw ? JSON.parse(raw) : {}) as { event?: unknown; route?: unknown; device?: unknown };
  } catch {
    return Response.json({ ok: false, reason: "invalid" }, { status: 400, headers: { "cache-control": "no-store" } });
  }

  if (!isFunnelEvent(body?.event)) {
    return Response.json({ ok: false, reason: "invalid_event" }, { status: 400, headers: { "cache-control": "no-store" } });
  }
  const route = cleanFunnelRoute(body.route);
  if (!route) {
    return Response.json({ ok: false, reason: "invalid_route" }, { status: 400, headers: { "cache-control": "no-store" } });
  }

  if (body.device !== undefined && !isFunnelDevice(body.device)) {
    return Response.json({ ok: false, reason: "invalid_device" }, { status: 400, headers: { "cache-control": "no-store" } });
  }
  const key = funnelKey(utcDateString(), route, body.event, body.device);
  const currentRaw = await env.REQUESTS.get(key);
  const current = currentRaw ? Number.parseInt(currentRaw, 10) : 0;
  const next = Number.isFinite(current) && current > 0 ? current + 1 : 1;

  await env.REQUESTS.put(key, String(next), {
    expirationTtl: YEAR_SECONDS,
    metadata: { count: next },
  });

  return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
