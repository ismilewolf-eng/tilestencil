import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { canContinue, checkoutView, checkReceipt, continuing, fingerprint, forget, handoff, hydrate, lifetime, matches, receipts, remember, verifyPlaceCardPass } from "../lib/waffo-recovery";
import { grantTimed, hasTimed } from "../lib/unlock";

const first = "ts_" + "1".repeat(32);
const second = "ts_" + "2".repeat(32);
const input = { product: "svg", ref: first, work: "text:example", locale: "pt-BR", path: "/pt/moldes-de-letras", url: "https://example.org/pay", created: Date.now() } as const;
const paid = { ok: true, orderId: "ORD_test", product: "svg" };

it("isolates the pre-opened tab and keeps handoff details per ref and out of storage", () => {
  remember(input);
  remember({ ...input, ref: second });
  const tab = { closed: false, opener: {}, location: { href: "" } };
  handoff(first, tab as unknown as Window);
  expect(tab.opener).toBeNull();
  expect(tab.location.href).toBe(input.url);
  for (const blocked of [null, { closed: true }, { get closed(): boolean { throw new Error(); } }]) {
    handoff(second, blocked as Window | null);
    expect(checkoutView(second)).toBe("blocked");
    expect(checkoutView(first)).toBe("opened");
    expect(receipts().every(canContinue)).toBe(true);
  }
  expect(JSON.parse(localStorage.getItem("tilestencil:checkout:" + first)!)).toEqual(input);
  forget(second);
  expect(checkoutView(second)).toBeUndefined();
});

it("checks first after a network error and warns only on explicit confirmation", async () => {
  vi.useFakeTimers();
  remember(input);
  handoff(first, null);
  vi.advanceTimersByTime(3000);
  vi.stubGlobal("fetch", async () => Response.error());
  await checkReceipt(first, true);
  expect(receipts()[0].state).toBe("network");
  expect(checkoutView(first)).toBe("blocked");
  expect(canContinue(receipts()[0])).toBe(false);
  vi.stubGlobal("fetch", async () => Response.json({ ok: false, reason: "pending" }));
  const pending = checkReceipt(first, false, true);
  expect(checkoutView(first)).toBe("confirming");
  await pending;
  expect(checkoutView(first)).toBeUndefined();
  expect(canContinue(receipts()[0])).toBe(true);
});

it.each(["opened", "blocked"])("preserves %s across background checks, not explicit verification", async view => {
  vi.useFakeTimers();
  remember(input);
  handoff(first, view === "opened" ? { closed: false, location: {} } as Window : null);
  const request = vi.fn().mockResolvedValueOnce(Response.json({ ok: false, reason: "pending" }))
    .mockImplementation(async () => Response.json({ ok: false, reason: "not found" }));
  vi.stubGlobal("fetch", request);
  vi.advanceTimersByTime(2999);
  await checkReceipt(first, true);
  expect(request).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  await checkReceipt(first, true);
  expect(request).toHaveBeenCalledTimes(1);
  expect(checkoutView(first)).toBe(view);
  vi.advanceTimersByTime(3000);
  await checkReceipt(first, true);
  expect(request).toHaveBeenCalledTimes(2);
  expect(checkoutView(first)).toBe(view);
  await checkReceipt(first, false, false, false);
  expect(checkoutView(first)).toBe(view);
  await checkReceipt(first, false);
  expect(checkoutView(first)).toBe(view === "opened" ? undefined : "blocked");
  const verification = checkReceipt(first, false, true);
  expect(checkoutView(first)).toBe("confirming");
  await verification;
  expect(checkoutView(first)).toBeUndefined();
  expect(canContinue(receipts()[0])).toBe(true);
});

it("dismisses a blocked hint only for the order being continued", () => {
  remember(input);
  handoff(first, null);
  continuing(second);
  expect(checkoutView(first)).toBe("blocked");
  continuing(first);
  expect(checkoutView(first)).toBeUndefined();
});

