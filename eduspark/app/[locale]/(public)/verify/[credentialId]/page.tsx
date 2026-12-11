import { headers } from "next/headers";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { BadgeCheck, CalendarDays, GraduationCap, Trophy } from "lucide-react";
import { getPublicCertificate } from "@/lib/certificates/public";
import { qrSvg } from "@/lib/certificates/qr";
import { publicBaseUrl } from "@/lib/http/public-base-url";
import { checkRateLimit, getClientIdentifier, RateLimits } from "@/lib/security/rate-limit";
import { CertificateNotFound } from "@/components/certificates/certificate-not-found";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string; credentialId: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "verifyCertificate" });
  return {
    title: `${t("title")} · EduSpark`,
    robots: { index: false, follow: false },
  };
}

export default async function VerifyCertificatePage({ params }: PageProps) {
  const { locale, credentialId } = await params;
  const t = await getTranslations({ locale, namespace: "verifyCertificate" });
  const h = await headers();

  const limit = await checkRateLimit(RateLimits.PUBLIC_VERIFY, getClientIdentifier(h));
  if (!limit.allowed) {
    return (
      <div className="min-h-[60vh] bg-background flex items-center justify-center px-4 text-center text-muted-foreground">
        {t("rateLimited")}
      </div>
    );
  }

  const cert = await getPublicCertificate(credentialId);
  if (!cert) return <CertificateNotFound />;

  const verifyUrl = `${publicBaseUrl(h)}/verify/${cert.credentialId}`;
  const qr = await qrSvg(verifyUrl);
  const issued = cert.issuedAt.toLocaleDateString(
    locale === "ar" ? "ar-EG" : "en-GB",
    { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }
  );

  return (
    <div className="min-h-screen bg-background px-4 py-10 text-foreground">
      <style>{`@media print {
        body * { visibility: hidden !important; }
        .print-area, .print-area * { visibility: visible !important; }
        .print-area { position: absolute; left: 0; top: 0; width: 100%; background: #fff !important; color: #18181B !important; border: 2px solid #18181B !important; }
        .print-area .muted { color: #52525B !important; }
      }`}</style>

      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex flex-col sm:flex-row items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-emerald-700 dark:text-emerald-400 print:hidden text-center">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20">
            <BadgeCheck className="h-4 w-4" />
          </span>
          <span className="text-xs sm:text-sm font-semibold leading-tight">
            {t("verifiedBadge")}
          </span>
        </div>

        <article className="print-area relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-12">
          <div
            className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-emerald-600 via-emerald-500 to-teal-500 print:hidden"
            aria-hidden
          />

          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <GraduationCap className="h-5 w-5 sm:h-6 sm:w-6" />
            <span className="text-base sm:text-lg font-bold tracking-wide">EduSpark</span>
          </div>

          <p className="muted mt-6 sm:mt-8 text-[10px] sm:text-xs uppercase tracking-[0.2em] sm:tracking-[0.25em] text-muted-foreground">
            {t("certTitle")}
          </p>
          <h1 className="mt-2 text-2xl sm:text-4xl font-bold text-foreground">{cert.holderName}</h1>
          <p className="muted mt-3 sm:mt-4 text-sm sm:text-base text-muted-foreground">
            {t("hasDemonstrated")}
          </p>
          <h2 className="mt-1 text-lg sm:text-2xl font-semibold text-foreground">{cert.courseTitle}</h2>
          {cert.categoryName && (
            <p className="muted mt-1 text-xs sm:text-sm text-muted-foreground">{cert.categoryName}</p>
          )}

          <dl className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 text-sm">
            <div>
              <dt className="muted flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
                <Trophy className="h-4 w-4" /> {t("score")}
              </dt>
              <dd className="mt-1 text-lg sm:text-xl font-bold tabular-nums">{cert.score}%</dd>
            </div>
            <div>
              <dt className="muted flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground">
                <CalendarDays className="h-4 w-4" /> {t("issued")}
              </dt>
              <dd className="mt-1 text-lg sm:text-xl font-bold tabular-nums">{issued}</dd>
            </div>
          </dl>

          <div className="mt-8 sm:mt-10 flex flex-col-reverse sm:flex-row items-start sm:items-end justify-between gap-6 border-t border-border pt-6">
            <div className="w-full min-w-0 text-center sm:text-start">
              <p className="muted text-[10px] sm:text-xs text-muted-foreground">{t("credentialId")}</p>
              <p className="mt-1 break-all font-mono text-xs sm:text-sm">{cert.credentialId}</p>
              <p className="muted mt-2 sm:mt-3 break-all text-[10px] sm:text-xs text-muted-foreground">
                {verifyUrl}
              </p>
            </div>
            <div
              className="shrink-0 rounded-lg bg-white p-1.5 mx-auto sm:mx-0"
              aria-label={t("qrAlt")}
              dangerouslySetInnerHTML={{ __html: qr }}
            />
          </div>
        </article>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden text-center sm:text-start">
          <p className="text-[10px] sm:text-xs text-muted-foreground max-w-xs sm:max-w-none mx-auto sm:mx-0">
            {t("liveNote")}
          </p>
          <PrintButton />
        </div>
      </div>
    </div>
  );
}