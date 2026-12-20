"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Eye, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { CourseDto, LessonDto } from "@/lib/types";

export default function EditCoursePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const [course, setCourse] = React.useState<CourseDto | null>(null);
  const [lessons, setLessons] = React.useState<LessonDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [price, setPrice] = React.useState("0");
  const [category, setCategory] = React.useState("General");
  const [level, setLevel] = React.useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [status, setStatus] = React.useState<"draft" | "published" | "archived">("draft");

  const [newLessonTitle, setNewLessonTitle] = React.useState("");
  const [newLessonNotes, setNewLessonNotes] = React.useState("");
  const [newLessonYoutube, setNewLessonYoutube] = React.useState("");

  const accessToken = session?.accessToken;

  const applyCourseData = React.useCallback((c: CourseDto, ls: LessonDto[]) => {
    setCourse(c);
    setLessons(ls);
    setTitle(c.title);
    setDescription(c.description);
    setPrice(String(c.price));
    setCategory(c.category);
    setLevel(c.level);
    setStatus(c.status);
  }, []);

  const loadData = React.useCallback(async (token: string, courseId: string) => {
    try {
      const [c, ls] = await Promise.all([
        apiFetch<CourseDto>(`/api/courses/${courseId}`, { accessToken: token }),
        apiFetch<LessonDto[]>(`/api/lessons?courseId=${courseId}`, { accessToken: token }),
      ]);
      applyCourseData(c, ls);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load course");
    } finally {
      setLoading(false);
    }
  }, [applyCourseData]);

  React.useEffect(() => {
    if (!accessToken || !params.id) return;
    let active = true;
    Promise.all([
      apiFetch<CourseDto>(`/api/courses/${params.id}`, { accessToken }),
      apiFetch<LessonDto[]>(`/api/lessons?courseId=${params.id}`, { accessToken }),
    ])
      .then(([c, ls]) => {
        if (active) applyCourseData(c, ls);
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : "Failed to load course");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken, params.id, applyCourseData]);

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.accessToken || !course) return;
    setSaving(true);
    try {
      const updated = await apiFetch<CourseDto>(`/api/courses/${course.id}`, {
        method: "PATCH",
        accessToken: session.accessToken,
        body: JSON.stringify({
          title,
          description,
          price: Number(price) || 0,
          category,
          level,
          status,
        }),
      });
      setCourse(updated);
      toast.success("Course updated");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update course");
    } finally {
      setSaving(false);
    }
  };

  const handleAddLesson = async () => {
    if (!session?.accessToken || !course || newLessonTitle.trim().length < 2) {
      toast.error("Lesson title must be at least 2 characters");
      return;
    }
    try {
      const types: string[] = [];
      if (newLessonNotes.trim()) types.push("text");
      if (newLessonYoutube.trim()) types.push("video");
      if (types.length === 0) types.push("text");

      await apiFetch("/api/lessons", {
        method: "POST",
        accessToken: session.accessToken,
        body: JSON.stringify({
          courseId: course.id,
          title: newLessonTitle.trim(),
          contentTypes: types,
          textContent: newLessonNotes.trim() || undefined,
          videoType: newLessonYoutube.trim() ? "youtube" : undefined,
          youtubeUrl: newLessonYoutube.trim() || undefined,
          sortOrder: lessons.length,
        }),
      });
      setNewLessonTitle("");
      setNewLessonNotes("");
      setNewLessonYoutube("");
      toast.success("Lesson added");
      await loadData(session.accessToken, course.id);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not add lesson");
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!session?.accessToken) return;
    try {
      await apiFetch(`/api/lessons/${lessonId}`, {
        method: "DELETE",
        accessToken: session.accessToken,
      });
      toast.success("Lesson removed");
      if (course) await loadData(session.accessToken, course.id);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not delete lesson");
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/manage-course">
              <ArrowLeft className="h-4 w-4" />
              Back to courses
            </Link>
          </Button>
          {course && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/teacher-course-preview/${course.id}`}>
                <Eye className="h-4 w-4" />
                Preview
              </Link>
            </Button>
          )}
        </div>

        {loading && <Skeleton className="h-80 w-full rounded-xl" />}

        {!loading && !course && (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">Course not found or you do not have access.</p>
            <Button className="mt-4" onClick={() => router.push("/manage-course")}>
              Return to Manage Courses
            </Button>
          </div>
        )}

        {!loading && course && (
          <>
            <form onSubmit={handleSaveCourse} className="rounded-xl border border-border bg-card p-6 space-y-4">
              <h1 className="font-display text-3xl tracking-tight">Edit course</h1>

              <div className="space-y-2">
                <Label htmlFor="edit-title">Title</Label>
                <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-desc">Description</Label>
                <Textarea id="edit-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-cat">Category</Label>
                  <Input id="edit-cat" value={category} onChange={(e) => setCategory(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-level">Level</Label>
                  <select
                    id="edit-level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value as typeof level)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-price">Price (INR)</Label>
                  <Input
                    id="edit-price"
                    type="number"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-status">Status</Label>
                  <select
                    id="edit-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as typeof status)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save changes
                </Button>
              </div>
            </form>

            <section className="rounded-xl border border-border bg-card p-6 space-y-5">
              <h2 className="text-lg font-semibold">Lessons ({lessons.length})</h2>
              <div className="divide-y divide-border rounded-lg border border-border">
                {lessons.length === 0 && (
                  <p className="p-4 text-sm text-muted-foreground">No lessons yet.</p>
                )}
                {lessons.map((l, idx) => (
                  <div key={l.id} className="flex items-center justify-between gap-4 p-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        <span className="mr-2 font-mono text-xs text-muted-foreground">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        {l.title}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => handleDeleteLesson(l.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="space-y-3 rounded-lg border border-dashed border-border p-4">
                <p className="text-sm font-medium">Add a new lesson</p>
                <Input
                  placeholder="Lesson title"
                  value={newLessonTitle}
                  onChange={(e) => setNewLessonTitle(e.target.value)}
                />
                <Textarea
                  placeholder="Lesson notes (optional)"
                  value={newLessonNotes}
                  onChange={(e) => setNewLessonNotes(e.target.value)}
                />
                <Input
                  placeholder="YouTube URL (optional)"
                  value={newLessonYoutube}
                  onChange={(e) => setNewLessonYoutube(e.target.value)}
                />
                <Button type="button" variant="outline" size="sm" onClick={handleAddLesson}>
                  <Plus className="h-4 w-4" />
                  Add lesson
                </Button>
              </div>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
