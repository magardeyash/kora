"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  PauseCircle,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useLearningTracker } from "@/hooks/use-learning-tracker";
import { apiFetch, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { CourseDto, LessonDto, ProgressDto, ProgressResponse } from "@/lib/types";

function getYoutubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    const v = u.searchParams.get("v");
    if (v) return `https://www.youtube-nocookie.com/embed/${v}`;
    if (u.pathname.startsWith("/embed/")) return url;
  } catch {
    return null;
  }
  return null;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface CoursePlayerViewProps {
  courseId: string;
  previewMode?: boolean;
}

export function CoursePlayerView({ courseId, previewMode = false }: CoursePlayerViewProps) {
  const { data: session } = useSession();
  const [course, setCourse] = React.useState<CourseDto | null>(null);
  const [lessons, setLessons] = React.useState<LessonDto[]>([]);
  const [progressMap, setProgressMap] = React.useState<Record<string, ProgressDto>>({});
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!session?.accessToken) return;
    let active = true;
    const load = async () => {
      try {
        const [c, ls] = await Promise.all([
          apiFetch<CourseDto>(`/api/courses/${courseId}`, { accessToken: session.accessToken }),
          apiFetch<LessonDto[]>(`/api/lessons?courseId=${courseId}`, {
            accessToken: session.accessToken,
          }),
        ]);
        if (!active) return;
        setCourse(c);
        setLessons(ls);

        if (!previewMode) {
          try {
            const prog = await apiFetch<ProgressDto[]>(`/api/progress?courseId=${courseId}`, {
              accessToken: session.accessToken,
            });
            if (!active) return;
            const map: Record<string, ProgressDto> = {};
            for (const p of prog) map[p.lessonId] = p;
            setProgressMap(map);
          } catch {
            // Non-blocking
          }
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "Failed to load course");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [courseId, session?.accessToken, previewMode]);

  const activeLesson = lessons[activeIndex] ?? null;
  const activeProgress = activeLesson ? progressMap[activeLesson.id] : undefined;
  const isLessonComplete = (activeProgress?.percent ?? 0) >= 100;

  const { activeSeconds, isPaused, flush } = useLearningTracker({
    lessonId: activeLesson?.id,
    courseId,
    enabled: !previewMode && !!activeLesson && !loading,
  });

  const completedCount = lessons.filter((l) => (progressMap[l.id]?.percent ?? 0) >= 100).length;
  const coursePct =
    lessons.length === 0 ? 0 : Math.round((completedCount / lessons.length) * 100);

  const handleMarkComplete = async () => {
    if (!session?.accessToken || !activeLesson || previewMode) return;
    setSaving(true);
    try {
      await flush();
      const idempotencyKey =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${activeLesson.id}-${Date.now()}`;
      const res = await apiFetch<ProgressResponse>("/api/progress", {
        method: "POST",
        accessToken: session.accessToken,
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify({
          lessonId: activeLesson.id,
          percent: 100,
          timeSpent: 0,
        }),
      });
      setProgressMap((prev) => ({ ...prev, [activeLesson.id]: res.progress }));
      if (res.pointsEarned > 0) {
        toast.success(`Lesson complete! +${res.pointsEarned} XP`);
      } else {
        toast.success("Lesson already marked complete");
      }
      for (const ach of res.newAchievements) {
        toast.success(`Achievement unlocked: ${ach.title} (+${ach.points} XP)`);
      }
      if (res.courseCompleted) {
        toast.success("Course completed! Great work.");
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save progress");
    } finally {
      setSaving(false);
    }
  };

  const backHref = previewMode ? `/manage-course/${courseId}` : "/student/my-courses";
  const embedUrl = getYoutubeEmbedUrl(activeLesson?.youtubeUrl);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="sm" asChild>
              <Link href={backHref}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Link>
            </Button>
            {previewMode && (
              <Badge variant="warning" className="gap-1">
                <Eye className="h-3 w-3" />
                Instructor Preview
              </Badge>
            )}
          </div>

          {!previewMode && activeLesson && (
            <div className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-mono tabular-nums">
              {isPaused ? (
                <PauseCircle className="h-3.5 w-3.5 text-warning" />
              ) : (
                <Clock className="h-3.5 w-3.5 text-primary" />
              )}
              <span>{formatDuration(activeSeconds)}</span>
              {isPaused && <span className="text-warning">Paused</span>}
            </div>
          )}
        </div>

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-4">
            <Skeleton className="h-96 lg:col-span-3 rounded-lg" />
            <Skeleton className="h-96 rounded-lg" />
          </div>
        ) : error ? (
          <Card>
            <CardContent className="py-12 text-center space-y-3">
              <p className="text-sm text-destructive">{error}</p>
              <Button variant="outline" asChild>
                <Link href={backHref}>Return</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-4">
            {/* Main Lesson Canvas */}
            <div className="lg:col-span-3 space-y-6 min-w-0">
              <div className="space-y-1">
                <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  {course?.title}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl tracking-tight">
                  {activeLesson ? activeLesson.title : "No lessons yet"}
                </h1>
                {activeLesson?.description && (
                  <p className="text-sm text-muted-foreground">{activeLesson.description}</p>
                )}
              </div>

              {embedUrl && (
                <div className="aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted">
                  <iframe
                    src={embedUrl}
                    title={activeLesson?.title ?? "Lesson video"}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}

              {activeLesson?.videoUrl && !embedUrl && (
                <video
                  src={activeLesson.videoUrl}
                  controls
                  className="aspect-video w-full rounded-lg border border-border bg-black"
                />
              )}

              {activeLesson?.textContent && (
                <Card>
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <FileText className="h-3.5 w-3.5" />
                      Lesson notes
                    </div>
                    <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap leading-relaxed text-foreground">
                      {activeLesson.textContent}
                    </div>
                  </CardContent>
                </Card>
              )}

              {activeLesson && activeLesson.externalLinks.length > 0 && (
                <Card>
                  <CardContent className="p-5 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      External resources
                    </p>
                    <ul className="space-y-2">
                      {activeLesson.externalLinks.map((link) => (
                        <li key={link}>
                          <a
                            href={link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline break-all"
                          >
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            {link}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Bottom controls */}
              {activeLesson && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <Button
                    variant="outline"
                    disabled={activeIndex === 0}
                    onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>

                  {!previewMode && (
                    <Button
                      variant={isLessonComplete ? "secondary" : "default"}
                      disabled={saving || isLessonComplete}
                      onClick={handleMarkComplete}
                    >
                      {isLessonComplete ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-success" />
                          Completed
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          {saving ? "Saving..." : "Mark complete (+50 XP)"}
                        </>
                      )}
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    disabled={activeIndex >= lessons.length - 1}
                    onClick={() => setActiveIndex((i) => Math.min(lessons.length - 1, i + 1))}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>

            {/* Sidebar Curriculum */}
            <aside className="space-y-4">
              {!previewMode && (
                <Card>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">Course progress</span>
                      <span className="font-mono tabular-nums text-muted-foreground">
                        {coursePct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${coursePct}%` }}
                      />
                    </div>
                    <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {completedCount}/{lessons.length} lessons completed
                    </p>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardContent className="p-2 space-y-1">
                  <p className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Lessons ({lessons.length})
                  </p>
                  {lessons.map((lesson, idx) => {
                    const done = (progressMap[lesson.id]?.percent ?? 0) >= 100;
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className={cn(
                          "w-full flex items-start gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                          active
                            ? "bg-primary/10 text-primary font-medium"
                            : "hover:bg-muted text-foreground"
                        )}
                      >
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-success" />
                        ) : (
                          <PlayCircle className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground" />
                        )}
                        <span className="line-clamp-2 leading-snug">
                          {idx + 1}. {lesson.title}
                        </span>
                      </button>
                    );
                  })}
                </CardContent>
              </Card>
            </aside>
          </div>
        )}
      </div>
    </AppShell>
  );
}
