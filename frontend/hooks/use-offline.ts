"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import {
  getPendingCount,
  getSyncStatus,
  subscribeOfflineEvents,
  syncPendingData,
  type SyncResult,
  type SyncStatus,
} from "@/lib/offline-manager";

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getOnlineServerSnapshot() {
  return true;
}

export interface UseOfflineReturn {
  isOnline: boolean;
  syncStatus: SyncStatus;
  pendingCount: number;
  triggerSync: () => Promise<SyncResult>;
}

export function useOffline(): UseOfflineReturn {
  const { data: session } = useSession();
  const accessToken = session?.accessToken;
  const isOnline = React.useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getOnlineServerSnapshot
  );
  const [syncStatus, setSyncStatus] = React.useState<SyncStatus>("idle");
  const [pendingCount, setPendingCount] = React.useState(0);

  const triggerSync = React.useCallback(async (): Promise<SyncResult> => {
    const result = await syncPendingData({ accessToken });
    const count = await getPendingCount();
    setSyncStatus(getSyncStatus());
    setPendingCount(count);
    return result;
  }, [accessToken]);

  React.useEffect(() => {
    let active = true;
    const syncState = () => {
      getPendingCount()
        .then((count) => {
          if (!active) return;
          setSyncStatus(getSyncStatus());
          setPendingCount(count);
        })
        .catch(() => {});
    };
    syncState();
    const unsub = subscribeOfflineEvents(syncState);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Sync automatically when coming back online
  React.useEffect(() => {
    if (!isOnline) return;
    let active = true;
    syncPendingData({ accessToken })
      .then(() => getPendingCount())
      .then((count) => {
        if (!active) return;
        setSyncStatus(getSyncStatus());
        setPendingCount(count);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOnline, accessToken]);

  // Listen for service worker TRIGGER_SYNC messages
  React.useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === "TRIGGER_SYNC") {
        void triggerSync();
      }
    };
    navigator.serviceWorker.addEventListener("message", handleMessage);
    return () => {
      navigator.serviceWorker.removeEventListener("message", handleMessage);
    };
  }, [triggerSync]);

  return { isOnline, syncStatus, pendingCount, triggerSync };
}
