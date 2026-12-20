"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Copy, Eye, Pencil, PlusSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { CourseBanner } from "@/components/course-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { CourseDto, LessonDto } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

export default function ManageCoursePage() {
  const { data: session } = useSession();
  const [courses, setCourses] = React.useState<CourseDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [deleteTarget, setDeleteTarget] = React.useState<CourseDto | null>(null);
  const [duplicatingId, setDuplicatingId] = React.useState<string | null>(null);

  const accessToken = session?.accessToken;

  const loadCourses = React.useCallback(async (token: string) => {
    try {
      const data = await apiFetch<CourseDto[]>("/api/courses?teacher=true", {
        accessToken: token,
      });
      setCourses(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load courses");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!accessToken) return;
    let active = true;
    apiFetch<CourseDto[]>("/api/courses?teacher=true", { accessToken })
      .then((data) => {
        if (active) setCourses(data);
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : "Failed to load courses");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const handleDuplicate = async (course: CourseDto) => {
    if (!session?.accessToken) return;
    setDuplicatingId(course.id);
    try {
      const lessons = await apiFetch<LessonDto[]>(`/api/lessons?courseId=${course.id}`, {
        accessToken: session.accessToken,
      });
      const copy = await apiFetch<CourseDto>("/api/courses", {
        method: "POST",
        accessToken: session.accessToken,
        body: JSON.stringify({
          title: `${course.title} (Copy)`,
          description: course.description,
          price: course.price,
          status: "draft",
          category: course.category,
          level: course.level,
        }),
      });
      for (const lesson of lessons) {
        await apiFetch("/api/lessons", {
          method: "POST",
          accessToken: session.accessToken,
          body: JSON.stringify({
            courseId: copy.id,
            title: lesson.title,
            description: lesson.description,
            contentTypes: lesson.contentTypes,
            textContent: lesson.textContent,
            externalLinks: lesson.externalLinks,
            videoType: lesson.videoType ?? undefined,
            videoUrl: lesson.videoUrl ?? undefined,
            videoPublicId: lesson.videoPublicId ?? undefined,
            youtubeUrl: lesson.youtubeUrl ?? undefined,
            sortOrder: lesson.sortOrder,
          }),
        });
      }
      toast.success("Course duplicated as draft");
      await loadCourses(session.accessToken);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not duplicate course");
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !session?.accessToken) return;
    try {
      await apiFetch(`/api/courses/${deleteTarget.id}`, {
        method: "DELETE",
        accessToken: session.accessToken,
      });
      toast.success("Course deleted");
      setDeleteTarget(null);
      await loadCourses(session.accessToken);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete course");
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl tracking-tight">Manage courses</h1>
            <p className="text-sm text-muted-foreground">
              Preview, edit, duplicate, or remove courses you authored.
            </p>
          </div>
          <Button asChild>
            <Link href="/create-course">
              <PlusSquare className="h-4 w-4" />
              Create course
            </Link>
          </Button>
        </div>

        {loading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-72 w-full rounded-lg" />
            ))}
          </div>
        )}

        {!loading && courses.length === 0 && (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-3">
            <h2 className="text-lg font-semibold">No courses yet</h2>
            <p className="text-sm text-muted-foreground">
              Create your first draft course and add lessons when you are ready.
            </p>
            <Button asChild>
              <Link href="/create-course">Create your first course</Link>
            </Button>
          </div>
        )}

        {!loading && courses.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <div
                key={course.id}
                className="flex flex-col overflow-hidden rounded-lg border border-border bg-card"
              >
                <CourseBanner seed={course.id} category={course.category} />
                <div className="flex flex-1 flex-col p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant={
                        course.status === "published"
                          ? "success"
                          : course.status === "archived"
                          ? "secondary"
                          : "warning"
                      }
                      className="capitalize"
                    >
                      {course.status}
                    </Badge>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {formatPrice(course.price)}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold leading-snug">{course.title}</h2>
                  <p className="font-mono text-xs tabular-nums text-muted-foreground">
                    {course.counts.lessons} lessons · {course.counts.enrollments} enrolled
                  </p>
                  <div className="mt-auto grid grid-cols-2 gap-2 border-t border-border pt-3">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/teacher-course-preview/${course.id}`}>
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/manage-course/${course.id}`}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={duplicatingId === course.id}
                      onClick={() => handleDuplicate(course)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeleteTarget(course)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete course?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deleteTarget?.title}</strong> and all of its
              lessons. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete course</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
