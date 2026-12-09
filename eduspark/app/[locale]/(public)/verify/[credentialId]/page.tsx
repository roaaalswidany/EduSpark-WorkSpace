import { headers } from "next/headers";
import type { Metadata } from "next";
import { BadgeCheck, CalendarDays, GraduationCap, Trophy } from "lucide-react";
import { getPublicCertificate } from "@/lib/certificates/public";
import { qrSvg } from "@/lib/certificates/qr";
import { publicBaseUrl } from "@/lib/http/public-base-url";
import { checkRateLimit, getClientIdentifier, RateLimits } from "@/lib/security/rate-limit";
import { CertificateNotFound } from "@/components/certificates/certificate-not-found";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verify certificate · EduSpark",
  // A credential link is shared deliberately by its holder — keep it out of search engines.
  robots: { index: false, follow: false },
};

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ credentialId: string }>;
}) {
  const { credentialId } = await params;
  const h = await headers();

  const limit = await checkRateLimit(RateLimits.PUBLIC_VERIFY, getClientIdentifier(h));
  if (!limit.allowed) {
    return (
      <div className="min-h-[60vh] bg-background flex items-center justify-center px-4 text-center text-muted-foreground">
        Too many verification requests. Please try again in a minute.
      </div>
    );
  }

  const cert = await getPublicCertificate(credentialId);
  // Rendered inline (not notFound()) so the message is present in the server HTML,
  // consistent with the app's other lookup pages. The JSON API returns a real 404.
  if (!cert) return <CertificateNotFound />;

  const verifyUrl = `${publicBaseUrl(h)}/verify/${cert.credentialId}`;
  const qr = await qrSvg(verifyUrl);
  const issued = cert.issuedAt.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <div className="min-h-screen bg-background px-4 py-10 text-foreground">
      {/* Print only the certificate card */}
      <style>{`@media print {
        body * { visibility: hidden !important; }
        .print-area, .print-area * { visibility: visible !important; }
        .print-area { position: absolute; left: 0; top: 0; width: 100%; background: #fff !important; color: #18181B !important; border: 2px solid #18181B !important; }
        .print-area .muted { color: #52525B !important; }
      }`}</style>

      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-emerald-700 dark:text-emerald-400 print:hidden">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20">
            <BadgeCheck className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold">
            Verified — this certificate was issued by EduSpark · A notarized certificate issued by EduSpark
          </span>
        </div>

        <article className="print-area relative overflow-hidden rounded-2xl border border-border bg-card p-8 sm:p-12">
          <div
            className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-emerald-600 via-emerald-500 to-teal-500 print:hidden"
            aria-hidden
          />

          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <GraduationCap className="h-6 w-6" />
            <span className="text-lg font-bold tracking-wide">EduSpark</span>
          </div>

          <p className="muted mt-8 text-xs uppercase tracking-[0.25em] text-muted-foreground">Certificate of Competency</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-foreground">{cert.holderName}</h1>
          <p className="muted mt-4 text-muted-foreground">has demonstrated competency in</p>
          <h2 className="mt-1 text-xl sm:text-2xl font-semibold text-foreground">{cert.courseTitle}</h2>
          {cert.categoryName && <p className="muted mt-1 text-sm text-muted-foreground">{cert.categoryName}</p>}

          <dl className="mt-8 grid grid-cols-2 gap-6 text-sm">
            <div>
              <dt className="muted flex items-center gap-1.5 text-muted-foreground"><Trophy className="h-4 w-4" /> Score</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums">{cert.score}%</dd>
            </div>
            <div>
              <dt className="muted flex items-center gap-1.5 text-muted-foreground"><CalendarDays className="h-4 w-4" /> Issued</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums">{issued}</dd>
            </div>
          </dl>

          <div className="mt-10 flex items-end justify-between gap-6 border-t border-border pt-6">
            <div className="min-w-0">
              <p className="muted text-xs text-muted-foreground">Credential ID</p>
              <p className="mt-1 break-all font-mono text-sm">{cert.credentialId}</p>
              <p className="muted mt-3 break-all text-xs text-muted-foreground">{verifyUrl}</p>
            </div>
            <div
              className="shrink-0 rounded-lg bg-white p-1.5"
              aria-label="QR code linking to this verification page"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
          </div>
        </article>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <p className="text-xs text-muted-foreground">
            Verification is live: this page reads EduSpark&apos;s records, so a forged document cannot
            produce it.
          </p>
          <PrintButton />
        </div>
      </div>
    </div>
  );
}