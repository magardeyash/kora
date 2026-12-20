"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import {
  Globe,
  Heart,
  Lock,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api-client";
import type { AnnouncementDto, CourseDto, LikeToggleResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function AnnouncementsPage() {
  const { data: session } = useSession();
  const accessToken = session?.accessToken;
  const isTeacher = session?.user?.role === "TEACHER";

  const [items, setItems] = React.useState<AnnouncementDto[]>([]);
  const [teacherCourses, setTeacherCourses] = React.useState<CourseDto[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [content, setContent] = React.useState("");
  const [courseId, setCourseId] = React.useState("");
  const [isPublic, setIsPublic] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const loadAnnouncements = React.useCallback(async () => {
    const data = await apiFetch<AnnouncementDto[]>("/api/announcements", { accessToken });
    setItems(data);
  }, [accessToken]);

  React.useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    apiFetch<AnnouncementDto[]>("/api/announcements", { accessToken })
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : "Failed to load announcements");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  React.useEffect(() => {
    if (!isTeacher || !accessToken) return;
    apiFetch<CourseDto[]>("/api/courses?teacher=true", { accessToken })
      .then(setTeacherCourses)
      .catch(() => {});
  }, [isTeacher, accessToken]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setContent("");
    setCourseId("");
    setIsPublic(true);
    setFormOpen(false);
  };

  const startEdit = (a: AnnouncementDto) => {
    setEditingId(a.id);
    setTitle(a.title);
    setContent(a.content);
    setCourseId(a.course?.id ?? "");
    setIsPublic(a.isPublic);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error("Title and content are required");
      return;
    }
    if (!isPublic && !courseId) {
      toast.error("Course-only announcements must select a course");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        courseId: courseId || null,
        isPublic,
      };
      if (editingId) {
        await apiFetch<AnnouncementDto>(`/api/announcements/${editingId}`, {
          method: "PUT",
          accessToken: session?.accessToken,
          body: JSON.stringify(payload),
        });
        toast.success("Announcement updated");
      } else {
        await apiFetch<AnnouncementDto>("/api/announcements", {
          method: "POST",
          accessToken: session?.accessToken,
          body: JSON.stringify(payload),
        });
        toast.success("Announcement published");
      }
      resetForm();
      await loadAnnouncements();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save announcement");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch<void>(`/api/announcements/${id}`, {
        method: "DELETE",
        accessToken: session?.accessToken,
      });
      setItems((prev) => prev.filter((a) => a.id !== id));
      toast.success("Announcement deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete announcement");
    }
  };

  const toggleLike = async (a: AnnouncementDto) => {
    try {
      const res = await apiFetch<LikeToggleResponse>(`/api/announcements/${a.id}/like`, {
        method: a.isLiked ? "DELETE" : "POST",
        accessToken: session?.accessToken,
      });
      setItems((prev) =>
        prev.map((item) =>
          item.id === a.id ? { ...item, isLiked: res.isLiked, likesCount: res.likesCount } : item
        )
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update like");
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Announcements</h1>
            <p className="text-sm text-muted-foreground">
              {isTeacher
                ? "Broadcast updates to all learners or specific course cohorts."
                : "Platform updates and notes from your enrolled course instructors."}
            </p>
          </div>
          {isTeacher && (
            <Button onClick={() => (formOpen ? resetForm() : setFormOpen(true))}>
              {formOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {formOpen ? "Close" : "New Announcement"}
            </Button>
          )}
        </div>

        {isTeacher && formOpen && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {editingId ? "Edit Announcement" : "Create Announcement"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="ann-title">Title</Label>
                  <Input
                    id="ann-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Live Q&A Session This Friday"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ann-content">Message</Label>
                  <Textarea
                    id="ann-content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Share details, links, or schedule updates"
                    rows={4}
                    required
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="ann-course">Course (optional if public)</Label>
                    <select
                      id="ann-course"
                      value={courseId}
                      onChange={(e) => setCourseId(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="">All Learners (Platform-wide)</option>
                      {teacherCourses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isPublic}
                        onChange={(e) => setIsPublic(e.target.checked)}
                        className="h-4 w-4 rounded border-input"
                      />
                      Public announcement
                    </label>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving..." : editingId ? "Save Changes" : "Publish"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-lg" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Megaphone className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="font-medium">No announcements yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Check back soon for updates from instructors.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {items.map((a) => (
              <Card key={a.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={a.isPublic ? "secondary" : "outline"}>
                          {a.isPublic ? (
                            <Globe className="h-3 w-3 mr-1" />
                          ) : (
                            <Lock className="h-3 w-3 mr-1" />
                          )}
                          {a.isPublic ? "Public" : "Course Only"}
                        </Badge>
                        {a.course && <Badge variant="outline">{a.course.title}</Badge>}
                      </div>
                      <CardTitle className="text-lg">{a.title}</CardTitle>
                    </div>
                    {isTeacher && session?.user?.id === a.author.id && (
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => startEdit(a)}
                          aria-label="Edit announcement"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Delete announcement"
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete this announcement?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently remove the announcement for all learners.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => void handleDelete(a.id)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{a.content}</p>
                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                    <span>
                      Posted by <span className="font-medium text-foreground">{a.author.name}</span> ·{" "}
                      {new Date(a.createdAt).toLocaleDateString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleLike(a)}
                      className={cn(
                        "inline-flex items-center gap-1.5 cursor-pointer transition-colors",
                        a.isLiked ? "text-destructive font-medium" : "hover:text-foreground"
                      )}
                    >
                      <Heart className={cn("h-4 w-4", a.isLiked && "fill-current")} />
                      <span className="font-mono tabular-nums">{a.likesCount}</span>
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
