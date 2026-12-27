import { paidEnabled, type PaymentEnv } from "../../../lib/paypal";
import { checkOrder, isWaffoRef, waffoEnabled } from "../../../lib/waffo";

type Context = { env: PaymentEnv; request: Request };

/** POST /api/svg/waffo-status {ref} — unlock only once Waffo reports the order as paid. */
export async function onRequestPost({ env, request }: Context): Promise<Response> {
  if (!paidEnabled(env) || !waffoEnabled(env)) return Response.json({ error: "payments off" }, { status: 404 });
  const { ref, product } = (await request.json().catch(() => ({}))) as { ref?: unknown; product?: unknown };
  if (!isWaffoRef(ref)) return Response.json({ ok: false, reason: "bad ref" }, { status: 400 });
  try {
    const status = await checkOrder(env, ref);
    if (status.ok && product !== undefined && product !== status.product) {
      return Response.json({ ok: false, reason: "mismatch" }, { headers: { "cache-control": "no-store" } });
    }
    return Response.json(status, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("waffo status failed", error instanceof Error ? error.message : error);
    return Response.json({ ok: false, reason: "payment check failed" }, { status: 502 });
  }
}
