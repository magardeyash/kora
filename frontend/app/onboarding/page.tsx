"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { ArrowRight, GraduationCap, Layers, Loader2 } from "lucide-react";
import { KoraWordmark } from "@/components/brand/kora-mark";
import { Button } from "@/components/ui/button";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { AuthResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session, update } = useSession();
  const [selected, setSelected] = React.useState<"STUDENT" | "TEACHER">("STUDENT");
  const [submitting, setSubmitting] = React.useState(false);

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      const res = await apiFetch<AuthResponse>("/api/user/role", {
        method: "PUT",
        accessToken: session?.accessToken,
        body: JSON.stringify({ role: selected }),
      });

      await update({
        role: res.user.role,
        name: res.user.name,
        accessToken: res.token,
      });

      toast.success(
        selected === "TEACHER"
          ? "Instructor workspace ready"
          : "Learner workspace ready"
      );
      router.push(selected === "TEACHER" ? "/teacher-dashboard" : "/student-dashboard");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Could not assign role");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-2xl space-y-8">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <KoraWordmark />
          </div>
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">
            How will you use Kora?
          </h1>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            Choose your role carefully — it is locked after onboarding to keep permissions
            and course ownership consistent.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setSelected("STUDENT")}
            className={cn(
              "flex flex-col items-start gap-3 rounded-xl border bg-card p-6 text-left transition-all cursor-pointer",
              selected === "STUDENT"
                ? "border-primary ring-2 ring-primary/20"
                : "border-border hover:border-primary/40"
            )}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Learner</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Enroll in courses, study offline, earn XP & streaks, take quizzes, and use
                the AI tutor.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSelected("TEACHER")}
            className={cn(
              "flex flex-col items-start gap-3 rounded-xl border bg-card p-6 text-left transition-all cursor-pointer",
              selected === "TEACHER"
                ? "border-accent ring-2 ring-accent/20"
                : "border-border hover:border-accent/40"
            )}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent/15 text-accent">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Teacher</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Author and publish courses, manage lessons, post announcements, and review
                real learner progress.
              </p>
            </div>
          </button>
        </div>

        <div className="flex justify-center">
          <Button size="lg" onClick={handleConfirm} disabled={submitting} className="min-w-52">
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Continue as {selected === "TEACHER" ? "Teacher" : "Learner"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
