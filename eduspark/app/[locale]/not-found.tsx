import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Home, Search, ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Page Not Found — EduSpark",
};

export default async function NotFound() {
  const t = await getTranslations("notFound");

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full text-center">
        {/* Big 404 */}
        <div className="relative mb-8 flex items-center justify-center">
          <h1 className="text-[120px] sm:text-[150px] font-black text-muted-foreground/10 leading-none select-none tracking-tighter">
            404
          </h1>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-24 h-24 rounded-3xl bg-card border border-border flex items-center justify-center shadow-xl">
              <Search className="w-10 h-10 text-primary" />
            </div>
          </div>
        </div>

        <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
          {t("title")}
        </h2>
        <p className="text-muted-foreground mb-8 text-sm sm:text-base leading-relaxed max-w-sm mx-auto">
          {t("desc")}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold transition-all active:scale-95 shadow-lg shadow-emerald-500/20 w-full sm:w-auto justify-center"
          >
            <Home className="w-4 h-4" />
            {t("goHome")}
          </Link>
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-card border border-border hover:bg-accent hover:border-muted-foreground/40 text-foreground text-sm font-bold transition-all active:scale-95 w-full sm:w-auto justify-center"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            {t("browse")}
          </Link>
        </div>
      </div>
    </div>
  );
}