import { afterEach, describe, expect, it, vi } from "vitest";
import { onRequestPost } from "@/functions/api/funnel";
import {
  cleanFunnelRoute,
  FUNNEL_EVENTS,
  FUNNEL_PRODUCTS,
  isFunnelProduct,
  detectFunnelDevice,
  funnelKey,
  isAllowedFunnelOrigin,
  isFunnelEvent,
  parseFunnelKey,
  trackFunnelEvent,
  utcDateString,
} from "@/lib/funnel";

function fakeKv() {
  const store = new Map<string, { value: string; metadata?: Record<string, unknown>; expirationTtl?: number }>();
  return {
    store,
    kv: {
      get: async (key: string) => store.get(key)?.value ?? null,
      put: async (key: string, value: string, options?: { expirationTtl?: number; metadata?: Record<string, unknown> }) => {
        store.set(key, { value, metadata: options?.metadata, expirationTtl: options?.expirationTtl });
      },
    },
  };
}

function post(body: unknown, headers: Record<string, string> = { "content-type": "application/json" }) {
  return new Request("https://tilestencil.com/api/funnel", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("anonymous funnel helpers", () => {
  it("accepts only the 6 allowlisted event names", () => {
    expect(FUNNEL_EVENTS).toHaveLength(6);
    expect(FUNNEL_EVENTS).toContain("post_export_offer_shown");
    for (const event of FUNNEL_EVENTS) expect(isFunnelEvent(event)).toBe(true);
    expect(isFunnelEvent("page_view")).toBe(false);
    expect(isFunnelEvent("free_pdf_export;drop")).toBe(false);
    expect(isFunnelEvent(null)).toBe(false);
  });

  it("normalizes safe internal routes and rejects query strings, traversal, or arbitrary text", () => {
    expect(cleanFunnelRoute("/")).toBe("/");
    expect(cleanFunnelRoute("/christmas-stocking-pattern/")).toBe("/christmas-stocking-pattern");
    expect(cleanFunnelRoute("/ES/Block-Posters-Gratis/?utm_source=x#top")).toBe("/es/block-posters-gratis");
    expect(cleanFunnelRoute("/free-stencils//christmas/")).toBe("/free-stencils/christmas");
    expect(cleanFunnelRoute("https://evil.example/a")).toBeNull();
    expect(cleanFunnelRoute("/../etc/passwd")).toBeNull();
    expect(cleanFunnelRoute("/path/with space")).toBeNull();
    expect(cleanFunnelRoute("/file.png")).toBeNull();
    expect(cleanFunnelRoute(`/${"a".repeat(81)}`)).toBeNull();
    expect(cleanFunnelRoute(undefined)).toBeNull();
  });

  it("formats and parses KV keys cleanly", () => {
    const key = funnelKey("2026-11-28", "/es/block-posters-gratis", "free_pdf_export");
    expect(key).toBe("fn:2026-11-28:/es/block-posters-gratis:free_pdf_export");
    expect(parseFunnelKey(key)).toEqual({
      date: "2026-11-28",
      route: "/es/block-posters-gratis",
      event: "free_pdf_export",
      device: "legacy",
      product: null,
    });
    expect(parseFunnelKey("req:2026-11-28T00:00:00Z:abcd")).toBeNull();
    expect(parseFunnelKey("fn:2026-11-28:/bad:unknown_event")).toBeNull();
  });

  it("checks allowed origins safely", () => {
    expect(isAllowedFunnelOrigin(null)).toBe(true);
    expect(isAllowedFunnelOrigin("https://tilestencil.com")).toBe(true);
    expect(isAllowedFunnelOrigin("https://abc123.tilestencil.pages.dev")).toBe(true);
    expect(isAllowedFunnelOrigin("https://evil.example")).toBe(false);
  });
});

describe("POST /api/funnel", () => {
  it("aggregates anonymous integer counts by UTC date, route, and event with zero PII", async () => {
    const { store, kv } = fakeKv();
    const today = utcDateString();
    const expectedKey = funnelKey(today, "/christmas-stocking-pattern", "paywall_open");

    const r1 = await onRequestPost({
      env: { REQUESTS: kv },
      request: post(
        { event: "paywall_open", route: "/christmas-stocking-pattern/?foo=1" },
        { "content-type": "text/plain", origin: "https://tilestencil.com" },
      ),
    });
    expect(r1.status).toBe(200);

    const r2 = await onRequestPost({
      env: { REQUESTS: kv },
      request: post({ event: "paywall_open", route: "/christmas-stocking-pattern/" }),
    });
    expect(r2.status).toBe(200);

    expect(store.size).toBe(1);
    const saved = store.get(expectedKey);
    expect(saved?.value).toBe("2");
    expect(saved?.metadata).toEqual({ count: 2 });
    expect(saved?.expirationTtl).toBe(365 * 24 * 60 * 60);
  });

  it("rejects non-allowlisted events, bad routes, foreign origins, and missing KV", async () => {
    const { store, kv } = fakeKv();
    expect((await onRequestPost({ env: { REQUESTS: kv }, request: post({ event: "other", route: "/" }) })).status).toBe(400);
    expect((await onRequestPost({ env: { REQUESTS: kv }, request: post({ event: "free_pdf_export", route: "https://x" }) })).status).toBe(400);
    expect((await onRequestPost({ env: { REQUESTS: kv }, request: post("not-json") })).status).toBe(400);
    expect(
      (await onRequestPost({ env: { REQUESTS: kv }, request: post({ event: "free_pdf_export", route: "/" }, { origin: "https://evil.example" }) })).status,
    ).toBe(403);
    expect((await onRequestPost({ env: {}, request: post({ event: "free_pdf_export", route: "/" }) })).status).toBe(503);
    expect(store.size).toBe(0);
  });
});

describe("client trackFunnelEvent", () => {
  it("sends only allowlisted fields using credential-free keepalive fetch", () => {
    const sendBeacon = vi.fn((_url: string, _data?: BodyInit | null) => true);
    const fetchSpy = vi.fn((_url: string, _init?: RequestInit) => Promise.resolve(new Response(null, { status: 200 })));
    vi.stubGlobal("window", { location: { pathname: "/es/block-posters-gratis/" } });
    vi.stubGlobal("navigator", { sendBeacon });
    vi.stubGlobal("fetch", fetchSpy);

    trackFunnelEvent("free_pdf_export");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(sendBeacon).not.toHaveBeenCalled();
    trackFunnelEvent("unlock_complete", "/free-stencils/christmas", undefined, "pack");
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/funnel",
      expect.objectContaining({
        method: "POST",
        keepalive: true,
        credentials: "omit",
        body: JSON.stringify({ event: "unlock_complete", route: "/free-stencils/christmas", device: "desktop", product: "pack" }),
      }),
    );
  });

  it("never throws when sendBeacon or fetch fails", () => {
    vi.stubGlobal("window", { location: { pathname: "/" } });
    vi.stubGlobal("navigator", {
      sendBeacon: () => {
        throw new Error("blocked");
      },
    });
    expect(() => trackFunnelEvent("paywall_open")).not.toThrow();
  });
});

it("classifies narrow and coarse pointers without a user agent", () => {
  expect(detectFunnelDevice()).toBe("desktop");
  for (const [width, coarse, expected] of [[320, false, "mobile"], [1280, true, "mobile"], [1280, false, "desktop"]]) {
    vi.stubGlobal("window", { innerWidth: width, matchMedia: coarse ? () => ({ matches: true }) : undefined });
    expect(detectFunnelDevice()).toBe(expected);
  }
});

it.each(["mobile", "desktop", "tablet", "Mozilla/5.0", "legacy"])("validates and stores device %s", async device => {
  const { store, kv } = fakeKv();
  const event = "post_export_offer_shown";
  const response = await onRequestPost({ env: { REQUESTS: kv }, request: post({ event, route: "/", device }) });
  if (device === "mobile" || device === "desktop") {
    expect(response.status).toBe(200);
    const key = [...store.keys()][0];
    expect(parseFunnelKey(key)).toEqual({ date: utcDateString(), route: "/", event, device, product: null });
  } else {
    expect(response.status).toBe(400);
    expect(store.size).toBe(0);
  }
});

it.each(FUNNEL_PRODUCTS)("writes and reads tagged %s counts", async product => {
  const { store, kv } = fakeKv();
  const event = "paywall_open";
  const device = "desktop";
  const request = post({ event, route: "/", device, product });
  expect(isFunnelProduct(product)).toBe(true);
  expect((await onRequestPost({ env: { REQUESTS: kv }, request })).status).toBe(200);
  const date = utcDateString();
  const key = funnelKey(date, "/", event, device, product);
  expect(store.get(key)?.value).toBe("1");
  expect(parseFunnelKey(key)).toEqual({ date, route: "/", event, device, product });
  for (const suffix of [":mobile:bad", ":legacy:pack", ":desktop:", ":desktop:pack:extra"]) {
    expect(parseFunnelKey(funnelKey(date, "/", event) + suffix)).toBeNull();
  }
});

it.each([{ product: "bad", device: "mobile" }, { product: "pack" }, { product: "svg", device: "tablet" },
  { filename: "private.png" }, { route: "/private-name" }])("rejects invalid fields without writing", async fields => {
  const { store, kv } = fakeKv();
  const request = post({ event: "paywall_open", route: "/", ...fields });
  expect((await onRequestPost({ env: { REQUESTS: kv }, request })).status).toBe(400);
  expect(store.size).toBe(0);
});