it.each(["paid", "refunded", "mismatch", "timeout"])("clears a handoff hint on %s", async state => {
  vi.useFakeTimers();
  vi.setSystemTime(input.created);
  remember(input);
  handoff(first, null);
  vi.advanceTimersByTime(state === "timeout" ? 3600000 : 3000);
  vi.stubGlobal("fetch", async () => Response.json(state === "paid" ? paid : { ok: false, reason: state }));
  await checkReceipt(first, true);
  expect(receipts()[0].state).toBe(state);
  expect(checkoutView(first)).toBeUndefined();
  expect(canContinue(receipts()[0])).toBe(false);
});

it("never continues unverified restored, mismatched, refunded, timed out, paid or expired orders", () => {
  localStorage.setItem("tilestencil:checkout:" + first, JSON.stringify(input));
  hydrate();
  expect(canContinue(receipts()[0])).toBe(false);
  forget(first);
  remember(input);
  const order = receipts()[0];
  for (const state of ["mismatch", "refunded", "paid", "timeout", "network"] as const) {
    expect(canContinue({ ...order, state })).toBe(false);
  }
  expect(canContinue({ ...order, created: Date.now() - 3600000 })).toBe(false);
});

beforeEach(() => {
  const data: Record<string, string> = {};
  const storage = Object.defineProperties(data, {
    getItem: { value: (key: string) => data[key] ?? null },
    setItem: { value: (key: string, value: string) => { data[key] = value; } },
    removeItem: { value: (key: string) => { delete data[key]; } },
  });
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("window", { localStorage: storage });
});
afterEach(() => {
  receipts().forEach(order => forget(order.ref));
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("recovers distinct orders and validates the purchased work and product before delivery", async () => {
  remember(input);
  remember({ ...input, ref: second, product: "sheet", work: "image:other" });
  const persisted = { ...localStorage };
  forget(first);
  forget(second);
  Object.assign(localStorage, persisted);
  hydrate();
  expect(receipts()).toHaveLength(2);
  const request = vi.fn(async (path: string) => path === "/api/svg/waffo-status" ? Response.json(paid) : Response.json({}));
  vi.stubGlobal("fetch", request);
  await Promise.all([checkReceipt(first), checkReceipt(first), checkReceipt(second)]);
  expect(request.mock.calls.filter(([path]) => path === "/api/svg/waffo-status")).toHaveLength(2);
  expect(receipts().find(order => order.ref === first)).toMatchObject({ state: "paid", orderId: paid.orderId });
  expect(receipts().find(order => order.ref === second)?.state).toBe("mismatch");
  expect(JSON.parse(localStorage.getItem("tilestencil:checkout:" + first)!)).toMatchObject({ ref: first, orderId: paid.orderId });
});

it("does not unlock FESTA, a changed font or the wrong format", async () => {
  const key = (word: string, font = "stardos") => fingerprint(JSON.stringify([font, [word]]));
  const purchase = { ...input, work: await key("ANA") };
  expect(matches(purchase, "svg", await key("FESTA"))).toBe(false);
  expect(matches(purchase, "svg", await key("ANA", "saira"))).toBe(false);
  expect(matches(purchase, "sheet", await key("ANA"))).toBe(false);
  expect(matches(purchase, "svg", await key("ANA"))).toBe(true);
});

it("retains memory access if storage is unavailable", async () => {
  vi.stubGlobal("localStorage", undefined);
  remember(input);
  vi.stubGlobal("fetch", async () => Response.json(paid));
  await checkReceipt(first);
  expect(receipts()[0]).toMatchObject({ volatile: true, state: "paid" });
});

it("ignores a late response after explicit abandonment", async () => {
  remember(input);
  vi.stubGlobal("fetch", async () => Response.json(paid));
  const result = checkReceipt(first);
  forget(first);
  await result;
  expect(receipts()).toHaveLength(0);
});

it("expires recovery in 24 hours and never extends a list purchase", async () => {
  vi.useFakeTimers();
  remember(input);
  grantTimed("tickets", paid.orderId, input.created);
  vi.setSystemTime(input.created + lifetime);
  await checkReceipt(first);
  expect(receipts()).toHaveLength(0);
  expect(Object.keys(localStorage)).toHaveLength(1);
  grantTimed("tickets", paid.orderId);
  expect(hasTimed("tickets", input.created + lifetime * 7)).toBe(false);
});

const placeCard = { ...input, product: "placecard", work: "place-cards", path: "/place-card-template", locale: "en" } as const;

it.each(["list", "pack", "sheet", "svg"])("rejects %s for the place card pass", async product => {
  remember(placeCard);
  vi.stubGlobal("fetch", async () => Response.json({ ...paid, product }));
  await checkReceipt(first);
  expect(receipts()[0].state).toBe("mismatch");
  expect(hasTimed(placeCard.work)).toBe(false);
  expect(await verifyPlaceCardPass()).toBe(false);
});

it.each(["opened", "blocked"])("keeps place card %s after polling, then resumes the same checkout on refresh", async view => {
  vi.useFakeTimers();
  vi.setSystemTime(placeCard.created);
  remember(placeCard);
  handoff(first, view === "blocked" ? null : { closed: false, location: {} } as Window);
  const request = vi.fn(async () => Response.json({ ok: false, reason: "pending" }));
  vi.stubGlobal("fetch", request);
  vi.advanceTimersByTime(3600);
  await Promise.all([checkReceipt(first, true), checkReceipt(first, true)]);
  expect(request).toHaveBeenCalledTimes(1);
  expect(checkoutView(first)).toBe(view);
  const saved = { ...localStorage };
  forget(first);
  Object.assign(localStorage, saved);
  hydrate();
  await checkReceipt(first);
  expect(canContinue(receipts()[0])).toBe(true);
  vi.setSystemTime(placeCard.created + 3600000);
  expect(canContinue(receipts()[0])).toBe(false);
  await checkReceipt(first, true);
  expect(receipts()[0].state).toBe("timeout");
  vi.setSystemTime(placeCard.created + lifetime);
  await checkReceipt(first);
  expect(receipts()).toHaveLength(0);
});

it("never authorizes a place card download from a timed pass without a verifiable ref", async () => {
  grantTimed(placeCard.work, paid.orderId);
  expect(await verifyPlaceCardPass()).toBe(false);
});

it("requires a manual download and rechecks the order and SKU without extending the pass", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(placeCard.created);
  remember(placeCard);
  window.dispatchEvent = vi.fn();
  const download = vi.fn();
  vi.stubGlobal("document", { createElement: () => ({ click: download }) });
  const request = vi.fn(async () => Response.json({ ...paid, product: "placecard" }));
  vi.stubGlobal("fetch", request);
  await checkReceipt(first);
  expect(hasTimed("place-cards")).toBe(true);
  expect(download).not.toHaveBeenCalled();
  expect(matches(receipts()[0], "pack", "christmas")).toBe(false);
  expect(matches(receipts()[0], "list", placeCard.work)).toBe(false);
  expect(hasTimed("address-labels")).toBe(false);
  vi.setSystemTime(placeCard.created + 2 * lifetime);
  await checkReceipt(first);
  expect(receipts()).toHaveLength(0);
  expect(await verifyPlaceCardPass()).toBe(true);
  expect(request).toHaveBeenLastCalledWith("/api/svg/waffo-status", expect.objectContaining({ body: JSON.stringify({ ref: first, product: "placecard" }) }));
  expect(hasTimed(placeCard.work, placeCard.created + 7 * lifetime)).toBe(false);
  request.mockResolvedValueOnce(Response.json({ ok: false, reason: "refunded" }));
  expect(await verifyPlaceCardPass()).toBe(false);
  expect(hasTimed(placeCard.work)).toBe(false);
});

it("returns a localized verification step instead of assuming payment", () => {
  const html = readFileSync("public/payment-complete.html", "utf8");
  for (const phrase of ["Checking payment", "正在确认付款", "Verificando o pagamento", "Verificando el pago"]) expect(html).toContain(phrase);
  expect(html).not.toContain("window.close");
});
