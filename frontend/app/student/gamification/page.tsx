"use client";

import * as React from "react";
import { Award, Flame, Lock, Sparkles, Trophy } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGamification } from "@/hooks/use-gamification";
import { cn } from "@/lib/utils";

export default function GamificationPage() {
  const { stats, leaderboard, loading } = useGamification();

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="space-y-1">
          <h1 className="font-display text-4xl tracking-tight">Achievements &amp; Leaderboard</h1>
          <p className="text-sm text-muted-foreground">
            Earn XP by completing lessons, quizzes, active recall sessions, and daily streaks.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-lg" />)
          ) : (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    Level {stats?.level ?? 1}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    {stats?.totalPoints ?? 0} XP
                  </p>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${Math.min(100, stats?.progressToNextLevel ?? 0)}%` }}
                    />
                  </div>
                  <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    Next level at {stats?.pointsForNextLevel ?? 100} XP
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <Flame className="h-3.5 w-3.5 text-accent" />
                    Current Streak
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    {stats?.currentStreak ?? 0} days
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Longest: {stats?.longestStreak ?? 0} days
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <Award className="h-3.5 w-3.5 text-success" />
                    Badges Unlocked
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    {stats?.unlockedAchievements.length ?? 0} / {stats?.allAchievements.length ?? 5}
                  </p>
                  <p className="text-xs text-muted-foreground">Unique milestones</p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Award className="h-4 w-4 text-primary" />
                Achievements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-md" />)
              ) : (
                stats?.allAchievements.map((ach) => (
                  <div
                    key={ach.type}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-md border p-3.5",
                      ach.unlocked ? "border-primary/30 bg-primary/5" : "border-border opacity-75"
                    )}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border",
                          ach.unlocked
                            ? "border-primary/30 bg-primary/10 text-primary"
                            : "border-border bg-muted text-muted-foreground"
                        )}
                      >
                        {ach.unlocked ? <Award className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-sm">{ach.title}</p>
                        <p className="text-xs text-muted-foreground">{ach.description}</p>
                      </div>
                    </div>
                    <Badge variant={ach.unlocked ? "success" : "secondary"} className="font-mono shrink-0">
                      +{ach.points}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Trophy className="h-4 w-4 text-accent" />
                Top Learners
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-md" />)
              ) : leaderboard.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">No learners yet.</p>
              ) : (
                <div className="divide-y divide-border rounded-md border border-border">
                  {leaderboard.map((entry) => (
                    <div
                      key={entry.userId}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 font-mono text-xs text-muted-foreground tabular-nums">
                          #{entry.rank}
                        </span>
                        <span className="truncate font-medium">{entry.name}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                        <span className="text-muted-foreground">Lv {entry.level}</span>
                        <span className="font-semibold text-foreground">{entry.totalPoints} XP</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
