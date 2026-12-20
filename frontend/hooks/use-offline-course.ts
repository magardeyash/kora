"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  clearCourse,
  downloadCourse,
  subscribeOfflineEvents,
  verifyCourseDownload,
  type CourseDownloadVerification,
} from "@/lib/offline-manager";

export interface UseOfflineCourseReturn {
  isDownloaded: boolean;
  checking: boolean;
  downloading: boolean;
  removing: boolean;
  verification: CourseDownloadVerification | null;
  download: () => Promise<void>;
  remove: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useOfflineCourse(courseId?: string): UseOfflineCourseReturn {
  const { data: session } = useSession();
  const accessToken = session?.accessToken;
  const [verification, setVerification] = React.useState<CourseDownloadVerification | null>(null);
  const [checking, setChecking] = React.useState(Boolean(courseId));
  const [downloading, setDownloading] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);

  const refresh = React.useCallback(async () => {
    if (!courseId) {
      setVerification(null);
      setChecking(false);
      return;
    }
    try {
      const result = await verifyCourseDownload(courseId);
      setVerification(result);
    } catch {
      setVerification(null);
    } finally {
      setChecking(false);
    }
  }, [courseId]);

  React.useEffect(() => {
    let active = true;
    const load = () => {
      if (!courseId) {
        queueMicrotask(() => {
          if (!active) return;
          setVerification(null);
          setChecking(false);
        });
        return;
      }
      verifyCourseDownload(courseId)
        .then((result) => {
          if (active) setVerification(result);
        })
        .catch(() => {
          if (active) setVerification(null);
        })
        .finally(() => {
          if (active) setChecking(false);
        });
    };
    load();
    const unsub = subscribeOfflineEvents(load);
    return () => {
      active = false;
      unsub();
    };
  }, [courseId]);

  const download = React.useCallback(async () => {
    if (!courseId) return;
    setDownloading(true);
    try {
      const result = await downloadCourse(courseId, { accessToken });
      await refresh();
      toast.success(
        `Saved offline (${result.lessonCount} lesson${result.lessonCount === 1 ? "" : "s"}${
          result.quizCount > 0 ? `, ${result.quizCount} quiz${result.quizCount === 1 ? "" : "zes"}` : ""
        }).`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not download course for offline use.");
    } finally {
      setDownloading(false);
    }
  }, [courseId, accessToken, refresh]);

  const remove = React.useCallback(async () => {
    if (!courseId) return;
    setRemoving(true);
    try {
      await clearCourse(courseId);
      await refresh();
      toast.success("Removed offline copy.");
    } catch {
      toast.error("Could not remove offline course data.");
    } finally {
      setRemoving(false);
    }
  }, [courseId, refresh]);

  return {
    isDownloaded: Boolean(verification?.isDownloaded),
    checking,
    downloading,
    removing,
    verification,
    download,
    remove,
    refresh,
  };
}
