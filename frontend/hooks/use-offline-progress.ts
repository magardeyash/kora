"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { buildProgressKey, getOfflineDb, type OfflineStudentProgress } from "@/lib/offline-db";
import { subscribeOfflineEvents, updateProgress } from "@/lib/offline-manager";

export interface UseOfflineProgressReturn {
  localProgress: OfflineStudentProgress | null;
  saving: boolean;
  saveProgress: (percent: number, timeSpent?: number) => Promise<{
    progress: OfflineStudentProgress;
    queued: boolean;
  } | null>;
}

export function useOfflineProgress(
  courseId?: string,
  lessonId?: string
): UseOfflineProgressReturn {
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const accessToken = session?.accessToken;
  const [localProgress, setLocalProgress] = React.useState<OfflineStudentProgress | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    const load = () => {
      if (!userId || !lessonId) {
        queueMicrotask(() => {
          if (active) setLocalProgress(null);
        });
        return;
      }
      const db = getOfflineDb();
      if (!db) return;
      db.studentProgress
        .get(buildProgressKey(userId, lessonId))
        .then((record) => {
          if (active) setLocalProgress(record ?? null);
        })
        .catch(() => {});
    };
    load();
    const unsub = subscribeOfflineEvents(load);
    return () => {
      active = false;
      unsub();
    };
  }, [userId, lessonId]);

  const saveProgress = React.useCallback(
    async (percent: number, timeSpent = 0) => {
      if (!userId || !courseId || !lessonId) return null;
      setSaving(true);
      try {
        const result = await updateProgress(
          { userId, courseId, lessonId, percent, timeSpent },
          { accessToken }
        );
        setLocalProgress(result.progress);
        return { progress: result.progress, queued: result.queued };
      } finally {
        setSaving(false);
      }
    },
    [userId, courseId, lessonId, accessToken]
  );

  return { localProgress, saving, saveProgress };
}
