"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  BarChart3,
  BookOpen,
  Eye,
  FolderKanban,
  PlusSquare,
  Users,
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
import type { TeacherDashboardStatsResponse } from "@/lib/types";

export default function TeacherDashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = React.useState<TeacherDashboardStatsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!session?.accessToken) return;
    apiFetch<TeacherDashboardStatsResponse>("/api/dashboard/teacher-analytics", {
      accessToken: session.accessToken,
    })
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session?.accessToken]);

  const chartData = (stats?.courseAnalytics ?? []).slice(0, 6).map((c) => ({
    name: c.title.length > 18 ? `${c.title.slice(0, 18)}…` : c.title,
    enrollments: c.enrollments,
    avgProgress: c.averageProgress,
  }));

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-4xl tracking-tight">Instructor overview</h1>
            <p className="text-sm text-muted-foreground">
              Real-time aggregations across your authored courses, enrollments, and progress.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href="/manage-course">
                <FolderKanban className="h-4 w-4" />
                Manage courses
              </Link>
            </Button>
            <Button asChild>
              <Link href="/create-course">
                <PlusSquare className="h-4 w-4" />
                Create course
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
                    <BookOpen className="h-3.5 w-3.5 text-primary" />
                    Courses
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    {stats?.totalCourses ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {stats?.publishedCourses ?? 0} published · {stats?.draftCourses ?? 0} draft
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <Users className="h-3.5 w-3.5 text-success" />
                    Enrollments
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    {stats?.totalEnrollments ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {stats?.uniqueStudents ?? 0} unique learners
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Avg Completion
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    {(stats?.averageProgress ?? 0).toFixed(1)}%
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {stats?.completedEnrollments ?? 0} courses finished
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Gross Revenue
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">
                    ₹{(stats?.totalRevenue ?? 0).toLocaleString("en-IN")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {stats?.totalLessons ?? 0} lessons authored
                  </p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {!loading && chartData.length > 0 && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <BarChart3 className="h-4 w-4 text-primary" />
                Enrollments by course
              </CardTitle>
              <span className="font-mono text-xs text-muted-foreground">Active + completed</span>
            </CardHeader>
            <CardContent className="h-64 pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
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
                  />
                  <Bar dataKey="enrollments" name="Enrollments" fill="#2554D8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {!loading && (stats?.courseAnalytics.length ?? 0) > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Course performance</h2>
            <div className="overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Course</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Lessons</th>
                    <th className="px-4 py-3 font-medium text-right">Enrolled</th>
                    <th className="px-4 py-3 font-medium text-right">Avg %</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {stats?.courseAnalytics.map((course) => (
                    <tr key={course.courseId} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <Link
                          href={`/manage-course/${course.courseId}`}
                          className="font-medium hover:text-primary transition-colors"
                        >
                          {course.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">{course.category}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={course.status === "published" ? "success" : "warning"}
                          className="capitalize"
                        >
                          {course.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{course.lessons}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{course.enrollments}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {course.averageProgress.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/teacher-course-preview/${course.courseId}`}>
                              <Eye className="h-3.5 w-3.5" />
                              Preview
                            </Link>
                          </Button>
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/manage-course/${course.courseId}`}>Edit</Link>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
