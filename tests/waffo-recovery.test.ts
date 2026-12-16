import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { checkReceipt, fingerprint, forget, hydrate, lifetime, matches, receipts, remember } from "../lib/waffo-recovery";
import { grantTimed, hasTimed } from "../lib/unlock";

const first = "ts_" + "1".repeat(32);
const second = "ts_" + "2".repeat(32);
const input = { product: "svg", ref: first, work: "text:example", locale: "pt-BR", path: "/pt/moldes-de-letras", url: "https://example.org/pay", created: Date.now() } as const;
const paid = { ok: true, orderId: "ORD_test", product: "svg" };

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

it("returns a localized verification step instead of assuming payment", () => {
  const html = readFileSync("public/payment-complete.html", "utf8");
  for (const phrase of ["Checking payment", "正在确认付款", "Verificando o pagamento", "Verificando el pago"]) expect(html).toContain(phrase);
  expect(html).not.toContain("window.close");
});
