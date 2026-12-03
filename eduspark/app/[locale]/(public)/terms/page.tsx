import { getTranslations } from "next-intl/server";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal.terms" });
  return { title: `${t("title")} — EduSpark` };
}

export default async function TermsPage() {
  const t = await getTranslations("legal.terms");
  const sections = ["acceptance", "account", "content", "payments", "prohibited", "termination", "liability", "changes"];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-10">
          <h1 className="text-3xl sm:text-4xl font-black text-foreground mb-3">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("lastUpdated", { date: "December 2026" })}</p>
        </div>
        <div className="prose prose-zinc dark:prose-invert max-w-none space-y-8">
          <p className="text-muted-foreground leading-relaxed">{t("intro")}</p>
          {sections.map((key) => (
            <section key={key}>
              <h2 className="text-xl font-bold text-foreground mb-3">{t(`sections.${key}.title`)}</h2>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{t(`sections.${key}.body`)}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
