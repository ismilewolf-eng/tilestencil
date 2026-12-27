/**
 * Server-side PayPal helpers for paid SVG exports, used by the Cloudflare Pages
 * Functions in /functions. Kept free of platform types so they can be unit tested
 * with a mocked fetch.
 *
 * Environment (Pages project settings → Variables and secrets):
 *   PAYPAL_CLIENT_ID, PAYPAL_SECRET   REST app credentials (sandbox or live)
 *   PAYPAL_ENV                        "sandbox" (default) or "live"
 *   SVG_PAID                          "1" turns paid SVG on; anything else keeps SVG free
 *   SVG_PRICE_USD                     price per stencil, default "1.99"
 *   PLACECARD_PRICE_USD              guest list PDF, default "4.99"
 *   PACK_PRICE_USD                    price of the Christmas pack (all Christmas SVGs), default "4.99"
 */

import { placecardId, waffoEnabled, waffoTestMode, type Product, type WaffoEnv } from "./waffo";

export interface PaymentEnv extends WaffoEnv {
  PAYPAL_ENABLED?: string;
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_SECRET?: string;
  PAYPAL_ENV?: string;
  SVG_PAID?: string;
  SVG_PRICE_USD?: string;
  PACK_PRICE_USD?: string;
  SHEET_PRICE_USD?: string;
  LIST_PRICE_USD?: string;
  PLACECARD_PRICE_USD?: string;
}

type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export const DEFAULT_PRICE = "1.99";

export function apiBase(env: PaymentEnv): string {
  return env.PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
}

export function price(env: PaymentEnv): string {
  const value = Number(env.SVG_PRICE_USD ?? DEFAULT_PRICE);
  return Number.isFinite(value) && value >= 0.5 && value <= 100 ? value.toFixed(2) : DEFAULT_PRICE;
}

export const DEFAULT_PACK_PRICE = "4.99";

export function packPrice(env: PaymentEnv): string {
  const value = Number(env.PACK_PRICE_USD ?? DEFAULT_PACK_PRICE);
  return Number.isFinite(value) && value >= 0.5 && value <= 100 ? value.toFixed(2) : DEFAULT_PACK_PRICE;
}

/** The print-shop PDF: a pattern on one large sheet. Priced like one SVG unless set otherwise. */
export function sheetPrice(env: PaymentEnv): string {
  const value = Number(env.SHEET_PRICE_USD ?? price(env));
  return Number.isFinite(value) && value >= 0.5 && value <= 100 ? value.toFixed(2) : price(env);
}

export const DEFAULT_LIST_PRICE = "2.99";

/** The full print file of a list tool (address labels, raffle tickets) beyond its free amount. */
export function listPrice(env: PaymentEnv): string {
  const value = Number(env.LIST_PRICE_USD ?? DEFAULT_LIST_PRICE);
  return Number.isFinite(value) && value >= 0.5 && value <= 100 ? value.toFixed(2) : DEFAULT_LIST_PRICE;
}

export function listEnabled(env: PaymentEnv): boolean {
  return paidEnabled(env) && (!waffoEnabled(env) || Boolean(env.WAFFO_LIST_PRODUCT_ID));
}

export const DEFAULT_PLACECARD_PRICE = "4.99";

export function placecardPrice(env: PaymentEnv): string {
  const value = Number(env.PLACECARD_PRICE_USD ?? DEFAULT_PLACECARD_PRICE);
  return Number.isFinite(value) && value >= 0.5 && value <= 100 ? value.toFixed(2) : DEFAULT_PLACECARD_PRICE;
}

export function placecardEnabled(env: PaymentEnv): boolean {
  return paidEnabled(env) && (!waffoEnabled(env) || Boolean(placecardId(env)));
}

export const priceFor = (env: PaymentEnv, product: Product) =>
  ({ svg: price, pack: packPrice, sheet: sheetPrice, list: listPrice, placecard: placecardPrice })[product](env);

/** Offered only when every checkout row can sell it: with Waffo on, that needs its own Waffo product. */
export function sheetEnabled(env: PaymentEnv): boolean {
  return paidEnabled(env) && (!waffoEnabled(env) || Boolean(env.WAFFO_SHEET_PRODUCT_ID));
}

export const offered = (env: PaymentEnv, product: Product) =>
  ({ svg: paidEnabled, pack: packEnabled, sheet: sheetEnabled, list: listEnabled, placecard: placecardEnabled })[product](env);

const DESCRIPTION: Record<Product, string> = {
  svg: "TileStencil cut-ready SVG stencil export",
  pack: "TileStencil Christmas SVG pack",
  sheet: "TileStencil print-shop pattern PDF",
  placecard: "TileStencil place card full guest list PDF",
  list: "TileStencil full print file (labels or tickets)",
};

/**
 * The pack is offered only when every checkout row can sell it: with Waffo on, that needs its
 * own Waffo product. Keep the existing single-SVG price exclusion for the pack.
 */
export function packEnabled(env: PaymentEnv): boolean {
  return paidEnabled(env) && packPrice(env) !== price(env) && (!waffoEnabled(env) || Boolean(env.WAFFO_PACK_PRODUCT_ID));
}

export function paypalEnabled(env: PaymentEnv): boolean {
  return env.PAYPAL_ENABLED === "1" && Boolean(env.PAYPAL_CLIENT_ID) && Boolean(env.PAYPAL_SECRET);
}

