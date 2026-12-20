"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Compass,
  Flame,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api-client";
import type { StudentDashboardStatsResponse } from "@/lib/types";

export default function StudentDashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = React.useState<StudentDashboardStatsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!session?.accessToken) return;
    apiFetch<StudentDashboardStatsResponse>("/api/dashboard/stats", {
      accessToken: session.accessToken,
    })
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session?.accessToken]);

  const firstName = session?.user?.name?.split(" ")[0] ?? "";

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-4xl tracking-tight">
              Welcome back{firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="text-sm text-muted-foreground">
              Built for low bandwidth. Track every lesson, streak, and focused hour.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/student/gamification">
                <Award className="h-4 w-4" />
                Achievements
              </Link>
            </Button>
            <Button asChild>
              <Link href="/courses">
                <Compass className="h-4 w-4" />
                Explore courses
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-lg" />)
          ) : (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    XP &amp; Level
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <p className="font-mono text-2xl font-semibold tabular-nums">
                      {stats?.totalPoints ?? 0}
                    </p>
                    <Badge variant="secondary" className="font-mono">
                      Lv {stats?.level ?? 1}
                    </Badge>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${Math.min(100, stats?.progressToNextLevel ?? 0)}%` }}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <Flame className="h-3.5 w-3.5 text-accent" />
                    Daily Streak
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    {stats?.currentStreak ?? 0} days
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Best: {stats?.longestStreak ?? 0} days
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <BookOpen className="h-3.5 w-3.5 text-success" />
                    Courses
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    {stats?.activeCourses ?? 0} active
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {stats?.completedCourses ?? 0} completed · {stats?.lessonsCompleted ?? 0} lessons done
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    Learning Time
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    {(stats?.learningHours ?? 0).toFixed(1)}h
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Avg progress: {stats?.averageProgress ?? 0}%
                  </p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <TrendingUp className="h-4 w-4 text-primary" />
                Last 7 days focus
              </CardTitle>
              <span className="font-mono text-xs text-muted-foreground">Hours / day (UTC)</span>
            </CardHeader>
            <CardContent className="h-64 pt-2">
              {loading ? (
                <Skeleton className="h-full w-full rounded-md" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.dailyData ?? []} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                      formatter={(val) => [`${val} hrs`, "Focused"]}
                    />
                    <Bar dataKey="hours" fill="#2554D8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base font-semibold">Continue learning</CardTitle>
              <Link
                href="/student/my-courses"
                className="text-xs font-medium text-primary hover:underline"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-md" />)
              ) : (stats?.courseProgresses.length ?? 0) === 0 ? (
                <div className="rounded-md border border-dashed border-border p-5 text-center space-y-2">
                  <p className="text-sm text-muted-foreground">No enrollments yet.</p>
                  <Button size="sm" asChild>
                    <Link href="/courses">Browse catalog</Link>
                  </Button>
                </div>
              ) : (
                stats?.courseProgresses.slice(0, 4).map((cp) => (
                  <Link
                    key={cp.courseId}
                    href={`/course-player/${cp.courseId}`}
                    className="block rounded-md border border-border p-3 hover:border-primary/40 transition-colors space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-snug line-clamp-1">{cp.title}</p>
                      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${cp.progressPercent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
                      <span>
                        {cp.completedLessons}/{cp.totalLessons} lessons
                      </span>
                      <span>{cp.progressPercent}%</span>
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
