import type { MetadataRoute } from "next";
import {
  absoluteLanguageAlternates,
  absoluteLocalizedPath,
  hasPage,
  type Locale,
  type SiteRoute,
} from "@/lib/locale";
import { designFiles, GALLERY_CATEGORIES } from "@/lib/gallery";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

const locales: Locale[] = ["zh-CN", "en", "pt-BR", "es"];

const routes: Array<{
  route: SiteRoute;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { route: "home", changeFrequency: "monthly", priority: 1 },
  { route: "privacy", changeFrequency: "yearly", priority: 0.4 },
  { route: "posterGuide", changeFrequency: "monthly", priority: 0.8 },
  { route: "stencilGuide", changeFrequency: "monthly", priority: 0.8 },
  { route: "patternGuide", changeFrequency: "monthly", priority: 0.8 },
  { route: "bannerGuide", changeFrequency: "monthly", priority: 0.8 },
  { route: "stainedGlassGuide", changeFrequency: "monthly", priority: 0.8 },
  { route: "scrollSawGuide", changeFrequency: "monthly", priority: 0.8 },
  { route: "rasterbatorAlternative", changeFrequency: "monthly", priority: 0.9 },
  { route: "acrobatAlternative", changeFrequency: "monthly", priority: 0.9 },
  { route: "blockpostersAlternative", changeFrequency: "monthly", priority: 0.9 },
  { route: "a0SewingGuide", changeFrequency: "monthly", priority: 0.9 },
  { route: "photoToStencil", changeFrequency: "monthly", priority: 0.9 },
  { route: "pumpkinStencil", changeFrequency: "monthly", priority: 0.9 },
  { route: "letterStencils", changeFrequency: "monthly", priority: 0.9 },
  { route: "tattooStencil", changeFrequency: "monthly", priority: 0.9 },
  { route: "cricutStencil", changeFrequency: "monthly", priority: 0.9 },
  { route: "sprayPaintStencil", changeFrequency: "monthly", priority: 0.9 },
  { route: "woodBurningStencil", changeFrequency: "monthly", priority: 0.9 },
  { route: "airbrushStencil", changeFrequency: "monthly", priority: 0.9 },
  { route: "gridDrawing", changeFrequency: "monthly", priority: 0.9 },
  { route: "stockingPattern", changeFrequency: "monthly", priority: 0.9 },
  { route: "gingerbreadHouse", changeFrequency: "monthly", priority: 0.9 },
  { route: "treeSkirt", changeFrequency: "monthly", priority: 0.9 },
  { route: "gingerbreadMan", changeFrequency: "monthly", priority: 0.9 },
  { route: "placeCards", changeFrequency: "monthly", priority: 0.9 },
  { route: "silentAuction", changeFrequency: "monthly", priority: 0.9 },
  { route: "addressLabels", changeFrequency: "monthly", priority: 0.9 },
  { route: "avery5395", changeFrequency: "monthly", priority: 0.9 },
  { route: "avery5366", changeFrequency: "monthly", priority: 0.9 },
  { route: "raffleTickets", changeFrequency: "monthly", priority: 0.9 },
  { route: "freeStencils", changeFrequency: "weekly", priority: 0.9 },
  { route: "halloweenStencils", changeFrequency: "weekly", priority: 0.9 },
  { route: "christmasStencils", changeFrequency: "weekly", priority: 0.9 },
  { route: "flowerStencils", changeFrequency: "weekly", priority: 0.9 },
  { route: "animalStencils", changeFrequency: "weekly", priority: 0.9 },
  { route: "shapeStencils", changeFrequency: "weekly", priority: 0.9 },
  { route: "pricing", changeFrequency: "monthly", priority: 0.5 },
  { route: "terms", changeFrequency: "yearly", priority: 0.3 },
  { route: "refundPolicy", changeFrequency: "yearly", priority: 0.3 },
];

// Gallery pages list their stencil images so they can be found in image search.
const galleryImages = new Map<SiteRoute, string[]>(
  GALLERY_CATEGORIES.map((category) => [category.route, category.designs.map((design) => SITE_URL + designFiles(design).png)]),
);

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return routes.flatMap(({ route, changeFrequency, priority }) =>
    locales.filter((locale) => hasPage(locale, route)).map((locale) => ({
      url: absoluteLocalizedPath(locale, route),
      lastModified,
      changeFrequency,
      priority,
      alternates: {
        languages: absoluteLanguageAlternates(route),
      },
      ...(galleryImages.has(route) ? { images: galleryImages.get(route) } : {}),
    })),
  );
}
