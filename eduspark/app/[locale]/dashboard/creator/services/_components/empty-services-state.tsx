import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Package, Plus } from "lucide-react";

export async function EmptyServicesState() {
  const t = await getTranslations("creatorServices.empty");

  return (
    <div className="rounded-3xl bg-card border border-border p-12 sm:p-20 text-center shadow-sm">
      
      <div className="w-20 h-20 rounded-3xl bg-linear-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center mx-auto mb-6 shadow-sm">
        <Package className="w-9 h-9 text-primary" />
      </div>
      <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2">
        {t("title")}
      </h2>
      <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto mb-8 leading-relaxed">
        {t("desc")}
      </p>
      <Link
        href="/dashboard/creator/services/new"
        className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
      >
        <Plus className="w-4 h-4" />
        {t("cta")}
      </Link>
    </div>
  );
}