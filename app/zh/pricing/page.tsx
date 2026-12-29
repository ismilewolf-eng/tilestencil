import type { Metadata } from "next";
import { PricingPage } from "@/components/PolicyPages";
import { languageAlternates } from "@/lib/locale";

export const metadata: Metadata = {
  title: "价格说明 – 免费分页 PDF 与一次性解锁（$1.99–$4.99）",
  description:
    "分页 PDF 打印与首张办公模板免费免注册；可选一次性付费（$1.99–$4.99，无订阅）解锁可切割 SVG、大名单标签/胸牌/抽奖券与席位卡完整导出。",
  alternates: {
    canonical: "/zh/pricing",
    languages: languageAlternates("pricing"),
  },
};

export default function Page() {
  return <PricingPage locale="zh-CN" />;
}
