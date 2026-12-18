import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { db } from "@/lib/db";
import { QuizGenerator } from "./_components/quiz-generator";
import { QuizLockBanner } from "./_components/quiz-lock-banner";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function QuizPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/auth/login");

  const { courseId } = await params;

  const course = await db.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      title: true,
      status: true,
      creatorId: true,
      quiz: {
        select: {
          id: true,
          questions: {
            select: { id: true, text: true, status: true },
            orderBy: { order: "asc" },
          },
        },
      },
    },
  });

  if (!course) redirect("/dashboard");
  if (course.creatorId !== session.user.id && session.user.role !== "ADMIN") {
    redirect("/unauthorized");
  }

  const isOwner = course.creatorId === session.user.id;
  // Policy: admin is a reviewer, not an editor. Only the owner can edit, and only while DRAFT.
  const canEdit = isOwner && course.status === "DRAFT";
  const isLocked = !canEdit;

  return (
    <div className="container mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
      <div>
        <Link
          href="/dashboard/creator/courses"
          className="inline-flex items-center gap-1 text-sm text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Courses
        </Link>
        <h1 className="text-2xl font-bold text-foreground">Quiz Management</h1>
        <p className="text-sm text-muted-foreground mt-1">Course: {course.title}</p>
      </div>

      {isLocked && (
        <QuizLockBanner
          courseId={course.id}
          courseStatus={course.status as "DRAFT" | "PENDING_REVIEW" | "PUBLISHED" | "ARCHIVED"}
        />
      )}

      {canEdit && <QuizGenerator courseId={course.id} />}

      <div className="mt-8">
        <h2 className="text-lg font-bold text-foreground mb-4">
          Current Questions ({course.quiz?.questions.length ?? 0})
        </h2>

        {!course.quiz || course.quiz.questions.length === 0 ? (
          <div className="text-center p-8 bg-card border border-border rounded-xl text-muted-foreground text-sm">
            {canEdit
              ? "No questions yet. Use the tools above to add questions."
              : "No questions yet. Unpublish the course to add questions."}
          </div>
        ) : (
          <div className="space-y-3">
            {course.quiz.questions.map((q, i) => (
              <div key={q.id} className="p-4 rounded-xl bg-card border border-border">
                <div className="flex items-start gap-3">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-accent text-xs font-bold text-muted-foreground shrink-0">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground leading-relaxed">{q.text}</p>
                    <span
                      className={`inline-block mt-2 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        q.status === "PUBLISHED"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {q.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}