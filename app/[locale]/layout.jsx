import { Outfit } from "next/font/google";
import "../globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Analytics } from "@vercel/analytics/next"
import Script from "next/script";
//theme provider
import { ThemeProvider } from "@/components/ThemeProvider";

const outfit = Outfit({ subsets: ["latin"] });

import { SITE_URL } from "@/app/lib/seo";

export async function generateMetadata({ params: { locale } }) {
  const t = await getTranslations({ locale, namespace: 'Metadata' });
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t('title'),
      template: `%s | ajedev`,
    },
    description: t('description'),
    // canonical, hreflang y Open Graph los define cada página con pageMetadata (app/lib/seo.js),
    // para que ninguna herede el canonical de la home
  };
}

export default async function LocaleLayout({ children, params }) {

  // Ensure that the incoming `locale` is valid
  if (!routing.locales.includes(params.locale)) {
    notFound();
  }

  // Providing all messages to the client
  // side is the easiest way to get started
  const messages = await getMessages();
  return (
    <html lang={params.locale} suppressHydrationWarning>

      <body className={outfit.className}>
        <NextIntlClientProvider messages={messages}>
        <Analytics/>
          <ThemeProvider attribute='class' defaultTheme='light'>
            <Header />
            {children}
            <Footer />
          </ThemeProvider>
        </NextIntlClientProvider>
        {/* Chat de Atiende: se carga cuando la página ya terminó de cargar */}
        <Script src="https://atiende.ajedev.com/widget.js" data-widget-key="wk_nzV6uOi-ycNwUME3xpXJRXit" strategy="lazyOnload" />
      </body>

    </html>
  );
}
