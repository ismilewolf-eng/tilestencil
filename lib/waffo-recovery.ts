import { useSyncExternalStore } from "react";
import type { Product, WaffoStatus } from "./waffo";
import type { Locale } from "./locale";
import type { MeasurementUnit, PageOrientation, PaperSize } from "./geometry";
import type { RenderMode } from "./pdf-export";
import type { StencilFontId } from "@/components/LetterStencilSource";
import { grantPack, grantTimed, revokePurchase } from "./unlock";
import { trackFunnelEvent } from "./funnel";

export type LetterDraft = {
  text: string; fontId: StencilFontId; unit: MeasurementUnit; widthInput: string; heightInput: string;
  keepAspectRatio: boolean; paperSize: PaperSize; orientation: PageOrientation; marginInput: string;
  overlapInput: string; renderMode: RenderMode; threshold: number; invert: boolean; bridgesOn: boolean; bridgeMm: number;
};
export type Purchase = { product: Product; work: string; draft?: LetterDraft };
type RecordData = Purchase & {
  ref: string; url?: string; path: string; locale: Locale; created: number;
  orderId?: string; confirmed?: number; refunded?: boolean;
};
export type Receipt = RecordData & {
  state: "waiting" | "network" | "timeout" | "refunded" | "paid" | "mismatch";
  volatile: boolean;
};
const prefix = "tilestencil:checkout:";
const hour = 3600000;
export const lifetime = 24 * hour;
const listeners = new Set<() => void>();
const active = new Map<string, AbortController>();
const checked = new Map<string, number>();
const empty: Receipt[] = [];
let orders = empty;

export function matches(order: Purchase, product: Product, work: string) {
  return Boolean(work) && order.product === product && order.work === work;
}

export async function fingerprint(content: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(content));
  return Array.from(new Uint8Array(digest, 0, 16), byte => byte.toString(16).padStart(2, "0")).join("");
}

function publish(next: Receipt[]) {
  orders = next;
  listeners.forEach(listener => listener());
}

function save(data: RecordData, state: Receipt["state"]) {
  let volatile = false;
  try {
    localStorage.setItem(prefix + data.ref, JSON.stringify({ ...data, state: undefined, volatile: undefined }));
  } catch {
    volatile = true;
  }
  publish([{ ...data, state, volatile }, ...orders.filter(order => order.ref !== data.ref)]);
}

export function remember(data: RecordData) {
  if (!/^ts_[a-f0-9]{32}$/.test(data.ref) || !data.work || !data.url?.startsWith("https://")) throw new Error("checkout");
  save(data, "waiting");
}

export function forget(ref: string) {
  active.get(ref)?.abort();
  active.delete(ref);
  checked.delete(ref);
  try { localStorage.removeItem(prefix + ref); } catch {}
  publish(orders.filter(order => order.ref !== ref));
}

export function hydrate() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue;
      try {
        const data: RecordData = JSON.parse(localStorage.getItem(key) ?? "null");
        if (!data || !/^ts_[a-f0-9]{32}$/.test(data.ref) || key !== prefix + data.ref || !data.work ||
            !(data.created <= Date.now() && Date.now() - data.created < lifetime)) {
          localStorage.removeItem(key);
          continue;
        }
        if (data.url && !data.url.startsWith("https://")) delete data.url;
        const existing = orders.find(order => order.ref === data.ref);
        if (existing && !data.refunded && (!data.orderId || existing.orderId)) continue;
        if (data.refunded && existing?.orderId) revokePurchase(existing.orderId, existing.work);
        publish([...orders.filter(order => order.ref !== data.ref), {
          ...data, state: data.refunded ? "refunded" : "waiting", volatile: false,
        }]);
      } catch { localStorage.removeItem(key); }
    }
  } catch {}
}

function setState(ref: string, state: Receipt["state"]) {
  publish(orders.map(order => order.ref === ref ? { ...order, state } : order));
}

export async function checkReceipt(ref: string, auto = false) {
  const order = orders.find(item => item.ref === ref);
  if (!order || active.has(ref)) return;
  const age = Date.now() - order.created;
  if (age >= lifetime) return forget(ref);
  if (order.refunded) return;
  if (auto && (order.state === "paid" || order.state === "mismatch" || order.state === "timeout")) return;
  if (auto && age >= hour && !order.orderId) return setState(ref, "timeout");
  const delay = auto ? (order.state === "network" || age > 180000 ? 15000 : 3000) : 900;
  if (Date.now() - (checked.get(ref) ?? 0) < delay) return;
  checked.set(ref, Date.now());
  const controller = new AbortController();
  active.set(ref, controller);
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch("/api/svg/waffo-status", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref }), signal: controller.signal,
    });
    if (!response.ok) throw new Error("status");
    const result: WaffoStatus = await response.json();
    const current = orders.find(item => item.ref === ref);
    if (!current || current.refunded || active.get(ref) !== controller) return;
    if (!result.ok) {
      if (result.reason === "refunded") {
        if (current.orderId) revokePurchase(current.orderId, current.work);
        save({ ...current, refunded: true, url: undefined, draft: undefined }, "refunded");
      } else if (result.reason === "pending" || result.reason === "not found") {
        setState(ref, age >= hour ? "timeout" : "waiting");
      } else setState(ref, "mismatch");
      return;
    }
    if (!result.orderId || result.product !== current.product || (current.orderId && current.orderId !== result.orderId)) {
      return setState(ref, "mismatch");
    }
    const confirmed = current.confirmed ?? Date.now();
    if (!current.orderId || current.volatile) save({ ...current, url: undefined, orderId: result.orderId, confirmed }, "paid");
    else if (current.state !== "paid") setState(ref, "paid");
    if (current.product === "pack") grantPack(result.orderId);
    if (current.product === "list") grantTimed(current.work, result.orderId, confirmed);
    if (!current.orderId) trackFunnelEvent("unlock_complete", current.path, undefined, result.product);
  } catch {
    if (active.get(ref) === controller) setState(ref, controller.signal.aborted ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
    if (active.get(ref) === controller) active.delete(ref);
  }
}

function start() {
  const refresh = () => {
    hydrate();
    for (const order of orders) void checkReceipt(order.ref);
  };
  const storage = (event: StorageEvent) => {
    if (event.key?.startsWith(prefix) && event.newValue === null) {
      const ref = event.key.slice(prefix.length);
      if (orders.some(order => order.ref === ref)) forget(ref);
    } else if (event.key?.startsWith(prefix) || event.key === "tilestencil:return") refresh();
  };
  const events = ["pageshow", "focus", "online"];
  events.forEach(name => window.addEventListener(name, refresh));
  window.addEventListener("storage", storage);
  const timer = setInterval(() => {
    for (const order of orders) void checkReceipt(order.ref, true);
  }, 3000);
  refresh();
  return () => {
    clearInterval(timer);
    events.forEach(name => window.removeEventListener(name, refresh));
    window.removeEventListener("storage", storage);
  };
}

let stop: (() => void) | undefined;
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) stop = start();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) stop?.();
  };
}
export const receipts = () => orders;
export const useReceipts = () => useSyncExternalStore(subscribe, receipts, () => empty);
export function usePurchased(product: Product, work: string) {
  return useReceipts().some(order => order.state === "paid" && matches(order, product, work));
}
