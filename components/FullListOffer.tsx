"use client";

import { usePurchased } from "@/lib/waffo-recovery";
import { useEffect, useRef, useState } from "react";
import { PayDialog, paymentConfigOnce } from "@/components/ChristmasPack";
import type { SvgPaymentConfig } from "@/components/SvgPaywall";
import { grantTimed, hasTimed, PACK_EVENT } from "@/lib/unlock";

import { PostExportOffer } from "@/components/PostExportOffer";

export interface ListAccess {
  product: "list" | "placecard";
  /** Payment settings are known. */
  ready: boolean;
  slug: string;
  purchased: boolean;
  /** No limit applies: payments are off, or this tool has been paid for. */
  unlimited: boolean;
  /** Price of the full file, when it is on sale. */
  price: string | null;
  config: SvgPaymentConfig | null;
  markPaid: (orderId: string) => void;
}

/** Whether this browser may download the full file of a list tool, and what it costs if not. */
export function useListAccess(slug: string): ListAccess {
  const [config, setConfig] = useState<SvgPaymentConfig | null>(null);
  const product = slug === "place-cards" ? "placecard" : "list";
  const recovered = usePurchased(product, slug);
  const [paid, setPaid] = useState(false);
  useEffect(() => {
    void paymentConfigOnce().then(setConfig);
    const read = () => setPaid(hasTimed(slug));
    read();
    window.addEventListener(PACK_EVENT, read);
    window.addEventListener("storage", read);
    window.addEventListener("focus", read);
    const clock = setInterval(read, 30000);
    return () => {
      clearInterval(clock);
      window.removeEventListener(PACK_EVENT, read);
      window.removeEventListener("storage", read);
      window.removeEventListener("focus", read);
    };
  }, [slug]);
  const price = config?.paid === true ? (config[product]?.price ?? null) : null;
  return {
    slug, product, purchased: paid || recovered,
    ready: config !== null,
    unlimited: recovered || paid || (product === "list" && config !== null && config.paid !== "unknown" && price === null),
    price,
    config,
    markPaid: (orderId) => {
      grantTimed(slug, orderId);
      setPaid(true);
    },
  };
}

/** Under the free download when the list is longer than the free amount: the whole list in one file. */
export function FullListOffer({
  access,
  total,
  free,
  noun,
  onPaid,
  offer,
  disabled = false,
}: {
  access: ListAccess;
  total: number;
  free: number;
  /** "labels" or "tickets". */
  noun: string;
  onPaid?: () => void;
  disabled?: boolean;
  offer?: { showKey: number; dismiss: () => void };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  const showOffer = !disabled && access.ready && !access.unlimited && access.price !== null && total > free;
  const openCheckout = () => setOpen(true);
  const count = total.toLocaleString("en-US");
  return (
    <>
      {access.product === "list" && access.purchased && total > free && <button className="primary-button export-button" type="button" data-delivery={"list:" + access.slug} onClick={onPaid}>
        Paid · Download full PDF again
      </button>}
      {showOffer && offer && <PostExportOffer product={access.product} showKey={offer.showKey} onDismiss={offer.dismiss}
        kicker="FREE SAMPLE DOWNLOADED" title={`First ${free} ${noun} saved — unlock all ${count} in one PDF`}
        body="One payment unlocks unlimited exports in this browser for 7 days, so you can fix typos or update your list and reprint anytime."
        primary={{ label: `Download all ${count} ${noun}`, price: `$${access.price}`, onClick: openCheckout }}
        note="One-time payment · 7-day unlimited pass · 14-day refund guarantee" />}
      {showOffer && !(access.product === "placecard" && offer?.showKey) && <div className="print-shop" role="region" aria-label={`All ${total} ${noun}`}>
        <p className="print-shop-title">
          Your list has {total.toLocaleString("en-US")} {noun}. The first {free} are free.
        </p>
        <p className="print-shop-text">
          Get all {total.toLocaleString("en-US")} in one print-ready PDF. One payment covers this tool for 7 days: edit the list and download as often as you
          need.
        </p>
        <button
          className="secondary-button export-button"
          type="button"
          onClick={openCheckout}
        >
          <span>
            All {total.toLocaleString("en-US")} {noun}
          </span>
          <span className="pattern-svg-price">${access.price}</span>
        </button>
      </div>}
      {open && <PayDialog
        title={`All ${total.toLocaleString("en-US")} ${noun}, ready to print`}
        work={access.slug}
        config={access.config}
        product={access.product}
        locale="en"
        onPaid={(orderId, purchased) => {
          if (purchased !== access.product) return;
          access.markPaid(orderId);
          dialog.current?.close();
          if (access.product === "list") onPaid?.();
        }}
        dialog={dialog}
        open={open}
        onClose={() => setOpen(false)}
      >
        The free file has the first {free} {noun}. Paying unlocks the full list, any number of times, for 7 days in this browser.
      </PayDialog>}
    </>
  );
}
