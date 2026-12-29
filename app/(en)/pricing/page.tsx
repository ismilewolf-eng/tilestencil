import type { Metadata } from "next";
import { PricingPage } from "@/components/PolicyPages";
import { languageAlternates } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Pricing – Free Tiled PDFs & One-Time Passes ($1.99–$4.99)",
  description:
    "Tiled PDF printing and first-sheet office templates are free with no sign-up. Optional one-time passes ($1.99–$4.99, no subscription) unlock cut-ready SVGs and full bulk lists.",
  alternates: {
    canonical: "/pricing",
    languages: languageAlternates("pricing"),
  },
};

export default function Page() {
  return <PricingPage locale="en" />;
}
