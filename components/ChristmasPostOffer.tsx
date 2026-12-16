"use client";

import Link from "next/link";
import { usePurchased } from "@/lib/waffo-recovery";
import { useEffect, useRef, useState } from "react";
import { PayDialog, downloadChristmasPackZip, paymentConfigOnce } from "@/components/ChristmasPack";
import { PostExportOffer } from "@/components/PostExportOffer";
import type { SvgPaymentConfig } from "@/components/SvgPaywall";
import { grantPack, grantSingle, hasPack, hasSingle, PACK_EVENT } from "@/lib/unlock";
import { pickChristmasOffer } from "@/lib/christmas-offer";
import type { Product } from "@/lib/waffo";

type Extra = { slug: string; label: string; download: () => void | Promise<unknown> };
interface Props {
  offer: { showKey: number; dismiss: () => void };
  title: string;
  body: string;
  packLabel: string;
  packUpgradeLabel?: string;
  sheet?: Extra;
  svg?: Extra;
  disabled?: boolean;
}

export function ChristmasPostOffer({ offer, title, body, packLabel, packUpgradeLabel, sheet, svg, disabled }: Props) {
  const [config, setConfig] = useState<SvgPaymentConfig | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [receipt, setReceipt] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { void paymentConfigOnce().then(setConfig); }, []);
  const sheetPaid = usePurchased("sheet", sheet?.slug ?? "");
  const svgPaid = usePurchased("svg", svg?.slug ?? "");
  const packPaid = usePurchased("pack", "christmas");
  if (config?.paid !== true) return null;
  const open = (choice: Product) => { setProduct(choice); dialog.current?.showModal(); };
  const choice = pickChristmasOffer({
    hasSheetItem: Boolean(sheet), sheetOffered: Boolean(config.sheet), sheetOwned: sheetPaid || (sheet ? hasSingle(sheet.slug) : false),
    hasSvgItem: Boolean(svg), svgOwned: svgPaid || (svg ? hasSingle(svg.slug) : false), packOffered: Boolean(config.pack),
  });
  const single = choice.primary === "sheet" ? sheet : choice.primary === "svg" ? svg : undefined;
  const singleAction = single && {
    label: single.label, price: `$${choice.primary === "sheet" ? config.sheet?.price : config.price}`,
    onClick: () => open(choice.primary as Product), disabled,
  };
  const packAction = config.pack ? {
    label: singleAction ? (packUpgradeLabel ?? packLabel) : packLabel,
    price: `$${config.pack.price}`, onClick: () => open("pack"),
  } : undefined;
  const primary = singleAction ?? packAction;
  const secondary = singleAction ? packAction : undefined;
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
    {primary && !packPaid && !hasPack() && !receipt && <PostExportOffer showKey={offer.showKey} kicker="PDF DOWNLOADED"
      title={title} body={body} primary={primary} secondary={secondary} product={choice.primary ?? undefined}
      onDismiss={offer.dismiss} note="One-time payment · Instant download · 14-day refund guarantee" />}
    {receipt && <p role="status">{receipt} {hasPack() && <Link href="/free-stencils/christmas/#pack">Download every file as one zip</Link>}</p>}
    <PayDialog work={(product === "sheet" ? sheet : svg)?.slug ?? ""} locale="en" product={product ?? "pack"} config={config} dialog={dialog} open={product !== null}
      title={product === "pack" ? packLabel : (product === "sheet" ? sheet?.label : svg?.label) ?? title}
      onPaid={paid} onClose={() => setProduct(null)}>
      {product === "pack" ? "Includes the stocking, gingerbread house and gingerbread man patterns plus 28 Christmas stencils." : "Download at the selected size."}
    </PayDialog>
  </>;
}
