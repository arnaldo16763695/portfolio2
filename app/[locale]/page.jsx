import About from "@/components/About";
import Cta from "@/components/Cta";
import Hero from "@/components/Hero";
import Services from "@/components/Services";
import Work from "@/components/Work";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/app/lib/seo";

export async function generateMetadata({ params: { locale } }) {
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return pageMetadata({ locale, href: "/", title: { absolute: t("title") }, description: t("description") });
}

export default function Home() {
  return (
    <main className='mx-2'>
      <Hero />
      <About />
      <Services />
      <Work />
      {/* Reviews oculto hasta tener testimonios reales */}
      <Cta />
    </main>
  );
}
