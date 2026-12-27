import { asProduct } from "../../../lib/waffo";
import { captureOrder, paidEnabled, paypalEnabled, type PaymentEnv } from "../../../lib/paypal";

type Context = { env: PaymentEnv; request: Request };

/** POST /api/svg/capture {orderId, product} — capture the order; unlock only if PayPal confirms the money. */
export async function onRequestPost({ env, request }: Context): Promise<Response> {
  if (!paypalEnabled(env)) return Response.json({ error: "PayPal disabled" }, { status: 503 });
  if (!paidEnabled(env)) return Response.json({ error: "payments off" }, { status: 404 });
  const { orderId, product } = (await request.json().catch(() => ({}))) as { orderId?: unknown; product?: unknown };
  if (typeof orderId !== "string") return Response.json({ ok: false, reason: "missing order" }, { status: 400 });
  try {
    const result = await captureOrder(env, orderId, fetch, product === undefined ? undefined : asProduct(product));
    return Response.json(result, { status: result.ok ? 200 : 402, headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("svg capture failed", error instanceof Error ? error.message : error);
    return Response.json({ ok: false, reason: "payment check failed" }, { status: 502 });
  }
}
