"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { BookOpen, CheckCircle2, Compass, Play } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { CourseBanner } from "@/components/course-banner";
import { OfflineCourseButton } from "@/components/offline-course-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api-client";
import type { EnrollmentDto } from "@/lib/types";

export default function StudentMyCoursesPage() {
  const { data: session } = useSession();
  const [enrollments, setEnrollments] = React.useState<EnrollmentDto[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!session?.accessToken) return;
    apiFetch<EnrollmentDto[]>("/api/enrollments", { accessToken: session.accessToken })
      .then(setEnrollments)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session?.accessToken]);

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-4xl tracking-tight">My courses</h1>
            <p className="text-sm text-muted-foreground">
              Pick up where you left off across all your enrolled courses.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/courses">
              <Compass className="h-4 w-4" />
              Browse more
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-lg" />
            ))}
          </div>
        ) : enrollments.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-3">
              <BookOpen className="h-8 w-8 text-muted-foreground" />
              <div className="space-y-1">
                <h2 className="font-semibold">You are not enrolled in any courses yet</h2>
                <p className="text-sm text-muted-foreground">
                  Explore the catalog to start your first learning loop.
                </p>
              </div>
              <Button asChild>
                <Link href="/courses">Explore catalog</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {enrollments.map((enrollment) => {
              const completed = enrollment.status === "completed";
              return (
                <Card key={enrollment.id} className="overflow-hidden flex flex-col">
                  <CourseBanner
                    seed={enrollment.course.id}
                    category={enrollment.course.category}
                    className="h-36"
                  />
                  <CardContent className="flex flex-1 flex-col gap-4 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant="secondary" className="capitalize">
                        {enrollment.course.level}
                      </Badge>
                      {completed && (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Completed
                        </Badge>
                      )}
                    </div>

                    <div className="space-y-1 flex-1">
                      <h2 className="font-semibold leading-snug line-clamp-2">
                        {enrollment.course.title}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        {enrollment.course.instructor.name}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{ width: `${enrollment.progressPercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between font-mono text-xs text-muted-foreground tabular-nums">
                        <span>
                          {enrollment.completedLessons}/{enrollment.totalLessons} lessons
                        </span>
                        <span>{enrollment.progressPercent}%</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <Button asChild className="w-full">
                        <Link href={`/course-player/${enrollment.courseId}`}>
                          <Play className="h-4 w-4" />
                          {completed ? "Review course" : enrollment.progressPercent > 0 ? "Continue" : "Start learning"}
                        </Link>
                      </Button>
                      <OfflineCourseButton courseId={enrollment.courseId} size="sm" className="w-full" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
