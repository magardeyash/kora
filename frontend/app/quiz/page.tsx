"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Clock,
  HelpCircle,
  Plus,
  Trophy,
  BookOpen,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api-client";
import type { QuizAttemptDto, QuizSummaryDto } from "@/lib/types";
import { cn } from "@/lib/utils";

type TabKey = "public" | "my" | "attempts";

const DIFFICULTY_VARIANT: Record<string, "secondary" | "default" | "destructive" | "outline"> = {
  easy: "secondary",
  medium: "default",
  hard: "destructive",
};

export default function QuizHubPage() {
  const { data: session } = useSession();
  const accessToken = session?.accessToken;
  const [tab, setTab] = React.useState<TabKey>("public");
  const [publicQuizzes, setPublicQuizzes] = React.useState<QuizSummaryDto[]>([]);
  const [myQuizzes, setMyQuizzes] = React.useState<QuizSummaryDto[]>([]);
  const [attempts, setAttempts] = React.useState<QuizAttemptDto[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    Promise.all([
      apiFetch<QuizSummaryDto[]>("/api/quiz/public", { accessToken }),
      apiFetch<QuizSummaryDto[]>("/api/quiz/my", { accessToken }),
      apiFetch<QuizAttemptDto[]>("/api/quiz/attempts", { accessToken }),
    ])
      .then(([pub, mine, hist]) => {
        if (cancelled) return;
        setPublicQuizzes(pub);
        setMyQuizzes(mine);
        setAttempts(hist);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : "Failed to load quizzes");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const activeList = tab === "public" ? publicQuizzes : myQuizzes;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Quizzes & Practice</h1>
            <p className="text-sm text-muted-foreground">
              Test your retention with server-graded quizzes and climb the leaderboard.
            </p>
          </div>
          <Button asChild>
            <Link href="/quiz/create">
              <Plus className="h-4 w-4" />
              Create Quiz
            </Link>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          {(
            [
              { key: "public", label: `Public Quizzes (${publicQuizzes.length})` },
              { key: "my", label: `Created by Me (${myQuizzes.length})` },
              { key: "attempts", label: `My Attempts (${attempts.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer",
                tab === item.key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-9 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : tab === "attempts" ? (
          attempts.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Trophy className="h-10 w-10 text-muted-foreground mb-3" />
                <p className="font-medium">No quiz attempts yet</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Pick a public quiz to earn points and unlock achievements.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {attempts.map((a) => (
                <Card key={a.id}>
                  <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/quiz/${a.quizId}`}
                          className="font-semibold hover:text-primary transition-colors"
                        >
                          {a.quizTitle}
                        </Link>
                        <Badge variant={DIFFICULTY_VARIANT[a.difficulty] ?? "outline"}>
                          {a.difficulty}
                        </Badge>
                        {a.isPerfect && (
                          <Badge variant="outline" className="border-success text-success">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Perfect
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span>{a.quizTopic}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {Math.floor(a.timeSpent / 60)}m {a.timeSpent % 60}s
                        </span>
                        <span>{new Date(a.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-lg font-bold">
                          {a.score}/{a.totalPoints}
                        </div>
                        <div className="text-xs text-muted-foreground">{a.percentage}%</div>
                      </div>
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/quiz/${a.quizId}`}>Review</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )
        ) : activeList.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <HelpCircle className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="font-medium">
                {tab === "public" ? "No public quizzes available yet" : "You have not created any quizzes yet"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Create a practice quiz to test yourself or share with learners.
              </p>
              <Button className="mt-4" asChild>
                <Link href="/quiz/create">
                  <Plus className="h-4 w-4" />
                  Create Quiz
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeList.map((quiz) => (
              <Card key={quiz.id} className="flex flex-col">
                <CardHeader className="flex-1">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant={DIFFICULTY_VARIANT[quiz.difficulty] ?? "outline"}>
                      {quiz.difficulty}
                    </Badge>
                    {!quiz.isPublic && <Badge variant="outline">Private</Badge>}
                  </div>
                  <CardTitle className="text-lg leading-snug">{quiz.title}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {quiz.description || `Practice quiz on ${quiz.topic}`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" />
                      {quiz.questionCount} questions
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Trophy className="h-3.5 w-3.5" />
                      {quiz.totalPoints} pts
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{quiz.topic}</span>
                    <span>By {quiz.createdBy.name}</span>
                  </div>
                  <Button className="w-full" asChild>
                    <Link href={`/quiz/${quiz.id}`}>
                      Open Quiz
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
