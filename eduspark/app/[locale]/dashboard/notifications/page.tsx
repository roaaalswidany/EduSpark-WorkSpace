import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { getTranslations, getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Bell, LayoutDashboard } from "lucide-react"; 
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { db } from "@/lib/db";
import { NotificationsClient } from "./_components/notifications-client";

const PAGE_SIZE = 20;

interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "notifications.page" });
  return { title: `${t("title")} — EduSpark` };
}

export default async function NotificationsPage({ searchParams }: PageProps) {
  const session = await getServerSession(authOptions);
  const locale = await getLocale();

  if (!session?.user?.id) {
    redirect(`/${locale}/auth/login`);
  }

  const t = await getTranslations("notifications.page");
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const skip = (page - 1) * PAGE_SIZE;

  const [notifications, total, unreadCount] = await Promise.all([
    db.notification.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      skip,
      take: PAGE_SIZE,
      select: {
        id: true,
        title: true,
        body: true,
        link: true,
        isRead: true,
        createdAt: true,
      },
    }),
    db.notification.count({ where: { userId: session.user.id } }),
    db.notification.count({
      where: { userId: session.user.id, isRead: false },
    }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  function buildPageUrl(targetPage: number): string {
    return targetPage > 1
      ? `/dashboard/notifications?page=${targetPage}`
      : "/dashboard/notifications";
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="mb-6">
        <div className="flex items-center gap-2 text-xs font-bold text-primary mb-2">
          <Bell className="w-3.5 h-3.5" />
          <span className="uppercase tracking-widest">{t("inbox")}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
          {t("title")}
        </h1>
        {total > 0 && (
          <p className="text-sm text-muted-foreground mt-2">
            {t("count", { count: total })}
            {unreadCount > 0 && (
              <span className="ms-2 inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                {t("unread", { count: unreadCount })}
              </span>
            )}
            {totalPages > 1 && (
              <span className="inline-block text-xs text-muted-foreground ms-2">
                · {t("pageOf", { page, total: totalPages })}
              </span>
            )}
          </p>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-3xl bg-card border border-border p-10 sm:p-16 text-center shadow-sm">
          
          <div className="w-20 h-20 rounded-3xl bg-linear-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center mx-auto mb-6 shadow-sm">
            <Bell className="w-9 h-9 text-primary" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">
            {t("emptyTitle")}
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto mb-8 leading-relaxed">
            {t("emptyDesc")}
          </p>
          
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold transition-all active:scale-95 shadow-lg shadow-emerald-500/20"
          >
            <LayoutDashboard className="w-4 h-4" />
            {t("backToDashboard", { defaultValue: "Back to Dashboard" })}
          </Link>
        </div>
      ) : (
        <>
          <NotificationsClient
            notifications={notifications.map((n) => ({
              ...n,
              createdAt: n.createdAt.toISOString(),
            }))}
            unreadCount={unreadCount}
          />

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              {page > 1 && (
                <Link
                  href={buildPageUrl(page - 1)}
                  className="px-4 py-2 rounded-lg bg-card border border-border hover:border-primary/40 text-foreground text-xs font-semibold transition-colors"
                >
                  ← {t("previous")}
                </Link>
              )}

              {Array.from({ length: totalPages }).map((_, i) => {
                const p = i + 1;
                if (
                  p === 1 ||
                  p === totalPages ||
                  (p >= page - 1 && p <= page + 1)
                ) {
                  return (
                    <Link
                      key={p}
                      href={buildPageUrl(p)}
                      className={
                        p === page
                          ? "w-9 h-9 flex items-center justify-center rounded-lg bg-primary text-primary-foreground text-xs font-bold"
                          : "w-9 h-9 flex items-center justify-center rounded-lg bg-card border border-border hover:border-primary/40 text-muted-foreground hover:text-foreground text-xs font-semibold transition-colors"
                      }
                    >
                      {p}
                    </Link>
                  );
                }
                if (p === page - 2 || p === page + 2) {
                  return (
                    <span key={p} className="text-muted-foreground text-xs">
                      ...
                    </span>
                  );
                }
                return null;
              })}

              {page < totalPages && (
                <Link
                  href={buildPageUrl(page + 1)}
                  className="px-4 py-2 rounded-lg bg-card border border-border hover:border-primary/40 text-foreground text-xs font-semibold transition-colors"
                >
                  {t("next")} →
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}