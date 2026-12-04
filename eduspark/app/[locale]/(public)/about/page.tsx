import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Sparkles, GraduationCap, Store, ShieldCheck, ArrowRight } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal.about" });
  return { title: `${t("title")} — EduSpark` };
}

export default async function AboutPage() {
  const t = await getTranslations("legal.about");

  const pillars = [
    { icon: GraduationCap, key: "learn" },
    { icon: ShieldCheck, key: "certify" },
    { icon: Store, key: "sell" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-linear-to-b from-emerald-100/40 via-background to-background dark:from-emerald-950/30 dark:via-zinc-950 dark:to-zinc-950" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t("badge")}</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-foreground tracking-tight leading-tight mb-6">
            {t("title")}
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {t("intro")}
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-2xl sm:text-3xl font-black text-foreground mb-4">{t("mission.title")}</h2>
        <p className="text-muted-foreground leading-relaxed text-lg">{t("mission.body")}</p>
      </section>

      <section className="bg-card/30 border-y border-border/60">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <h2 className="text-2xl sm:text-3xl font-black text-foreground text-center mb-12">{t("pillars.title")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pillars.map(({ icon: Icon, key }) => (
              <div key={key} className="rounded-2xl bg-card border border-border p-6 text-center">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">{t(`pillars.${key}.title`)}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{t(`pillars.${key}.body`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h2 className="text-2xl sm:text-3xl font-black text-foreground mb-4">{t("cta.title")}</h2>
        <p className="text-muted-foreground mb-8">{t("cta.body")}</p>
        <Link
          href="/auth/register"
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/30"
        >
          {t("cta.button")}
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </Link>
      </section>
    </div>
  );
}
