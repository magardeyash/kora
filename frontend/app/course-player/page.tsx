"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { BookOpen } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api-client";
import type { EnrollmentDto } from "@/lib/types";

export default function CoursePlayerIndexPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [enrollments, setEnrollments] = React.useState<EnrollmentDto[] | null>(null);

  React.useEffect(() => {
    if (!session?.accessToken) return;
    apiFetch<EnrollmentDto[]>("/api/enrollments", { accessToken: session.accessToken })
      .then((list) => {
        if (list.length > 0) {
          router.replace(`/course-player/${list[0].courseId}`);
        } else {
          setEnrollments([]);
        }
      })
      .catch(() => setEnrollments([]));
  }, [session?.accessToken, router]);

  return (
    <AppShell>
      {enrollments === null ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-3">
            <BookOpen className="h-8 w-8 text-muted-foreground" />
            <div className="space-y-1">
              <h1 className="font-semibold">No active course to play</h1>
              <p className="text-sm text-muted-foreground">
                Enroll in a course from the catalog to launch the focused player.
              </p>
            </div>
            <Button asChild>
              <Link href="/courses">Explore courses</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}
