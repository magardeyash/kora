"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api-client";
import type { GamificationStatsResponse, LeaderboardEntryDto } from "@/lib/types";

export function useGamification() {
  const { data: session } = useSession();
  const accessToken = session?.accessToken;
  const [stats, setStats] = React.useState<GamificationStatsResponse | null>(null);
  const [leaderboard, setLeaderboard] = React.useState<LeaderboardEntryDto[]>([]);
  const [loading, setLoading] = React.useState(true);

  const refresh = React.useCallback(async () => {
    if (!accessToken) return;
    try {
      const [s, lb] = await Promise.all([
        apiFetch<GamificationStatsResponse>("/api/gamification/stats", {
          accessToken,
        }),
        apiFetch<LeaderboardEntryDto[]>("/api/gamification/leaderboard?limit=20"),
      ]);
      setStats(s);
      setLeaderboard(lb);
    } catch {
      // Leave previous state intact
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  React.useEffect(() => {
    if (!accessToken) return;
    let active = true;
    Promise.all([
      apiFetch<GamificationStatsResponse>("/api/gamification/stats", {
        accessToken,
      }),
      apiFetch<LeaderboardEntryDto[]>("/api/gamification/leaderboard?limit=20"),
    ])
      .then(([s, lb]) => {
        if (!active) return;
        setStats(s);
        setLeaderboard(lb);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const runAction = React.useCallback(
    async (action: "update_streak" | "check_achievements") => {
      if (!accessToken) return null;
      try {
        const updated = await apiFetch<GamificationStatsResponse>("/api/gamification/stats", {
          method: "POST",
          accessToken,
          body: JSON.stringify({ action }),
        });
        setStats(updated);
        if (updated.newAchievements.length > 0) {
          for (const ach of updated.newAchievements) {
            toast.success(`Achievement unlocked: ${ach.title} (+${ach.points} XP)`);
          }
        }
        return updated;
      } catch {
        return null;
      }
    },
    [accessToken]
  );

  return { stats, leaderboard, loading, refresh, runAction };
}
