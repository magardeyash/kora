"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import {
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, ApiError } from "@/lib/api-client";
import type {
  RevisionAnalyzeResponse,
  RevisionFeedback,
  RevisionHistoryResponse,
  RevisionSaveResponse,
} from "@/lib/types";

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function ActiveRecallPage() {
  const { data: session } = useSession();
  const accessToken = session?.accessToken;

  const [topic, setTopic] = React.useState("");
  const [explanation, setExplanation] = React.useState("");
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
  const [timerStarted, setTimerStarted] = React.useState(false);

  const [analyzing, setAnalyzing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<RevisionFeedback | null>(null);
  const [provider, setProvider] = React.useState<string | null>(null);

  const [history, setHistory] = React.useState<RevisionHistoryResponse | null>(null);
  const [loadingHistory, setLoadingHistory] = React.useState(true);

  const loadHistory = React.useCallback(async () => {
    if (!accessToken) return;
    try {
      const data = await apiFetch<RevisionHistoryResponse>("/api/revision/history", {
        accessToken,
      });
      setHistory(data);
    } catch {
      // Ignore initial load errors
    } finally {
      setLoadingHistory(false);
    }
  }, [accessToken]);

  React.useEffect(() => {
    let active = true;
    if (!accessToken) return;
    apiFetch<RevisionHistoryResponse>("/api/revision/history", { accessToken })
      .then((data) => {
        if (active) setHistory(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  // Real composing time tracker — ticks every second once the learner starts writing
  React.useEffect(() => {
    if (!timerStarted || feedback) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerStarted, feedback]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !explanation.trim()) {
      toast.error("Enter both a topic and your explanation.");
      return;
    }
    setAnalyzing(true);
    try {
      const res = await apiFetch<RevisionAnalyzeResponse>("/api/revision/analyze", {
        method: "POST",
        accessToken,
        body: JSON.stringify({ topic: topic.trim(), explanation: explanation.trim() }),
      });
      setFeedback(res.feedback);
      setProvider(res.provider);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not analyze your explanation.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!feedback || !accessToken) return;
    setSaving(true);
    try {
      const res = await apiFetch<RevisionSaveResponse>("/api/revision/save", {
        method: "POST",
        accessToken,
        body: JSON.stringify({
          topic: topic.trim(),
          explanation: explanation.trim(),
          score: feedback.overallScore,
          feedback,
          duration: elapsedSeconds,
        }),
      });
      toast.success(`Saved! +${res.pointsEarned} XP earned.`);
      setTopic("");
      setExplanation("");
      setFeedback(null);
      setProvider(null);
      setElapsedSeconds(0);
      setTimerStarted(false);
      await loadHistory();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save revision session.");
    } finally {
      setSaving(false);
    }
  };

  const resetDraft = () => {
    setFeedback(null);
    setProvider(null);
    setElapsedSeconds(0);
    setTimerStarted(false);
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-4xl tracking-tight">Active Recall</h1>
            <p className="text-sm text-muted-foreground">
              Explain a concept in your own words without notes, get AI feedback, and earn XP for mastery.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 font-mono text-xs tabular-nums">
              <Clock className="h-3.5 w-3.5 text-primary" />
              {formatDuration(elapsedSeconds)}
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 font-mono text-xs tabular-nums">
              <Flame className="h-3.5 w-3.5 text-warning" />
              {history?.streak.currentStreak ?? 0}d streak
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Practice workspace */}
          <div className="lg:col-span-2 space-y-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Write from memory</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAnalyze} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="revision-topic">Topic</Label>
                    <Input
                      id="revision-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="e.g. SQL Indexes, Spring Security JWT, React Hooks"
                      disabled={Boolean(feedback)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="revision-explanation">Your explanation</Label>
                    <Textarea
                      id="revision-explanation"
                      value={explanation}
                      onChange={(e) => {
                        setExplanation(e.target.value);
                        if (!timerStarted && e.target.value.trim().length > 0) {
                          setTimerStarted(true);
                        }
                      }}
                      placeholder="Teach the concept back in your own words. Include why it works, an example, and one trade-off..."
                      rows={7}
                      disabled={Boolean(feedback)}
                    />
                  </div>

                  {!feedback ? (
                    <Button type="submit" disabled={analyzing || !topic.trim() || !explanation.trim()}>
                      {analyzing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      {analyzing ? "Analyzing..." : "Analyze recall"}
                    </Button>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" onClick={() => void handleSave()} disabled={saving}>
                        {saving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        Save & claim XP
                      </Button>
                      <Button type="button" variant="outline" onClick={resetDraft} disabled={saving}>
                        <RefreshCw className="h-4 w-4" />
                        Try again
                      </Button>
                    </div>
                  )}
                </form>
              </CardContent>
            </Card>

            {feedback && (
              <Card className="border-primary/30">
                <CardHeader className="flex flex-row items-center justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="text-base">Recall feedback</CardTitle>
                    <p className="text-xs text-muted-foreground">{feedback.encouragement}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {provider && (
                      <Badge variant={provider === "local" ? "secondary" : "outline"}>
                        {provider === "local" ? "Local engine" : provider}
                      </Badge>
                    )}
                    <Badge className="font-mono text-sm tabular-nums">
                      {feedback.overallScore}%
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  {feedback.correctConcepts.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-success">
                        Covered well
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {feedback.correctConcepts.map((c) => (
                          <Badge key={c} variant="success" className="gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            {c}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {feedback.missingConcepts.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-warning">
                        Missing concepts
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {feedback.missingConcepts.map((c) => (
                          <Badge key={c} variant="outline">
                            {c}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {feedback.suggestions.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Next steps
                      </p>
                      <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                        {feedback.suggestions.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* History sidebar */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-primary" />
                  Recall stats
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 font-mono tabular-nums">
                <div className="rounded-md border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Sessions</p>
                  <p className="text-xl font-semibold">{history?.totalSessions ?? 0}</p>
                </div>
                <div className="rounded-md border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Avg score</p>
                  <p className="text-xl font-semibold">{history?.averageScore ?? 0}%</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Recent sessions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {loadingHistory ? (
                  <div className="space-y-2">
                    <Skeleton className="h-14 w-full" />
                    <Skeleton className="h-14 w-full" />
                  </div>
                ) : !history || history.sessions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No saved revision sessions yet. Complete your first recall above.
                  </p>
                ) : (
                  history.sessions.slice(0, 8).map((s) => (
                    <div key={s.id} className="rounded-md border border-border p-3 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold line-clamp-1">{s.topic}</p>
                        <Badge variant="secondary" className="font-mono text-[10px] tabular-nums">
                          {s.score}%
                        </Badge>
                      </div>
                      <p className="text-[11px] font-mono text-muted-foreground tabular-nums">
                        {formatDuration(s.duration)} · {new Date(s.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
