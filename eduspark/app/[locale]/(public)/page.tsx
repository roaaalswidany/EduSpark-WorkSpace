import Link from "next/link";
import Image from "next/image";
import { getServerSession } from "next-auth";
import { getTranslations } from "next-intl/server";
import { QUIZ_PASSING_SCORE } from "@/lib/lms/quiz-policy";
import {
  Sparkles, GraduationCap, Store, Target, Trophy, BookOpen, Award, Users,
  ArrowRight, CheckCircle2, ShieldCheck, Brain, MessageSquare, Star, Zap, Rocket,
} from "lucide-react";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { db } from "@/lib/db";
import { CourseStatus, ServiceStatus } from "@prisma/client";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "landing" });
  const session = await getServerSession(authOptions);
  const isLoggedIn = !!session?.user;

  const [coursesCount, usersCount, certificatesCount, servicesCount] = await Promise.all([
    db.course.count({ where: { status: CourseStatus.PUBLISHED } }),
    db.user.count({ where: { isActive: true } }),
    db.certificate.count(),
    db.service.count({ where: { status: ServiceStatus.ACTIVE } }),
  ]);

  const featuredCourses = await db.course.findMany({
    where: { status: CourseStatus.PUBLISHED },
    orderBy: [{ totalRating: "desc" }, { ratingCount: "desc" }],
    take: 3,
    select: {
      id: true, title: true, slug: true, thumbnail: true, price: true,
      level: true, language: true, totalRating: true, ratingCount: true,
      category: { select: { name: true } },
    },
  });

  const primaryCta = isLoggedIn
    ? { label: t("goToDashboard"), href: "/dashboard" }
    : { label: t("getStarted"), href: "/auth/register" };

  // ✅ Clean array mapping instead of repetitive hardcoded divs
  const trustIndicators = [
    { key: "freeToStart", icon: CheckCircle2 },
    { key: "noCreditCard", icon: CheckCircle2 },
    { key: "lifetimeAccess", icon: CheckCircle2 },
  ] as const;

  return (
    <div className="overflow-hidden">
      <section className="relative">
        <div className="absolute inset-0 bg-linear-to-b from-emerald-100/60 via-background to-background dark:from-emerald-950/40 dark:via-zinc-950 dark:to-zinc-950" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-200 h-100 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 lg:pt-28 lg:pb-32">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t("badge")}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-6xl font-black text-foreground tracking-tight leading-[1.05] mb-6">
              {t("titleLine1")}
              <br />
              <span className="bg-linear-to-r from-emerald-400 via-emerald-400 to-emerald-400 bg-clip-text text-transparent">
                {t("titleLine2")}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed mb-10">
              {t("subtitle")}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              {/* ✅ Fixed: hover:bg-primary -> hover:bg-primary/90 */}
              <Link href={primaryCta.href} className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/30">
                {primaryCta.label}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
              <Link href="/courses" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-card hover:bg-accent text-foreground text-sm font-bold border border-border transition-all active:scale-[0.98]">
                <GraduationCap className="w-4 h-4" />
                {t("browseCourses")}
              </Link>
            </div>

            {/* ✅ Beautiful Glass Pills + Clean Code */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3 mt-12">
              {trustIndicators.map((item) => (
                <div
                  key={item.key}
                  className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/60 px-4 py-2 text-xs sm:text-sm text-muted-foreground backdrop-blur-sm transition-colors hover:bg-card"
                >
                  <item.icon className="w-4 h-4 text-emerald-600 dark:text-emerald-500 shrink-0" />
                  <span className="font-medium text-foreground">{t(item.key)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="relative border-y border-border/60 bg-background/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <StatCard icon={BookOpen} value={coursesCount} label={t("stats.courses")} color="text-primary" />
            <StatCard icon={Users} value={usersCount} label={t("stats.learners")} color="text-emerald-400" />
            <StatCard icon={Award} value={certificatesCount} label={t("stats.certificates")} color="text-amber-700 dark:text-amber-400" />
            <StatCard icon={Store} value={servicesCount} label={t("stats.services")} color="text-info" />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">{t("features.topRated")}</p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground tracking-tight">{t("features.title")}</h2>
          <p className="text-muted-foreground mt-4 leading-relaxed">{t("features.subtitle")}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FeatureCard icon={GraduationCap} title={t("features.learnTitle")} description={t("features.learnDesc")} gradient="from-emerald-500 to-blue-600" href="/courses" ctaLabel={t("browseCourses")} />
          <FeatureCard icon={Award} title={t("features.certTitle")} description={t("features.certDesc", { score: QUIZ_PASSING_SCORE })} gradient="from-amber-500 to-orange-600" ctaLabel={t("features.howItWorks")} href="/courses" />
          <FeatureCard icon={Store} title={t("features.sellTitle")} description={t("features.sellDesc")} gradient="from-emerald-500 to-teal-600" href="/marketplace" ctaLabel={t("features.exploreMarketplace")} />
          <FeatureCard icon={Brain} title={t("features.aiTitle")} description={t("features.aiDesc")} gradient="from-emerald-500 to-fuchsia-600" ctaLabel={t("features.tryAi")} href={isLoggedIn ? "/dashboard" : "/auth/register"} />
        </div>
      </section>

      {featuredCourses.length > 0 && (
        <section className="bg-card/30 border-y border-border/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">{t("features.topRated")}</p>
                <h2 className="text-3xl sm:text-4xl font-black text-foreground tracking-tight">{t("features.featuredCourses")}</h2>
              </div>
              <Link href="/courses" className="inline-flex items-center gap-1.5 text-sm text-primary hover:text-primary font-semibold transition-colors">
                {t("features.viewAll")} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredCourses.map((course) => (
                <Link key={course.id} href={`/courses/${course.slug}`} className="group rounded-2xl bg-card border border-border overflow-hidden hover:border-primary/40 transition-all hover:-translate-y-1">
                  <div className="relative aspect-video bg-accent">
                    {course.thumbnail ? (
                      <Image src={course.thumbnail} alt={course.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-emerald-600/30 to-emerald-600/30"><GraduationCap className="w-12 h-12 text-foreground/30" /></div>
                    )}
                    <div className="absolute top-3 left-3 rtl:left-auto rtl:right-3 px-2.5 py-1 rounded-full bg-background/80 backdrop-blur-sm text-[10px] font-bold uppercase tracking-wider text-primary border border-primary/30">{course.level.toLowerCase()}</div>
                  </div>
                  <div className="p-5">
                    {course.category && <p className="text-[10px] font-bold uppercase tracking-widest text-primary mb-2">{course.category.name}</p>}
                    <h3 className="text-sm font-bold text-foreground line-clamp-2 leading-snug mb-3 group-hover:text-primary transition-colors">{course.title}</h3>
                    <div className="flex items-center justify-between pt-3 border-t border-border">
                      <div className="flex items-center gap-1 text-xs">
                        <Star className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 fill-amber-400" />
                        <span className="font-bold text-foreground">{course.totalRating.toFixed(1)}</span>
                        <span className="text-muted-foreground">({course.ratingCount})</span>
                      </div>
                      <span className="text-sm font-black text-foreground tabular-nums">${Number(course.price).toFixed(0)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">{t("features.journeyTitle")}</p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground tracking-tight">{t("features.journeySubtitle")}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          <Step number={1} icon={BookOpen} title={t("features.step1Title")} description={t("features.step1Desc")} color="text-primary" bg="bg-primary/10" border="border-primary/20" />
          <Step number={2} icon={Award} title={t("features.step2Title")} description={t("features.step2Desc", { score: QUIZ_PASSING_SCORE })} color="text-amber-700 dark:text-amber-400" bg="bg-amber-600 dark:bg-amber-500/10" border="border-amber-600 dark:border-amber-500/20" />
          <Step number={3} icon={Store} title={t("features.step3Title")} description={t("features.step3Desc")} color="text-emerald-400" bg="bg-emerald-500/10" border="border-emerald-500/20" />
        </div>
      </section>

      <section className="relative border-y border-border/60 bg-background/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-10 lg:gap-8">
            <SmallFeature icon={Target} title={t("features.smallFeatures.careerTitle")} description={t("features.smallFeatures.careerDesc")} />
            <SmallFeature icon={Trophy} title={t("features.smallFeatures.gamificationTitle")} description={t("features.smallFeatures.gamificationDesc")} />
            <SmallFeature icon={MessageSquare} title={t("features.smallFeatures.chatTitle")} description={t("features.smallFeatures.chatDesc")} />
            <SmallFeature icon={ShieldCheck} title={t("features.smallFeatures.verifiedTitle")} description={t("features.smallFeatures.verifiedDesc")} />
            <SmallFeature icon={Zap} title={t("features.smallFeatures.fastTitle")} description={t("features.smallFeatures.fastDesc")} />
            <SmallFeature icon={Rocket} title={t("features.smallFeatures.milestoneTitle")} description={t("features.smallFeatures.milestoneDesc")} />
          </div>
        </div>
      </section>

      <section className="relative">
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-emerald-100/30 to-background dark:via-emerald-950/20 dark:to-zinc-950" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="rounded-3xl bg-linear-to-br from-emerald-600/20 via-emerald-600/10 to-transparent border border-primary/20 p-10 sm:p-14 text-center">
            <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-emerald-500 to-emerald-600 flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-emerald-500/30"><Sparkles className="w-8 h-8 text-foreground" /></div>
            <h2 className="text-3xl sm:text-4xl font-black text-foreground tracking-tight mb-4">{t("features.readyTitle")}</h2>
            <p className="text-muted-foreground max-w-xl mx-auto mb-8 leading-relaxed">{t("features.readySubtitle", { count: usersCount })}</p>
            <Link href={primaryCta.href} className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-base font-bold transition-all active:scale-[0.98] shadow-2xl shadow-emerald-500/30">
              {primaryCta.label} <ArrowRight className="w-5 h-5 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

// Sub-components remain unchanged...
function StatCard({ icon: Icon, value, label, color }: { icon: React.ComponentType<{ className?: string }>; value: number; label: string; color: string; }) {
  return (<div className="text-center px-2"><Icon className={`w-5 h-5 mx-auto mb-3 ${color}`} /><p className="text-3xl sm:text-4xl font-black text-foreground tabular-nums leading-none">{value.toLocaleString("en-US")}</p><p className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-muted-foreground mt-3 leading-tight">{label}</p></div>);
}
function FeatureCard({ icon: Icon, title, description, gradient, href, ctaLabel }: { icon: React.ComponentType<{ className?: string }>; title: string; description: string; gradient: string; href?: string; ctaLabel?: string; }) {
  const content = (<div className="group rounded-3xl bg-card border border-border p-7 sm:p-8 h-full transition-all hover:border-border hover:-translate-y-0.5"><div className={`w-12 h-12 rounded-2xl bg-linear-to-br ${gradient} flex items-center justify-center mb-5 shadow-lg`}><Icon className="w-6 h-6 text-foreground" /></div><h3 className="text-xl font-bold text-foreground mb-3">{title}</h3><p className="text-sm text-muted-foreground leading-relaxed mb-5">{description}</p>{ctaLabel && (<div className="flex items-center gap-1.5 text-xs font-bold text-primary group-hover:text-primary transition-colors"><span>{ctaLabel}</span><ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 group-hover:translate-x-0.5 transition-transform" /></div>)}</div>);
  if (href) return <Link href={href}>{content}</Link>;
  return content;
}
function Step({ number, icon: Icon, title, description, color, bg, border }: { number: number; icon: React.ComponentType<{ className?: string }>; title: string; description: string; color: string; bg: string; border: string; }) {
  return (<div className="relative"><div className="hidden md:block absolute top-8 left-[calc(50%+60px)] right-[calc(-50%+60px)] h-px bg-linear-to-r from-border to-transparent dark:from-zinc-800" /><div className={`relative rounded-3xl ${bg} ${border} border p-7`}><div className="flex items-center gap-4 mb-5"><div className={`w-12 h-12 rounded-2xl ${bg} ${border} border flex items-center justify-center shrink-0`}><Icon className={`w-5 h-5 ${color}`} /></div><span aria-hidden="true" className={`text-5xl font-black ${color} opacity-60 leading-none`}>{number.toString().padStart(2, "0")}</span></div><h3 className="text-lg font-bold text-foreground mb-2">{title}</h3><p className="text-sm text-muted-foreground leading-relaxed">{description}</p></div></div>);
}
function SmallFeature({ icon: Icon, title, description }: { icon: React.ComponentType<{ className?: string }>; title: string; description: string; }) {
  return (<div className="flex items-start gap-4 rounded-2xl bg-card border border-border p-5 hover:border-border transition-colors"><div className="w-10 h-10 rounded-xl bg-accent border border-border flex items-center justify-center shrink-0"><Icon className="w-4 h-4 text-primary" /></div><div className="min-w-0"><h4 className="text-sm font-bold text-foreground mb-1">{title}</h4><p className="text-xs text-muted-foreground leading-relaxed">{description}</p></div></div>);
}