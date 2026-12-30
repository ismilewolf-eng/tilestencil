import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { onRequestPost } from "@/functions/api/funnel";
import {
  classifyFunnelSource,
  cleanFunnelRoute,
  FUNNEL_EVENTS,
  FUNNEL_PRODUCTS,
  FUNNEL_SOURCES,
  isFunnelProduct,
  isFunnelSource,
  detectFunnelDevice,
  detectFunnelSource,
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
  it("accepts only the 9 allowlisted event names", () => {
    expect(FUNNEL_EVENTS).toHaveLength(9);
    expect(FUNNEL_EVENTS).toContain("ai_visit");
    expect(FUNNEL_EVENTS).toContain("post_export_offer_shown");
    expect(FUNNEL_EVENTS).toContain("offer_dismiss");
    expect(FUNNEL_EVENTS).toContain("paywall_close");
    for (const event of FUNNEL_EVENTS) expect(isFunnelEvent(event)).toBe(true);
    expect(isFunnelEvent("page_view")).toBe(false);
    expect(isFunnelEvent("free_pdf_export;drop")).toBe(false);
    expect(isFunnelEvent(null)).toBe(false);
  });

  it("classifies coarse referral sources without storing URLs or PII", () => {
    expect(classifyFunnelSource({ ref: "chatgpt.com", utm: "" })).toBe("chatgpt");
    expect(classifyFunnelSource({ ref: "direct", utm: "chatgpt.com" })).toBe("chatgpt");
    expect(classifyFunnelSource({ ref: "direct", utm: "openai" })).toBe("chatgpt");
    expect(classifyFunnelSource({ ref: "perplexity.ai", utm: "" })).toBe("ai");
    expect(classifyFunnelSource({ ref: "claude.ai", utm: "" })).toBe("ai");
    expect(classifyFunnelSource({ ref: "google.com", utm: "" })).toBe("search");
    expect(classifyFunnelSource({ ref: "bing.com", utm: "" })).toBe("search");
    expect(classifyFunnelSource({ ref: "pinterest.com", utm: "" })).toBe("social");
    expect(classifyFunnelSource({ ref: "reddit.com", utm: "" })).toBe("social");
    expect(classifyFunnelSource({ ref: "direct", utm: "" })).toBe("direct");
    expect(classifyFunnelSource(null)).toBe("direct");
    expect(classifyFunnelSource({ ref: "alternativeto.net", utm: "" })).toBe("other");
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

  it("formats and parses legacy and source-tagged KV keys cleanly", () => {
    const key = funnelKey("2026-11-28", "/es/block-posters-gratis", "free_pdf_export");
    expect(key).toBe("fn:2026-11-28:/es/block-posters-gratis:free_pdf_export");
    expect(parseFunnelKey(key)).toEqual({
      date: "2026-11-28",
      route: "/es/block-posters-gratis",
      event: "free_pdf_export",
      device: "legacy",
      product: null,
      source: "unknown",
    });
    const sourcedKey = funnelKey("2026-12-29", "/address-label-template", "ai_visit", "desktop", undefined, "chatgpt");
    expect(sourcedKey).toBe("fn:2026-12-29:/address-label-template:ai_visit:desktop:none:chatgpt");
    expect(parseFunnelKey(sourcedKey)).toEqual({
      date: "2026-12-29",
      route: "/address-label-template",
      event: "ai_visit",
      device: "desktop",
      product: null,
      source: "chatgpt",
    });
    const paidSourcedKey = funnelKey("2026-12-29", "/address-label-template", "unlock_complete", "mobile", "list", "chatgpt");
    expect(paidSourcedKey).toBe("fn:2026-12-29:/address-label-template:unlock_complete:mobile:list:chatgpt");
    expect(parseFunnelKey(paidSourcedKey)).toEqual({
      date: "2026-12-29",
      route: "/address-label-template",
      event: "unlock_complete",
      device: "mobile",
      product: "list",
      source: "chatgpt",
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
    trackFunnelEvent("unlock_complete", "/free-stencils/christmas", undefined, "pack", "chatgpt");
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/funnel",
      expect.objectContaining({
        method: "POST",
        keepalive: true,
        credentials: "omit",
        body: JSON.stringify({ event: "unlock_complete", route: "/free-stencils/christmas", device: "desktop", product: "pack", source: "chatgpt" }),
      }),
    );
  });

  it("detects stored or incoming source safely", () => {
    vi.stubGlobal("window", { location: { href: "https://tilestencil.com/raffle-ticket-template?utm_source=chatgpt.com", pathname: "/raffle-ticket-template" } });
    vi.stubGlobal("document", { referrer: "" });
    expect(detectFunnelSource()).toBe("chatgpt");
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
    expect(parseFunnelKey(key)).toEqual({ date: utcDateString(), route: "/", event, device, product: null, source: "unknown" });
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
  expect(parseFunnelKey(key)).toEqual({ date, route: "/", event, device, product, source: "unknown" });
  for (const suffix of [":mobile:bad", ":legacy:pack", ":desktop:", ":desktop:pack:extra", ":desktop:bad:chatgpt"]) {
    expect(parseFunnelKey(funnelKey(date, "/", event) + suffix)).toBeNull();
  }
});

it.each(FUNNEL_SOURCES)("writes and reads source-tagged %s counts", async source => {
  const { store, kv } = fakeKv();
  const event = "ai_visit";
  const device = "mobile";
  const request = post({ event, route: "/address-label-template", device, source });
  expect(isFunnelSource(source)).toBe(true);
  expect((await onRequestPost({ env: { REQUESTS: kv }, request })).status).toBe(200);
  const date = utcDateString();
  const key = funnelKey(date, "/address-label-template", event, device, undefined, source);
  expect(store.get(key)?.value).toBe("1");
  expect(parseFunnelKey(key)).toEqual({ date, route: "/address-label-template", event, device, product: null, source });
});

it.each([{ product: "bad", device: "mobile" }, { product: "pack" }, { product: "svg", device: "tablet" }, { source: "chatgpt" }, { source: "https://chatgpt.com", device: "desktop" },
  { filename: "private.png" }, { route: "/private-name" }])("rejects invalid fields without writing", async fields => {
  const { store, kv } = fakeKv();
  const request = post({ event: "paywall_open", route: "/", ...fields });
  expect((await onRequestPost({ env: { REQUESTS: kv }, request })).status).toBe(400);
  expect(store.size).toBe(0);
});

it.each([["offer_dismiss", "svg"], ["paywall_close", "sheet"], ["paywall_close", "placecard"]] as const)("stores anonymous manual-close counter %s (%s)", async (event, product) => {
  const { store, kv } = fakeKv();
  const request = post({ event, route: "/letter-stencils", device: "mobile", product, source: "search" });
  expect((await onRequestPost({ env: { REQUESTS: kv }, request })).status).toBe(200);
  const key = funnelKey(utcDateString(), "/letter-stencils", event, "mobile", product, "search");
  expect(store.get(key)?.value).toBe("1");
  expect(parseFunnelKey(key)).toMatchObject({ event, product, source: "search" });
  // Still no room for identifiers: extra fields are rejected.
  const extra = post({ event, route: "/letter-stencils", device: "mobile", product, ip: "1.2.3.4" });
  expect((await onRequestPost({ env: { REQUESTS: kv }, request: extra })).status).toBe(400);
});

it("reports both close counters in the read-only funnel CLI", () => {
  const source = readFileSync("scripts/funnel-report.mjs", "utf8");
  expect(source).toMatch(/const EVENTS = \[[^\]]*"offer_dismiss", "paywall_close"\]/);
  expect(source).toContain("offer_dismiss: 0");
  expect(source).toContain("paywall_close: 0");
});
