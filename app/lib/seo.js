import { routing, getPathname } from "@/i18n/routing";

export const SITE_URL = "https://ajedev.com";

// URL absoluta de una ruta interna (p. ej. '/networks') en un idioma, usando el mapeo de i18n/routing.js
export function localeUrl(locale, href) {
  const path = getPathname({ locale, href }).replace(/\/+$/, "") || `/${locale}`;
  return `${SITE_URL}${path}`;
}

// Mapa idioma → URL de la traducción, más x-default (versión por defecto: inglés)
export function languageAlternates(href) {
  const languages = Object.fromEntries(routing.locales.map((l) => [l, localeUrl(l, href)]));
  languages["x-default"] = localeUrl(routing.defaultLocale, href);
  return languages;
}

// Metadata común de cada página: canonical propio, hreflang y Open Graph
export function pageMetadata({ locale, href, title, description }) {
  const url = localeUrl(locale, href);
  return {
    ...(title && { title }),
    ...(description && { description }),
    alternates: {
      canonical: url,
      languages: languageAlternates(href),
    },
    openGraph: {
      ...(title && { title }),
      ...(description && { description }),
      url,
      siteName: "ajedev",
      locale,
      type: "website",
      images: ["/hero/developer.png"],
    },
  };
}
