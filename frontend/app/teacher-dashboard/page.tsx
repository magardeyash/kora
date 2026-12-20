"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { FolderKanban, PlusSquare } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api-client";
import type { CourseDto } from "@/lib/types";

export default function TeacherDashboardPage() {
  const { data: session } = useSession();
  const [courses, setCourses] = React.useState<CourseDto[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!session?.accessToken) return;
    apiFetch<CourseDto[]>("/api/courses?teacher=true", { accessToken: session.accessToken })
      .then(setCourses)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session?.accessToken]);

  const publishedCount = courses.filter((c) => c.status === "published").length;
  const totalLessons = courses.reduce((sum, c) => sum + c.counts.lessons, 0);
  const totalStudents = courses.reduce((sum, c) => sum + c.counts.enrollments, 0);

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl tracking-tight">Instructor overview</h1>
            <p className="text-sm text-muted-foreground">
              Manage your authored courses and monitor real enrollment counts.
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
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Total courses
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">{courses.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Published
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">{publishedCount}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Total lessons
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">{totalLessons}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Enrollments
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-2xl font-semibold tabular-nums">{totalStudents}</p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {!loading && courses.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Recent courses</h2>
            <div className="divide-y divide-border rounded-lg border border-border bg-card">
              {courses.slice(0, 5).map((course) => (
                <div key={course.id} className="flex items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <Link
                      href={`/manage-course/${course.id}`}
                      className="font-medium hover:text-primary transition-colors truncate block"
                    >
                      {course.title}
                    </Link>
                    <p className="font-mono text-xs text-muted-foreground tabular-nums">
                      {course.counts.lessons} lessons · {course.counts.enrollments} enrolled
                    </p>
                  </div>
                  <Badge variant={course.status === "published" ? "success" : "warning"} className="capitalize">
                    {course.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
