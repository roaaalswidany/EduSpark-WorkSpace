/* eslint-disable react/no-unescaped-entities */
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { db } from "@/lib/db";
import Link from "next/link";
import {
  BookOpen,
  Settings,
  HelpCircle,
  GraduationCap,
  Pencil,
  Users,
} from "lucide-react";
import { CreateCourseForm } from "./_components/create-course-form";

export default async function CreatorCoursesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/auth/login");

  const courses = await db.course.findMany({
    where: { creatorId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      status: true,
      _count: {
        select: { enrollments: true, sections: true },
      },
      quiz: { select: { _count: { select: { questions: true } } } },
    },
  });

  return (
    <div className="container mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
      {/* Header - Stacked on mobile, side-by-side on desktop */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
            <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6 text-primary shrink-0" />
            My Courses
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-md">
            Manage your courses, curriculum, and certification quizzes.
          </p>
        </div>
        
        {/* The button wrapper - will stay compact */}
        <div className="shrink-0 self-start sm:self-auto pt-1 sm:pt-0">
          <CreateCourseForm />
        </div>
      </div>

      {courses.length === 0 ? (
        <div className="text-center p-12 bg-card border border-border rounded-xl text-muted-foreground">
          You haven&apos;t created any courses yet. Click "Create Course" to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((course) => (
            <div
              key={course.id}
              className="p-5 rounded-xl bg-card border border-border flex flex-col gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-bold text-foreground line-clamp-1">
                    {course.title}
                  </h3>
                  
                  {/* Status Badge - Fixed contrast & hover bugs */}
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                      course.status === "PUBLISHED"
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                        : course.status === "DRAFT"
                        ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                        : course.status === "PENDING_REVIEW"
                        ? "bg-sky-500/10 text-sky-700 dark:text-sky-400 border border-sky-500/20"
                        : "bg-accent/50 text-muted-foreground border border-border"
                    }`}
                  >
                    {course.status.replace("_", " ")}
                  </span>
                </div>
                <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground flex-wrap">
                  <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    {course._count.enrollments} Students
                  </span>
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    {course._count.sections} Sections
                  </span>
                  <span className="flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5" />
                    {course.quiz?._count.questions ?? 0} Questions
                  </span>
                </div>
              </div>

              <div className="mt-auto pt-4 border-t border-border grid grid-cols-2 gap-2">
                <Link
                  href={`/dashboard/creator/courses/${course.id}/edit`}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Curriculum
                </Link>
                <Link
                  href={`/dashboard/creator/courses/${course.id}/quiz`}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-bold bg-accent hover:bg-accent/80 border border-border text-foreground transition-colors"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Manage Quiz
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}