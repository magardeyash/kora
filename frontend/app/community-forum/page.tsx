"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Heart,
  MessageSquare,
  Plus,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api-client";
import type { CourseDto, LikeToggleResponse, PagedResponse, ThreadDto } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function CommunityForumPage() {
  const { data: session } = useSession();
  const accessToken = session?.accessToken;
  const [threads, setThreads] = React.useState<ThreadDto[]>([]);
  const [courses, setCourses] = React.useState<CourseDto[]>([]);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);
  const [searchInput, setSearchInput] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [courseFilter, setCourseFilter] = React.useState("");
  const [loading, setLoading] = React.useState(true);

  const [composerOpen, setComposerOpen] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [newBody, setNewBody] = React.useState("");
  const [newCourseId, setNewCourseId] = React.useState("");
  const [posting, setPosting] = React.useState(false);

  const loadThreads = React.useCallback(async () => {
    const qs = new URLSearchParams();
    qs.set("page", String(page));
    qs.set("pageSize", "10");
    if (query) qs.set("q", query);
    if (courseFilter) qs.set("courseId", courseFilter);
    const data = await apiFetch<PagedResponse<ThreadDto>>(`/api/forum/threads?${qs.toString()}`, {
      accessToken,
    });
    setThreads(data.items);
    setTotalPages(Math.max(1, data.pages));
    setTotal(data.total);
  }, [page, query, courseFilter, accessToken]);

  React.useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams();
    qs.set("page", String(page));
    qs.set("pageSize", "10");
    if (query) qs.set("q", query);
    if (courseFilter) qs.set("courseId", courseFilter);
    apiFetch<PagedResponse<ThreadDto>>(`/api/forum/threads?${qs.toString()}`, { accessToken })
      .then((data) => {
        if (cancelled) return;
        setThreads(data.items);
        setTotalPages(Math.max(1, data.pages));
        setTotal(data.total);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : "Failed to load forum threads");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, query, courseFilter, accessToken]);

  React.useEffect(() => {
    if (!accessToken) return;
    apiFetch<CourseDto[]>("/api/courses/public", { accessToken })
      .then(setCourses)
      .catch(() => {});
  }, [accessToken]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setQuery(searchInput.trim());
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) {
      toast.error("Title and message are required");
      return;
    }
    setPosting(true);
    try {
      await apiFetch<ThreadDto>("/api/forum/threads", {
        method: "POST",
        accessToken: session?.accessToken,
        body: JSON.stringify({
          title: newTitle.trim(),
          body: newBody.trim(),
          courseId: newCourseId || null,
        }),
      });
      toast.success("Discussion posted");
      setNewTitle("");
      setNewBody("");
      setNewCourseId("");
      setComposerOpen(false);
      setPage(1);
      await loadThreads();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create thread");
    } finally {
      setPosting(false);
    }
  };

  const toggleLike = async (thread: ThreadDto) => {
    try {
      const res = await apiFetch<LikeToggleResponse>(`/api/forum/threads/${thread.id}/like`, {
        method: thread.isLiked ? "DELETE" : "POST",
        accessToken: session?.accessToken,
      });
      setThreads((prev) =>
        prev.map((t) =>
          t.id === thread.id ? { ...t, isLiked: res.isLiked, likesCount: res.likesCount } : t
        )
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update like");
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Community Forum</h1>
            <p className="text-sm text-muted-foreground">
              Ask questions, share study notes, and discuss courses with peers ({total} threads).
            </p>
          </div>
          <Button onClick={() => setComposerOpen((v) => !v)}>
            {composerOpen ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {composerOpen ? "Close" : "New Thread"}
          </Button>
        </div>

        {composerOpen && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Start a Discussion</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="thread-title">Title</Label>
                  <Input
                    id="thread-title"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="What is your question or topic?"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="thread-course">Course (optional)</Label>
                  <select
                    id="thread-course"
                    value={newCourseId}
                    onChange={(e) => setNewCourseId(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">General Discussion</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="thread-body">Message</Label>
                  <Textarea
                    id="thread-body"
                    value={newBody}
                    onChange={(e) => setNewBody(e.target.value)}
                    placeholder="Include context or what you have already tried"
                    rows={4}
                    required
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setComposerOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={posting}>
                    {posting ? "Posting..." : "Post Thread"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search discussions..."
              className="pl-9"
            />
          </div>
          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by course"
            className="flex h-10 sm:w-56 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <Button type="submit" variant="outline">
            Filter
          </Button>
        </form>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 w-full rounded-lg" />
            ))}
          </div>
        ) : threads.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <MessageSquare className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="font-medium">No discussions match your view</p>
              <p className="text-sm text-muted-foreground mt-1">
                Start the first thread to get help from the community.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {threads.map((thread) => (
              <Card key={thread.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1 min-w-0">
                      <Link
                        href={`/community-forum/${thread.id}`}
                        className="text-lg font-semibold leading-snug hover:text-primary transition-colors block"
                      >
                        {thread.title}
                      </Link>
                      <p className="text-sm text-muted-foreground line-clamp-2">{thread.body}</p>
                    </div>
                    {thread.course && (
                      <Badge variant="secondary" className="shrink-0 self-start">
                        {thread.course.title}
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-foreground">{thread.author.name}</span>
                      {thread.author.role && <Badge variant="outline">{thread.author.role}</Badge>}
                      <span>· Active {new Date(thread.lastActivityAt).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => toggleLike(thread)}
                        className={cn(
                          "inline-flex items-center gap-1 cursor-pointer transition-colors",
                          thread.isLiked ? "text-destructive font-medium" : "hover:text-foreground"
                        )}
                      >
                        <Heart className={cn("h-3.5 w-3.5", thread.isLiked && "fill-current")} />
                        <span className="font-mono tabular-nums">{thread.likesCount}</span>
                      </button>
                      <Link
                        href={`/community-forum/${thread.id}`}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span className="font-mono tabular-nums">{thread.replyCount} replies</span>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <span className="text-xs font-mono text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
