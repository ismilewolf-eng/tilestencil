import { sanitizeCustomId } from "../../../lib/attribution";
import { createOrder, offered, paidEnabled, paypalEnabled, type PaymentEnv } from "../../../lib/paypal";
import { asProduct } from "../../../lib/waffo";

type Context = { env: PaymentEnv; request: Request };

/**
 * POST /api/svg/order — create a PayPal order for one SVG export at the configured price.
 * The optional body { source } is the buyer's first-referrer tag (lib/attribution), stored
 * as the order's custom_id so sales can be traced to Google, ChatGPT and so on.
 */
export async function onRequestPost({ env, request }: Context): Promise<Response> {
  if (!paypalEnabled(env)) return Response.json({ error: "PayPal disabled" }, { status: 503 });
  if (!paidEnabled(env)) return Response.json({ error: "payments off" }, { status: 404 });
  try {
    const body = (await request.json().catch(() => ({}))) as { source?: unknown; product?: unknown };
    const product = asProduct(body.product);
    if (!offered(env, product)) return Response.json({ error: `${product} not offered` }, { status: 404 });
    return Response.json(await createOrder(env, (input, init) => fetch(input, init), sanitizeCustomId(body.source), product), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("svg order failed", error instanceof Error ? error.message : error);
    return Response.json({ error: "could not start payment" }, { status: 502 });
  }
}
