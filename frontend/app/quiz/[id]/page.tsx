"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Trash2,
  Trophy,
  XCircle,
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api-client";
import type {
  QuizAttemptDto,
  QuizDetailDto,
  QuizLeaderboardEntryDto,
  SubmitQuizAttemptResponse,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export default function QuizDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const accessToken = session?.accessToken;
  const quizId = params.id;

  const [quiz, setQuiz] = React.useState<QuizDetailDto | null>(null);
  const [attempts, setAttempts] = React.useState<QuizAttemptDto[]>([]);
  const [leaderboard, setLeaderboard] = React.useState<QuizLeaderboardEntryDto[]>([]);
  const [answers, setAnswers] = React.useState<Record<string, number>>({});
  const [result, setResult] = React.useState<SubmitQuizAttemptResponse | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!quizId || !accessToken) return;
    let cancelled = false;
    Promise.all([
      apiFetch<QuizDetailDto>(`/api/quiz/${quizId}`, { accessToken }),
      apiFetch<QuizAttemptDto[]>(`/api/quiz/${quizId}/attempt`, { accessToken }),
      apiFetch<QuizLeaderboardEntryDto[]>(`/api/quiz/${quizId}/leaderboard`, { accessToken }),
    ])
      .then(([detail, hist, board]) => {
        if (cancelled) return;
        setQuiz(detail);
        setAttempts(hist);
        setLeaderboard(board);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : "Failed to load quiz");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [quizId, accessToken]);

  React.useEffect(() => {
    if (loading || !quiz || result) return;
    const timer = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [loading, quiz, result]);

  const handleSubmit = async () => {
    if (!quiz) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<SubmitQuizAttemptResponse>(`/api/quiz/${quiz.id}/attempt`, {
        method: "POST",
        accessToken: session?.accessToken,
        body: JSON.stringify({ answers, timeSpent: elapsed }),
      });
      setResult(res);
      setQuiz((prev) =>
        prev ? { ...prev, answersRevealed: true, hasAttempted: true, questions: res.questions } : prev
      );
      toast.success(`Graded! You earned +${res.pointsEarned} XP`);
      const [hist, board] = await Promise.all([
        apiFetch<QuizAttemptDto[]>(`/api/quiz/${quiz.id}/attempt`, { accessToken: session?.accessToken }),
        apiFetch<QuizLeaderboardEntryDto[]>(`/api/quiz/${quiz.id}/leaderboard`, { accessToken: session?.accessToken }),
      ]);
      setAttempts(hist);
      setLeaderboard(board);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit quiz");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!quiz) return;
    try {
      await apiFetch<void>(`/api/quiz/${quiz.id}`, {
        method: "DELETE",
        accessToken: session?.accessToken,
      });
      toast.success("Quiz deleted");
      router.push("/quiz");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete quiz");
    }
  };

  const retake = () => {
    setAnswers({});
    setResult(null);
    setElapsed(0);
  };

  if (loading) {
    return (
      <AppShell>
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-48 w-full" />
        </div>
      </AppShell>
    );
  }

  if (!quiz) {
    return (
      <AppShell>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="font-medium">Quiz not found</p>
            <Button className="mt-4" asChild>
              <Link href="/quiz">Back to Quizzes</Link>
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <Button variant="outline" size="icon" asChild>
              <Link href="/quiz" aria-label="Back to quizzes">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">{quiz.title}</h1>
                <Badge>{quiz.difficulty}</Badge>
                <Badge variant="outline">{quiz.topic}</Badge>
              </div>
              {quiz.description && (
                <p className="text-sm text-muted-foreground">{quiz.description}</p>
              )}
              <p className="text-xs text-muted-foreground">
                By {quiz.createdBy.name} · {quiz.questions.length} questions · {quiz.totalPoints} pts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!result && (
              <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-mono tabular-nums">
                <Clock className="h-4 w-4 text-primary" />
                {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
              </div>
            )}
            {quiz.isOwner && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" className="text-destructive">
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this quiz?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently removes the quiz, its questions, and its leaderboard.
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
        </div>

        {result && (
          <Card className="border-primary/40 bg-primary/5">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-primary" />
                  <span className="text-lg font-bold">
                    Score: {result.attempt.score}/{result.attempt.totalPoints} ({result.attempt.percentage}%)
                  </span>
                  {result.attempt.isPerfect && (
                    <Badge variant="outline" className="border-success text-success">
                      Perfect Bonus +50
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  Earned <span className="font-semibold text-foreground">+{result.pointsEarned} XP</span> · Level {result.newLevel}
                  {result.newAchievements.length > 0 &&
                    ` · Unlocked ${result.newAchievements.map((a) => a.title).join(", ")}`}
                </p>
              </div>
              <Button variant="outline" onClick={retake}>
                Retake Quiz
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {quiz.questions.map((q, idx) => {
              const selected = answers[q.id];
              const isSubmitted = Boolean(result);
              const showAnswer = quiz.answersRevealed && q.correctAnswer !== null && q.correctAnswer !== undefined;
              return (
                <Card key={q.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base font-medium leading-relaxed">
                        {idx + 1}. {q.question}
                      </CardTitle>
                      <Badge variant="outline" className="shrink-0 font-mono tabular-nums">
                        {q.points} pts
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {q.options.map((opt, oIdx) => {
                      const chosen = selected === oIdx;
                      const isCorrect = showAnswer && q.correctAnswer === oIdx;
                      const isWrongChoice = isSubmitted && chosen && showAnswer && q.correctAnswer !== oIdx;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={isSubmitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          className={cn(
                            "flex w-full items-center justify-between rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors",
                            !isSubmitted && "cursor-pointer hover:bg-muted",
                            chosen && !isSubmitted && "border-primary bg-primary/10 text-primary font-medium",
                            isCorrect && "border-success bg-success/10 text-foreground",
                            isWrongChoice && "border-destructive bg-destructive/10 text-foreground"
                          )}
                        >
                          <span>{opt}</span>
                          {isCorrect && <CheckCircle2 className="h-4 w-4 text-success shrink-0" />}
                          {isWrongChoice && <XCircle className="h-4 w-4 text-destructive shrink-0" />}
                        </button>
                      );
                    })}

                    {showAnswer && q.explanation && (
                      <div className="mt-3 rounded-md bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">Explanation: </span>
                        {q.explanation}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}

            {!result && (
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-muted-foreground">
                  Answered {Object.keys(answers).length} of {quiz.questions.length}
                </span>
                <Button onClick={handleSubmit} disabled={submitting}>
                  {submitting ? "Grading..." : "Submit Answers"}
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-primary" />
                  Leaderboard
                </CardTitle>
                <CardDescription>Top scores (best attempt per learner)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {leaderboard.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No attempts yet. Be the first!</p>
                ) : (
                  leaderboard.map((entry) => (
                    <div
                      key={entry.userId}
                      className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 font-mono text-xs text-muted-foreground">#{entry.rank}</span>
                        <span className="truncate font-medium">{entry.name}</span>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {entry.bestScore}/{entry.totalPoints}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {attempts.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Your Recent Attempts</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {attempts.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-xs"
                    >
                      <span className="text-muted-foreground">
                        {new Date(a.createdAt).toLocaleDateString()}
                      </span>
                      <span className="font-mono tabular-nums font-medium">
                        {a.score}/{a.totalPoints} ({a.percentage}%)
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
