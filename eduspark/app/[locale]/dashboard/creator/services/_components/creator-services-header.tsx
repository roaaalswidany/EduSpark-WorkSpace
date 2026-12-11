import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Briefcase, Package, TrendingUp, Layers, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface CreatorServicesHeaderProps {
  stats: {
    total: number;
    active: number;
    totalOrders: number;
    totalProjects: number;
  };
}

export async function CreatorServicesHeader({ stats }: CreatorServicesHeaderProps) {
  const t = await getTranslations("creatorServices");

  const cards = [
    {
      label: t("stats.total"),
      value: stats.total,
      icon: Package,
      color: "text-primary",
      bg: "bg-primary/10 border-primary/20",
    },
    {
      label: t("stats.active"),
      value: stats.active,
      icon: Layers,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: t("stats.orders"),
      value: stats.totalOrders,
      icon: TrendingUp,
      color: "text-amber-700 dark:text-amber-400",
      bg: "bg-amber-500/10 border-amber-500/20",
    },
    {
      label: t("stats.projects"),
      value: stats.totalProjects,
      icon: Briefcase,
      color: "text-info",
      bg: "bg-info/10 border-info/20",
    },
  ];

  return (
    <div className="mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-primary mb-2">
            <Package className="w-3.5 h-3.5" />
            <span className="uppercase tracking-widest">
              {t("page.eyebrow")}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-foreground tracking-tight">
            {t("page.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            {t("page.subtitle")}
          </p>
        </div>

        <Link
          href="/dashboard/creator/services/new"
          className={cn(
            "inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl shrink-0 self-start sm:self-auto",
            "bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold",
            "transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
          )}
        >
          <Plus className="w-4 h-4" />
          {t("card.newService")}
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-2xl bg-card border border-border p-4 sm:p-5 hover:shadow-md hover:border-primary/20 transition-all duration-200"
            >
              <div
                className={cn(
                  "w-9 h-9 rounded-xl border flex items-center justify-center mb-3",
                  c.bg
                )}
              >
                <Icon className={cn("w-4 h-4", c.color)} />
              </div>
              <p className="text-2xl font-black text-foreground tabular-nums leading-none">
                {c.value}
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mt-2">
                {c.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}