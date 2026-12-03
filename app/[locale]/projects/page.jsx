import { getTranslations } from "next-intl/server";
import ProjectsTabs from "@/components/ProjectsTabs";
import { pageMetadata } from "@/app/lib/seo";

export async function generateMetadata({ params: { locale } }) {
  const t = await getTranslations({ locale, namespace: "Projects" });
  const tw = await getTranslations({ locale, namespace: "Works" });
  return pageMetadata({ locale, href: "/projects", title: t("title"), description: tw("last-projects-description") });
}

const ProjectPage = () => <ProjectsTabs />;

export default ProjectPage;
