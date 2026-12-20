"use client";

import * as React from "react";
import { useSession } from "next-auth/react";

const INACTIVITY_LIMIT_MS = 2 * 60 * 1000; // 2 minutes
const HEARTBEAT_INTERVAL_MS = 30 * 1000; // 30 seconds

interface UseLearningTrackerOptions {
  lessonId?: string | null;
  courseId?: string | null;
  enabled?: boolean;
}

export function useLearningTracker({ lessonId, courseId, enabled = true }: UseLearningTrackerOptions) {
  const { data: session } = useSession();
  const [activeSeconds, setActiveSeconds] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);

  const pendingSecondsRef = React.useRef(0);
  const lastInteractionRef = React.useRef(0);
  const lessonIdRef = React.useRef(lessonId);
  const courseIdRef = courseId;
  const courseIdLatestRef = React.useRef(courseId);
  const tokenRef = React.useRef(session?.accessToken);

  React.useEffect(() => {
    lessonIdRef.current = lessonId;
    courseIdLatestRef.current = courseIdIdOrUndef(courseIdRef);
    tokenRef.current = session?.accessToken;
  }, [lessonId, courseIdRef, session?.accessToken]);

  const flushViaFetch = React.useCallback(async () => {
    const secs = pendingSecondsRef.current;
    const lid = lessonIdRef.current;
    const cid = courseIdLatestRef.current;
    const token = tokenRef.current;
    if (secs <= 0 || !lid || !token) return;

    pendingSecondsRef.current = 0;
    try {
      const res = await fetch("/api/learning-time", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ lessonId: lid, courseId: cid ?? null, duration: secs }),
        keepalive: true,
      });
      if (!res.ok) {
        pendingSecondsRef.current += secs;
      }
    } catch {
      pendingSecondsRef.current += secs;
    }
  }, []);

  const flushViaBeacon = React.useCallback(() => {
    const secs = pendingSecondsRef.current;
    const lid = lessonIdRef.current;
    const cid = courseIdLatestRef.current;
    if (secs <= 0 || !lid || typeof navigator === "undefined" || !navigator.sendBeacon) return;

    pendingSecondsRef.current = 0;
    const form = new FormData();
    form.append("lessonId", lid);
    if (cid) form.append("courseId", cid);
    form.append("duration", String(secs));
    navigator.sendBeacon("/api/learning-time", form);
  }, []);

  React.useEffect(() => {
    if (!enabled || !lessonId || !session?.accessToken) {
      return;
    }

    lastInteractionRef.current = Date.now();
    queueMicrotask(() => {
      setActiveSeconds(0);
      setIsPaused(false);
    });

    const markActive = () => {
      lastInteractionRef.current = Date.now();
      setIsPaused(false);
    };

    const events: (keyof WindowEventMap)[] = ["mousemove", "keydown", "scroll", "click", "touchstart"];
    events.forEach((evt) => window.addEventListener(evt, markActive, { passive: true }));

    const tick = window.setInterval(() => {
      if (document.hidden) return;
      const idleMs = Date.now() - lastInteractionRef.current;
      if (idleMs >= INACTIVITY_LIMIT_MS) {
        setIsPaused(true);
        return;
      }
      pendingSecondsRef.current += 1;
      setActiveSeconds((prev) => prev + 1);
    }, 1000);

    const heartbeat = window.setInterval(() => {
      flushViaFetch();
    }, HEARTBEAT_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.hidden) {
        flushViaFetch();
      } else {
        markActive();
      }
    };

    const handleBeforeUnload = () => {
      flushViaBeacon();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.clearInterval(tick);
      window.clearInterval(heartbeat);
      events.forEach((evt) => window.removeEventListener(evt, markActive));
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      flushViaFetch();
    };
  }, [enabled, lessonId, courseId, session?.accessToken, flushViaFetch, flushViaBeacon]);

  return { activeSeconds, isPaused, flush: flushViaFetch };
}

function courseIdIdOrUndef(id?: string | null) {
  return id ?? undefined;
}
