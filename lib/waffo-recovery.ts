import { useSyncExternalStore } from "react";
import type { Product, WaffoStatus } from "./waffo";
import type { Locale } from "./locale";
import type { MeasurementUnit, PageOrientation, PaperSize } from "./geometry";
import type { RenderMode } from "./pdf-export";
import type { StencilFontId } from "@/components/LetterStencilSource";
import { grantPack, grantTimed, revokePurchase, timedPass } from "./unlock";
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
type CheckoutView = "opened" | "blocked" | "recovering" | "confirming";
const views = new Map<string, CheckoutView>();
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

export function checkoutView(ref: string) {
  return views.get(ref);
}

function show(ref: string, view?: CheckoutView) {
  if (views.get(ref) === view) return;
  if (view) views.set(ref, view);
  else views.delete(ref);
  publish([...orders]);
}

export function handoff(ref: string, tab: Window | null) {
  const order = orders.find(item => item.ref === ref);
  if (!order?.url || !canContinue(order)) return;
  checked.set(ref, Date.now());
  try {
    if (tab && !tab.closed) {
      tab.opener = null;
      tab.location.href = order.url;
      show(ref, "opened");
      return;
    }
  } catch {}
  show(ref, "blocked");
}

export function continuing(ref: string) {
  if (views.get(ref) === "blocked") show(ref);
}

export function canContinue(order: Receipt) {
  const view = checkoutView(order.ref);
  return order.state === "waiting" && !order.orderId && !order.refunded && !!order.url &&
    view !== "confirming" && view !== "recovering" && Date.now() - order.created < hour;
}

function save(data: RecordData, state: Receipt["state"]) {
  if (state === "paid" || state === "refunded") views.delete(data.ref);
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
  views.delete(ref);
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
        if (data.refunded) views.delete(data.ref);
        else views.set(data.ref, "recovering");
        publish([...orders.filter(order => order.ref !== data.ref), {
          ...data, state: data.refunded ? "refunded" : "waiting", volatile: false,
        }]);
      } catch { localStorage.removeItem(key); }
    }
  } catch {}
}

function setState(ref: string, state: Receipt["state"]) {
  if (state !== "waiting" && state !== "network") views.delete(ref);
  publish(orders.map(order => order.ref === ref ? { ...order, state } : order));
}

async function fetchStatus(ref: string, signal: AbortSignal, product: Product): Promise<WaffoStatus> {
  const response = await fetch("/api/svg/waffo-status", {
    referrerPolicy: "no-referrer",
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(product === "placecard" ? { ref, product } : { ref }), signal,
  });
  if (!response.ok) throw new Error("status");
  return response.json();
}

export async function verifyPlaceCardPass() {
  const work = "place-cards";
  const pass = timedPass(work);
  const receipt = orders.find(order => matches(order, "placecard", work) && order.state === "paid");
  const ref = pass?.ref ?? receipt?.ref;
  if (!ref) return false;
  const result = await fetchStatus(ref, AbortSignal.timeout(12000), "placecard");
  const orderId = pass?.orderId ?? receipt?.orderId;
  if (result.ok && result.product === "placecard" && result.orderId === orderId) {
    return pass ? timedPass(work)?.orderId === orderId : orders.some(order => order.ref === ref && order.state === "paid");
  }
  if (!result.ok && result.reason === "refunded" && orderId) {
    revokePurchase(orderId, work);
    if (receipt?.ref === ref) save({ ...receipt, refunded: true, url: undefined }, "refunded");
  }
  return false;
}

export async function checkReceipt(ref: string, auto = false, explicit = false, focused = !auto) {
  const order = orders.find(item => item.ref === ref);
  if (!order || order.refunded) return;
  const age = Date.now() - order.created;
  if (age >= lifetime) return forget(ref);
  if (explicit) show(ref, "confirming");
  else if (focused && !auto && views.get(ref) === "opened") show(ref);
  if (active.has(ref)) return;
  if (auto && (order.state === "paid" || order.state === "mismatch" || order.state === "timeout")) return;
  if (auto && age >= hour && !order.orderId) return setState(ref, "timeout");
  const delay = auto ? (order.state === "network" || age > 180000 ? 15000 : 3000) : 900;
  if (!explicit && Date.now() - (checked.get(ref) ?? 0) < delay) return;
  checked.set(ref, Date.now());
  const controller = new AbortController();
  active.set(ref, controller);
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const result = await fetchStatus(ref, controller.signal, order.product);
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
    if (current.product === "placecard") grantTimed(current.work, result.orderId, confirmed, ref);
    if (!current.orderId) trackFunnelEvent("unlock_complete", current.path, undefined, result.product);
  } catch {
    if (active.get(ref) === controller) setState(ref, controller.signal.aborted ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
    if (active.get(ref) === controller) {
      active.delete(ref);
      const view = views.get(ref);
      if (view === "recovering" || view === "confirming") show(ref);
    }
  }
}

function start() {
  const refresh = (event?: Event) => {
    const focused = event?.type === "pageshow" || event?.type === "focus";
    hydrate();
    for (const order of orders) {
      const returned = location.hash === "#" + order.ref && location.pathname === order.path && order.state === "waiting";
      void checkReceipt(order.ref, false, returned, focused);
    }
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
