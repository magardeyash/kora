"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  CornerDownRight,
  Heart,
  MessageSquare,
  Trash2,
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
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api-client";
import type { LikeToggleResponse, PagedResponse, ReplyDto, ThreadDto } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ReplyNode extends ReplyDto {
  children: ReplyNode[];
}

function buildReplyTree(flat: ReplyDto[]): ReplyNode[] {
  const map = new Map<string, ReplyNode>();
  const roots: ReplyNode[] = [];
  for (const r of flat) {
    map.set(r.id, { ...r, children: [] });
  }
  for (const node of map.values()) {
    if (node.parentReplyId && map.has(node.parentReplyId)) {
      map.get(node.parentReplyId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export default function ThreadDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const accessToken = session?.accessToken;
  const threadId = params.id;

  const [thread, setThread] = React.useState<ThreadDto | null>(null);
  const [replies, setReplies] = React.useState<ReplyDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [replyBody, setReplyBody] = React.useState("");
  const [replyTo, setReplyTo] = React.useState<ReplyDto | null>(null);
  const [posting, setPosting] = React.useState(false);

  React.useEffect(() => {
    if (!threadId || !accessToken) return;
    let cancelled = false;
    Promise.all([
      apiFetch<ThreadDto>(`/api/forum/threads/${threadId}`, { accessToken }),
      apiFetch<PagedResponse<ReplyDto>>(`/api/forum/threads/${threadId}/replies?page=1&pageSize=100`, {
        accessToken,
      }),
    ])
      .then(([t, r]) => {
        if (cancelled) return;
        setThread(t);
        setReplies(r.items);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : "Failed to load thread");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [threadId, accessToken]);

  const toggleThreadLike = async () => {
    if (!thread) return;
    try {
      const res = await apiFetch<LikeToggleResponse>(`/api/forum/threads/${thread.id}/like`, {
        method: thread.isLiked ? "DELETE" : "POST",
        accessToken: session?.accessToken,
      });
      setThread((prev) =>
        prev ? { ...prev, isLiked: res.isLiked, likesCount: res.likesCount } : prev
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to toggle like");
    }
  };

  const toggleReplyLike = async (reply: ReplyDto) => {
    try {
      const res = await apiFetch<LikeToggleResponse>(`/api/forum/replies/${reply.id}/like`, {
        method: reply.isLiked ? "DELETE" : "POST",
        accessToken: session?.accessToken,
      });
      setReplies((prev) =>
        prev.map((r) =>
          r.id === reply.id ? { ...r, isLiked: res.isLiked, likesCount: res.likesCount } : r
        )
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to toggle like");
    }
  };

  const submitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!thread || !replyBody.trim()) return;
    setPosting(true);
    try {
      const created = await apiFetch<ReplyDto>(`/api/forum/threads/${thread.id}/replies`, {
        method: "POST",
        accessToken: session?.accessToken,
        body: JSON.stringify({
          body: replyBody.trim(),
          parentReplyId: replyTo?.id ?? null,
        }),
      });
      setReplies((prev) => [...prev, created]);
      setThread((prev) => (prev ? { ...prev, replyCount: prev.replyCount + 1 } : prev));
      setReplyBody("");
      setReplyTo(null);
      toast.success("Reply posted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to post reply");
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async () => {
    if (!thread) return;
    try {
      await apiFetch<void>(`/api/forum/threads/${thread.id}`, {
        method: "DELETE",
        accessToken: session?.accessToken,
      });
      toast.success("Thread deleted");
      router.push("/community-forum");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Not allowed to delete this thread");
    }
  };

  const renderNode = (node: ReplyNode, depth = 0) => (
    <div key={node.id} className={cn("space-y-3", depth > 0 && "ml-6 border-l-2 border-border pl-4")}>
      <div className="rounded-lg border border-border bg-card p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">{node.author.name}</span>
            {node.author.role && <Badge variant="outline">{node.author.role}</Badge>}
          </div>
          <span>{new Date(node.createdAt).toLocaleString()}</span>
        </div>
        <p className="text-sm whitespace-pre-wrap">{node.body}</p>
        <div className="flex items-center gap-4 pt-1 text-xs">
          <button
            type="button"
            onClick={() => toggleReplyLike(node)}
            className={cn(
              "inline-flex items-center gap-1 cursor-pointer transition-colors",
              node.isLiked ? "text-destructive font-medium" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Heart className={cn("h-3.5 w-3.5", node.isLiked && "fill-current")} />
            <span className="font-mono tabular-nums">{node.likesCount}</span>
          </button>
          <button
            type="button"
            onClick={() => setReplyTo(node)}
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <CornerDownRight className="h-3.5 w-3.5" />
            Reply
          </button>
        </div>
      </div>
      {node.children.map((child) => renderNode(child, Math.min(depth + 1, 4)))}
    </div>
  );

  if (loading) {
    return (
      <AppShell>
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-40 w-full" />
        </div>
      </AppShell>
    );
  }

  if (!thread) {
    return (
      <AppShell>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="font-medium">Thread not found</p>
            <Button className="mt-4" asChild>
              <Link href="/community-forum">Back to Forum</Link>
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const tree = buildReplyTree(replies);
  const canDelete =
    session?.user?.id === thread.author.id || session?.user?.role === "TEACHER";

  return (
    <AppShell>
      <div className="max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link href="/community-forum">
              <ArrowLeft className="h-4 w-4" />
              Back to Forum
            </Link>
          </Button>
          {canDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-destructive">
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this thread?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently deletes the thread and all nested replies.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => void handleDelete()}>
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        <Card>
          <CardHeader className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {thread.course && <Badge variant="secondary">{thread.course.title}</Badge>}
              {thread.author.role && <Badge variant="outline">{thread.author.role}</Badge>}
            </div>
            <CardTitle className="text-2xl leading-snug">{thread.title}</CardTitle>
            <p className="text-xs text-muted-foreground">
              Posted by <span className="font-medium text-foreground">{thread.author.name}</span> ·{" "}
              {new Date(thread.createdAt).toLocaleString()}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{thread.body}</p>
            <div className="flex items-center gap-5 border-t border-border pt-3 text-xs">
              <button
                type="button"
                onClick={toggleThreadLike}
                className={cn(
                  "inline-flex items-center gap-1.5 cursor-pointer transition-colors",
                  thread.isLiked ? "text-destructive font-medium" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Heart className={cn("h-4 w-4", thread.isLiked && "fill-current")} />
                <span className="font-mono tabular-nums">{thread.likesCount} likes</span>
              </button>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MessageSquare className="h-4 w-4" />
                <span className="font-mono tabular-nums">{replies.length} replies</span>
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {replyTo ? `Replying to ${replyTo.author.name}` : "Add a Reply"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitReply} className="space-y-3">
              {replyTo && (
                <div className="flex items-center justify-between rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                  <span className="truncate">&ldquo;{replyTo.body}&rdquo;</span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="ml-2 underline cursor-pointer shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              )}
              <Textarea
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder="Write a helpful reply..."
                rows={3}
                required
              />
              <div className="flex justify-end">
                <Button type="submit" disabled={posting}>
                  {posting ? "Posting..." : "Post Reply"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Replies ({replies.length})</h2>
          {tree.length === 0 ? (
            <p className="text-sm text-muted-foreground">No replies yet. Share your thoughts above.</p>
          ) : (
            <div className="space-y-4">{tree.map((node) => renderNode(node))}</div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
