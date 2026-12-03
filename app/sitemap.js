import { routing } from "@/i18n/routing";
import { localeUrl, languageAlternates } from "@/app/lib/seo";

// Una entrada por página e idioma, con sus traducciones (hreflang) como alternates
export default function sitemap() {
  const lastModified = new Date();
  return Object.keys(routing.pathnames).flatMap((href) =>
    routing.locales.map((locale) => ({
      url: localeUrl(locale, href),
      lastModified,
      changeFrequency: "monthly",
      priority: href === "/" ? 1 : 0.8,
      alternates: { languages: languageAlternates(href) },
    }))
  );
}
