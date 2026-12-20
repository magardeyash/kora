"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, BookOpen, CheckCircle2, FileText, Link2, Loader2, PlayCircle, Users } from "lucide-react";
import { toast } from "sonner";
import { KoraWordmark } from "@/components/brand/kora-mark";
import { CourseBanner } from "@/components/course-banner";
import { OfflineCourseButton } from "@/components/offline-course-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { CourseDto, LessonDto } from "@/lib/types";
import { formatPrice, isFreePrice } from "@/lib/utils";

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const [course, setCourse] = React.useState<CourseDto | null>(null);
  const [lessons, setLessons] = React.useState<LessonDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [enrolling, setEnrolling] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [c, ls] = await Promise.all([
          apiFetch<CourseDto>(`/api/courses/${params.id}`, { skipAuthRedirect: true }),
          apiFetch<LessonDto[]>(`/api/lessons?courseId=${params.id}`, { skipAuthRedirect: true }),
        ]);
        if (active) {
          setCourse(c);
          setLessons(ls);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Course not found");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    if (params.id) load();
    return () => {
      active = false;
    };
  }, [params.id]);

  const handleEnroll = async () => {
    if (!session) {
      router.push(`/login?callbackUrl=/courses/${params.id}`);
      return;
    }
    if (session.user.role === "TEACHER") {
      toast.info("Switch to a learner account to enroll in courses.");
      return;
    }
    setEnrolling(true);
    try {
      await apiFetch("/api/enrollments", {
        method: "POST",
        accessToken: session.accessToken,
        body: JSON.stringify({ courseId: params.id }),
      });
      toast.success("Enrolled! Opening course player...");
      router.push(`/course-player/${params.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Enrollment will be enabled once Phase 2 is wired.");
      }
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
          <Link href="/">
            <KoraWordmark />
          </Link>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/courses">
              <ArrowLeft className="h-4 w-4" />
              All courses
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 md:px-8">
        {loading && (
          <div className="space-y-6">
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-8 text-center space-y-3">
            <p className="text-sm font-medium text-destructive">{error}</p>
            <Button variant="outline" asChild>
              <Link href="/courses">Back to catalog</Link>
            </Button>
          </div>
        )}

        {!loading && !error && course && (
          <div className="space-y-8">
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <CourseBanner seed={course.id} category={course.category} className="h-48" />
              <div className="p-6 md:p-8 space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="capitalize">{course.level}</Badge>
                  <Badge variant="outline">{course.category}</Badge>
                  {isFreePrice(course.price) ? (
                    <Badge variant="success">Free</Badge>
                  ) : (
                    <Badge variant="outline" className="font-mono tabular-nums">
                      {formatPrice(course.price)}
                    </Badge>
                  )}
                </div>

                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-2 max-w-2xl">
                    <h1 className="font-display text-4xl tracking-tight">{course.title}</h1>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {course.description || "Structured offline-ready course."}
                    </p>
                  </div>
                  <div className="shrink-0 flex flex-wrap items-center gap-2">
                    <OfflineCourseButton courseId={course.id} size="lg" />
                    <Button size="lg" onClick={handleEnroll} disabled={enrolling}>
                      {enrolling ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Enroll now
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 border-t border-border pt-4 text-sm text-muted-foreground">
                  <span>Instructor: <strong className="text-foreground">{course.instructor.name}</strong></span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <BookOpen className="h-4 w-4" />
                    {course.counts.lessons} lessons
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <Users className="h-4 w-4" />
                    {course.counts.enrollments} enrolled
                  </span>
                </div>
              </div>
            </div>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">Curriculum</h2>
              {lessons.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                  No lessons published yet.
                </div>
              ) : (
                <div className="divide-y divide-border rounded-lg border border-border bg-card">
                  {lessons.map((lesson, idx) => {
                    const hasVideo = Boolean(lesson.youtubeUrl || lesson.videoUrl);
                    const hasLinks = lesson.externalLinks.length > 0;
                    return (
                      <div key={lesson.id} className="flex items-start justify-between gap-4 p-4">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <div className="space-y-1">
                            <h3 className="text-sm font-semibold">{lesson.title}</h3>
                            {lesson.description && (
                              <p className="text-xs text-muted-foreground">{lesson.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 text-muted-foreground">
                          {hasVideo && <PlayCircle className="h-4 w-4" />}
                          {lesson.textContent && <FileText className="h-4 w-4" />}
                          {hasLinks && <Link2 className="h-4 w-4" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
