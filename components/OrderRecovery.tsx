"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { tr, type Locale } from "@/lib/locale";
import { canContinue, checkoutView, checkReceipt, continuing, forget, useReceipts, type Receipt } from "@/lib/waffo-recovery";

export function DownloadLabel({ locale, format }: { locale: Locale; format: string }) {
  return <>{tr(locale, "已付款 · 点击下载 {format}", "Paid · Download {format}", { format })}</>;
}

export function FileLink({ blob, name, locale, format }: { blob: Blob; name: string; locale: Locale; format: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const href = URL.createObjectURL(blob);
    setUrl(href);
    return () => URL.revokeObjectURL(href);
  }, [blob]);
  return url ? <a className="svg-dialog-download" href={url} download={name}><DownloadLabel locale={locale} format={format} /></a> : null;
}

export function OrderStatus({ order }: { order: Receipt }) {
  const t = (zh: string, en: string) => tr(order.locale, zh, en);
  const paid = order.state === "paid";
  const view = checkoutView(order.ref);
  const confirming = view === "confirming";
  const label = confirming ? t("正在确认付款，请勿重复支付。", "Checking payment. Do not pay again.") : {
    waiting: view === "opened" ? t("结账页已在新标签页打开。", "Checkout opened in a new tab.")
      : view === "blocked" ? t("结账页未打开，浏览器可能拦截了新标签页。", "Checkout did not open. Your browser may have blocked the new tab.")
      : t("已付款？请检查订单状态。", "Already paid? Check your payment status."),
    paid: t("已付款，可再次下载。", "Paid. You can download again."),
    timeout: t("确认超时，请重新查询。", "Confirmation timed out. Check again."),
    network: t("网络异常，请联网后重试。", "Connection failed. Reconnect and check again."),
    refunded: t("已退款或正在退款，文件未解锁。", "Refunded or refund pending. Download unavailable."),
    mismatch: t("订单不匹配，请联系支持。", "Order mismatch. Please contact support."),
  }[order.state];
  const format = order.product === "pack" ? "ZIP" : order.product === "svg" ? "SVG" : "PDF";
  return <section className="order-status">
    <strong role="status">{format} · {label}</strong>
    {order.volatile && <p>{t("无法保存本机记录。请保留此页。", "Storage unavailable. Keep this page open.")}</p>}
    {canContinue(order) && <a className="order-continue" href={order.url} target="_blank" rel="noopener noreferrer" onClick={event => {
      if (!canContinue(order)) event.preventDefault();
      else continuing(order.ref);
    }}>{t("继续原订单付款", "Continue checkout")}</a>}
    {!paid && !order.refunded && <button type="button" className="text-button" disabled={confirming} onClick={() => void checkReceipt(order.ref, false, true)}>{t("我已付款，马上检查", "I've paid, check now")}</button>}
    {paid && order.product === "pack" && <a href="/free-stencils/christmas/#pack"><DownloadLabel locale={order.locale} format="ZIP" /></a>}
    {(!paid || order.volatile) && <p>{t("付款后请回到原浏览器。需要帮助？请发邮件并提供付款邮箱或订单号。", "Return to this browser after checkout. Need help? Email your payment email or order number.")} <a href="mailto:ismilewolf@gmail.com">ismilewolf@gmail.com</a></p>}
    <button type="button" className="text-button" onClick={() => {
      if (window.confirm(t("清除后将无法恢复此订单。确定吗？", "You will lose recovery for this order. Continue?"))) forget(order.ref);
    }}>{t("清除本机记录", "Clear local record")}</button>
  </section>;
}

export function OrderRecovery() {
  const path = usePathname();
  const orders = useReceipts();
  useEffect(() => {
    const ref = location.hash.slice(1);
    const target = orders.find(order => order.ref === ref && order.path === path && order.state === "paid");
    if (!target) return;
    const locate = () => {
      const control = Array.from(document.querySelectorAll<HTMLElement>("[data-delivery]")).find(element =>
        element.dataset.delivery === target.product + ":" + target.work && !element.matches(":disabled") && element.getClientRects().length);
      if (!control) return false;
      control.scrollIntoView({ block: "center" });
      control.focus({ preventScroll: true });
      history.replaceState(history.state, "", location.pathname + location.search);
      return true;
    };
    if (locate()) return;
    const observer = new MutationObserver(() => { if (locate()) observer.disconnect(); });
    observer.observe(document.body, { attributes: true, childList: true, subtree: true });
    const timer = setTimeout(() => observer.disconnect(), 15000);
    return () => { clearTimeout(timer); observer.disconnect(); };
  }, [orders, path]);
  return orders.filter(order => order.path === path || path.endsWith("/privacy")).map(order => <OrderStatus key={order.ref} order={order} />);
}
