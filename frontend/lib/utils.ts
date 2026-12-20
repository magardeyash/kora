import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { getOfflineDb } from "@/lib/offline-db";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number | string): string {
  const numeric = typeof price === "string" ? Number(price) : price;
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return "Free";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(numeric);
}

export function isFreePrice(price: number | string): boolean {
  const numeric = typeof price === "string" ? Number(price) : price;
  return !Number.isFinite(numeric) || numeric <= 0;
}

export function clearKoraClientData(): void {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("kora_")) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore storage errors in restricted contexts
  }
  if ("caches" in window) {
    caches.delete("kora-api-v1").catch(() => {});
  }
  const db = getOfflineDb();
  if (db) {
    void Promise.allSettled([
      db.courses.clear(),
      db.lessons.clear(),
      db.quizzes.clear(),
      db.studentProgress.clear(),
      db.quizAttempts.clear(),
      db.forumPosts.clear(),
      db.forumReplies.clear(),
      db.aiTutorCache.clear(),
      db.pendingSync.clear(),
    ]);
  } else if ("indexedDB" in window) {
    try {
      window.indexedDB.deleteDatabase("KoraOffline");
    } catch {
      // Ignore indexedDB cleanup errors
    }
  }
}
