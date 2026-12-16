"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { tr, type Locale } from "@/lib/locale";
import { checkReceipt, forget, useReceipts, type Receipt } from "@/lib/waffo-recovery";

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
  const label = {
    waiting: t("正在确认付款，请勿重复支付。", "Waiting for confirmation. Do not pay again."),
    paid: t("已付款，可再次下载。", "Paid. You can download again."),
    timeout: t("确认超时，请重新查询。", "Confirmation timed out. Check again."),
    network: t("网络异常，请联网后重试。", "Connection failed. Reconnect and check again."),
    refunded: t("已退款或正在退款，文件未解锁。", "Refunded or refund pending. Download unavailable."),
    mismatch: t("订单不匹配，请联系支持。", "Order mismatch. Please contact support."),
  }[order.state];
  const format = order.product === "pack" ? "ZIP" : order.product === "svg" ? "SVG" : "PDF";
  const canContinue = order.url && !order.orderId && !order.refunded && Date.now() - order.created < 3600000;
  return <section className="order-status">
    <strong role="status">{format} · {label}</strong>
    {order.volatile && <p>{t("无法保存本机记录。请保留此页。", "Storage unavailable. Keep this page open.")}</p>}
    {canContinue && <a href={order.url} target={order.volatile || order.product === "list" || order.work.startsWith("image:") ? "_blank" : "_self"} rel="noopener noreferrer">{t("继续原订单付款", "Continue checkout")}</a>}
    {!paid && !order.refunded && <button type="button" className="text-button" onClick={() => void checkReceipt(order.ref)}>{t("我已付款，马上检查", "I've paid, check now")}</button>}
    {paid && order.product === "pack" && <a href="/free-stencils/christmas/#pack"><DownloadLabel locale={order.locale} format="ZIP" /></a>}
    {(!paid || order.volatile) && <p>{t("请回原浏览器，不要重复付款。找不到订单？请发邮件并提供付款邮箱或订单号。", "Return to the original browser. Do not pay again. Need help? Email your payment email or order number.")} <a href="mailto:ismilewolf@gmail.com">ismilewolf@gmail.com</a></p>}
    <button type="button" className="text-button" onClick={() => {
      if (window.confirm(t("清除后将无法恢复此订单。确定吗？", "You will lose recovery for this order. Continue?"))) forget(order.ref);
    }}>{order.orderId || order.refunded ? t("清除本机记录", "Clear local record") : t("放弃未付订单", "Abandon unpaid order")}</button>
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