export function paidEnabled(env: PaymentEnv): boolean {
  return env.SVG_PAID === "1" && (paypalEnabled(env) || waffoEnabled(env));
}

/**
 * What the browser needs to show the checkout: the PayPal button, plus the Waffo card /
 * wallet checkout when it is configured. Never includes a secret.
 */
export function publicConfig(env: PaymentEnv) {
  if (!paidEnabled(env)) return { paid: false };
  return {
    paid: true,
    ...(paypalEnabled(env) ? { clientId: env.PAYPAL_CLIENT_ID, sandbox: env.PAYPAL_ENV !== "live" } : {}),
    price: price(env),
    currency: "USD",
    ...(waffoEnabled(env) ? { waffo: { test: waffoTestMode(env) } } : {}),
    ...(packEnabled(env) ? { pack: { price: packPrice(env) } } : {}),
    ...(sheetEnabled(env) ? { sheet: { price: sheetPrice(env) } } : {}),
    ...(placecardEnabled(env) ? { placecard: { price: placecardPrice(env) } } : {}),
    ...(listEnabled(env) ? { list: { price: listPrice(env) } } : {}),
  };
}

async function accessToken(env: PaymentEnv, fetchImpl: Fetch): Promise<string> {
  const basic = btoa(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_SECRET}`);
  const response = await fetchImpl(`${apiBase(env)}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  if (!response.ok) throw new Error(`paypal auth ${response.status}`);
  return ((await response.json()) as { access_token: string }).access_token;
}

/** customId: optional first-referrer tag shown as "Custom" on the PayPal transaction (max 127 chars). */
export async function createOrder(env: PaymentEnv, fetchImpl: Fetch = fetch, customId = "", product: Product = "svg"): Promise<{ id: string }> {
  if (!offered(env, product)) throw new Error(`${product} not offered`);
  const token = await accessToken(env, fetchImpl);
  const response = await fetchImpl(`${apiBase(env)}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          // Comes back on the captured order, so it tells same-priced products apart.
          reference_id: product,
          description: DESCRIPTION[product],
          amount: { currency_code: "USD", value: priceFor(env, product) },
          ...(customId ? { custom_id: customId.slice(0, 127) } : {}),
        },
      ],
      application_context: { brand_name: "TileStencil", shipping_preference: "NO_SHIPPING", user_action: "PAY_NOW" },
    }),
  });
  if (!response.ok) throw new Error(`paypal create ${response.status}`);
  const order = (await response.json()) as { id: string };
  return { id: order.id };
}

export type CaptureResult = { ok: true; orderId: string; product: Product } | { ok: false; reason: string };

/**
 * Capture the approved order and accept it only if PayPal reports the money as
 * captured for the expected amount. The browser's word that it "paid" is never trusted.
 */
export async function captureOrder(env: PaymentEnv, orderId: string, fetchImpl: Fetch = fetch, expected?: Product): Promise<CaptureResult> {
  if (!/^[A-Z0-9]{8,32}$/.test(orderId)) return { ok: false, reason: "bad order id" };
  const token = await accessToken(env, fetchImpl);
  const response = await fetchImpl(`${apiBase(env)}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  const body = (await response.json().catch(() => ({}))) as {
    status?: string;
    purchase_units?: Array<{ payments?: { captures?: Array<{ status?: string; amount?: { value?: string; currency_code?: string } }> } }>;
    details?: Array<{ issue?: string }>;
  };
  // A second capture of the same order means it was already paid (e.g. a retried request).
  if (!response.ok && body.details?.some((d) => d.issue === "ORDER_ALREADY_CAPTURED")) {
    return verifyOrder(env, orderId, token, fetchImpl, expected);
  }
  if (!response.ok) return { ok: false, reason: `capture ${response.status}` };
  return checkCaptured(env, orderId, body, expected);
}

async function verifyOrder(env: PaymentEnv, orderId: string, token: string, fetchImpl: Fetch, expected?: Product): Promise<CaptureResult> {
  const response = await fetchImpl(`${apiBase(env)}/v2/checkout/orders/${orderId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return { ok: false, reason: `lookup ${response.status}` };
  return checkCaptured(env, orderId, await response.json(), expected);
}

function checkCaptured(env: PaymentEnv, orderId: string, body: unknown, expected?: Product): CaptureResult {
  const order = body as {
    status?: string;
    purchase_units?: Array<{ reference_id?: string; payments?: { captures?: Array<{ status?: string; amount?: { value?: string; currency_code?: string } }> } }>;
  };
  const capture = order.purchase_units?.[0]?.payments?.captures?.[0];
  if (order.status !== "COMPLETED" || capture?.status !== "COMPLETED") return { ok: false, reason: "not completed" };
  if (capture.amount?.currency_code !== "USD") return { ok: false, reason: "amount mismatch" };
  // Only legacy single SVG orders can lack a reference. The pack and place cards share a price.
  const product = order.purchase_units?.[0]?.reference_id ?? "svg";
  if (expected && product !== expected) return { ok: false, reason: "product mismatch" };
  if (product !== "svg" && product !== "sheet" && product !== "list" && product !== "pack" && product !== "placecard") {
    return { ok: false, reason: "unknown product" };
  }
  return offered(env, product) && capture.amount.value === priceFor(env, product)
    ? { ok: true, orderId, product }
    : { ok: false, reason: "amount mismatch" };
}
