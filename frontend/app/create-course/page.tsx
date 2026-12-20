"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { CourseDto } from "@/lib/types";

const courseSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(200),
  description: z.string().max(5000).optional(),
  price: z.coerce.number().min(0, "Price cannot be negative"),
  category: z.string().min(1).max(80),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  status: z.enum(["draft", "published"]),
});

type CourseValues = z.infer<typeof courseSchema>;

interface DraftLesson {
  title: string;
  description: string;
  textContent: string;
  youtubeUrl: string;
}

export default function CreateCoursePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [submitting, setSubmitting] = React.useState(false);
  const [lessons, setLessons] = React.useState<DraftLesson[]>([
    { title: "", description: "", textContent: "", youtubeUrl: "" },
  ]);

  const form = useForm<CourseValues>({
    resolver: zodResolver(courseSchema) as never,
    defaultValues: {
      title: "",
      description: "",
      price: 0,
      category: "Systems",
      level: "beginner",
      status: "draft",
    },
  });

  const addLesson = () =>
    setLessons((prev) => [...prev, { title: "", description: "", textContent: "", youtubeUrl: "" }]);

  const removeLesson = (idx: number) =>
    setLessons((prev) => prev.filter((_, i) => i !== idx));

  const updateLesson = (idx: number, field: keyof DraftLesson, value: string) =>
    setLessons((prev) => prev.map((l, i) => (i === idx ? { ...l, [field]: value } : l)));

  const onSubmit = async (values: CourseValues) => {
    if (!session?.accessToken) return;
    setSubmitting(true);
    try {
      const course = await apiFetch<CourseDto>("/api/courses", {
        method: "POST",
        accessToken: session.accessToken,
        body: JSON.stringify(values),
      });

      const validLessons = lessons.filter((l) => l.title.trim().length >= 2);
      for (let i = 0; i < validLessons.length; i++) {
        const l = validLessons[i];
        const types: string[] = [];
        if (l.textContent.trim()) types.push("text");
        if (l.youtubeUrl.trim()) types.push("video");
        if (types.length === 0) types.push("text");

        await apiFetch("/api/lessons", {
          method: "POST",
          accessToken: session.accessToken,
          body: JSON.stringify({
            courseId: course.id,
            title: l.title.trim(),
            description: l.description.trim(),
            contentTypes: types,
            textContent: l.textContent.trim() || undefined,
            videoType: l.youtubeUrl.trim() ? "youtube" : undefined,
            youtubeUrl: l.youtubeUrl.trim() || undefined,
            sortOrder: i,
          }),
        });
      }

      toast.success(values.status === "published" ? "Course published!" : "Draft course saved");
      router.push(`/manage-course/${course.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create course");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <h1 className="font-display text-4xl tracking-tight">Create course</h1>
          <p className="text-sm text-muted-foreground">
            Define course metadata, persist category & level, and add your first lessons.
          </p>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h2 className="text-base font-semibold">Course details</h2>

            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" placeholder="Offline-First Web Engineering" {...form.register("title")} />
              {form.formState.errors.title && (
                <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="What will learners build or master?"
                {...form.register("description")}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Input id="category" {...form.register("category")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="level">Level</Label>
                <select
                  id="level"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  {...form.register("level")}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="price">Price (INR)</Label>
                <Input id="price" type="number" min="0" step="1" {...form.register("price")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  {...form.register("status")}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Lessons</h2>
              <Button type="button" variant="outline" size="sm" onClick={addLesson}>
                <Plus className="h-4 w-4" />
                Add lesson
              </Button>
            </div>

            <div className="space-y-4">
              {lessons.map((lesson, idx) => (
                <div key={idx} className="rounded-lg border border-border bg-background p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-muted-foreground">
                      Lesson {String(idx + 1).padStart(2, "0")}
                    </span>
                    {lessons.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => removeLesson(idx)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                  <Input
                    placeholder="Lesson title"
                    value={lesson.title}
                    onChange={(e) => updateLesson(idx, "title", e.target.value)}
                  />
                  <Input
                    placeholder="Short description (optional)"
                    value={lesson.description}
                    onChange={(e) => updateLesson(idx, "description", e.target.value)}
                  />
                  <Textarea
                    placeholder="Markdown notes or lesson text (optional)"
                    value={lesson.textContent}
                    onChange={(e) => updateLesson(idx, "textContent", e.target.value)}
                  />
                  <Input
                    placeholder="YouTube URL (optional, https://...)"
                    value={lesson.youtubeUrl}
                    onChange={(e) => updateLesson(idx, "youtubeUrl", e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => router.push("/manage-course")}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save course"}
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
