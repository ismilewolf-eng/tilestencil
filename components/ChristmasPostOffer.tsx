"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PayDialog, downloadChristmasPackZip, paymentConfigOnce } from "@/components/ChristmasPack";
import { PostExportOffer } from "@/components/PostExportOffer";
import type { SvgPaymentConfig } from "@/components/SvgPaywall";
import { grantPack, grantSingle, hasPack, hasSingle, PACK_EVENT } from "@/lib/unlock";
import type { Product } from "@/lib/waffo";

type Extra = { slug: string; label: string; download: () => void | Promise<unknown> };
interface Props {
  offer: { showKey: number; dismiss: () => void };
  title: string;
  body: string;
  packLabel: string;
  sheet?: Extra;
  svg?: Extra;
  disabled?: boolean;
}

export function ChristmasPostOffer({ offer, title, body, packLabel, sheet, svg, disabled }: Props) {
  const [config, setConfig] = useState<SvgPaymentConfig | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [receipt, setReceipt] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { void paymentConfigOnce().then(setConfig); }, []);
  if (config?.paid !== true) return null;
  const extra = sheet && config.sheet && !hasSingle(sheet.slug) ? sheet : svg && !hasSingle(svg.slug) ? svg : undefined;
  const open = (choice: Product) => { setProduct(choice); dialog.current?.showModal(); };
  const secondary = extra && {
    label: extra.label, price: `$${extra === sheet ? config.sheet?.price : config.price}`,
    onClick: () => open(extra === sheet ? "sheet" : "svg"), disabled,
  };
  const primary = config.pack ? { label: packLabel, price: `$${config.pack.price}`, onClick: () => open("pack") } : secondary;
  async function paid(orderId: string, choice: Product) {
    dialog.current?.close();
    try {
      if (choice === "pack") {
        grantPack(orderId);
        setReceipt("Preparing your Christmas Pack…");
        await downloadChristmasPackZip();
        setReceipt("Christmas Pack downloaded.");
      } else {
        const item = choice === "sheet" ? sheet : svg;
        if (!item) return;
        grantSingle(item.slug, orderId);
        window.dispatchEvent(new Event(PACK_EVENT));
        await item.download();
        setReceipt("Your file is unlocked and downloaded.");
      }
    } catch {
      setReceipt("Your purchase is unlocked. Use the download link or the unlocked file button to try again.");
    }
  }
  return <>
    {primary && !hasPack() && !receipt && <PostExportOffer showKey={offer.showKey} kicker="PDF DOWNLOADED"
      title={title} body={body} primary={primary} secondary={config.pack ? secondary : undefined}
      onDismiss={offer.dismiss} note="One-time payment · Instant download · 14-day refund guarantee" />}
    {receipt && <p role="status">{receipt} {hasPack() && <Link href="/free-stencils/christmas/#pack">Download every file as one zip</Link>}</p>}
    <PayDialog locale="en" product={product ?? "pack"} config={config} dialog={dialog} open={product !== null}
      title={product === "pack" ? packLabel : (product === "sheet" ? sheet?.label : svg?.label) ?? title}
      onPaid={paid} onClose={() => setProduct(null)}>
      {product === "pack" ? "Includes the stocking, gingerbread house and gingerbread man patterns plus 28 Christmas stencils." : "Download at the selected size."}
    </PayDialog>
  </>;
}
