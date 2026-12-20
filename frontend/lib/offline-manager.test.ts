import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KoraOfflineDatabase } from "@/lib/offline-db";
import {
  clearAll,
  clearCourse,
  createForumPost,
  downloadCourse,
  getPendingCount,
  MAX_SYNC_RETRIES,
  submitQuiz,
  syncPendingData,
  updateProgress,
  verifyCourseDownload,
} from "@/lib/offline-manager";
import type { apiFetch } from "@/lib/api-client";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function makeTestDb(name: string): KoraOfflineDatabase {
  return new KoraOfflineDatabase(name);
}

describe("offline-manager", () => {
  let db: KoraOfflineDatabase;

  beforeEach(() => {
    db = makeTestDb(`kora-test-${crypto.randomUUID()}`);
  });

  afterEach(async () => {
    await db.delete();
  });

  it("enqueues progress offline with a UUID idempotencyKey and enforces max-wins", async () => {
    const first = await updateProgress(
      { userId: "u1", courseId: "c1", lessonId: "l1", percent: 70, timeSpent: 30 },
      { db, isOnline: false }
    );
    expect(first.queued).toBe(true);
    expect(first.idempotencyKey).toMatch(UUID_REGEX);
    expect(first.progress.percent).toBe(70);
    expect(first.progress.completed).toBe(0);
    expect(first.progress.synced).toBe(0);

    // Lower incoming percent must NOT regress progress (max-wins)
    const second = await updateProgress(
      { userId: "u1", courseId: "c1", lessonId: "l1", percent: 40, timeSpent: 15 },
      { db, isOnline: false }
    );
    expect(second.progress.percent).toBe(70);
    expect(second.progress.timeSpent).toBe(45);
    expect(await getPendingCount(db)).toBe(2);

    // Reaching 100 marks completed flag as 1 (number, not boolean)
    const third = await updateProgress(
      { userId: "u1", courseId: "c1", lessonId: "l1", percent: 100, timeSpent: 10 },
      { db, isOnline: false }
    );
    expect(third.progress.percent).toBe(100);
    expect(third.progress.completed).toBe(1);
    expect(third.progress.completedAt).toBeTruthy();
  });

  it("dedupes forum posts on (title, userId, courseId) locally and in pendingSync", async () => {
    const first = await createForumPost(
      {
        userId: "u1",
        authorName: "Alex",
        courseId: "c1",
        title: "Offline   Sync Question",
        body: "How does replay work?",
      },
      { db, isOnline: false }
    );
    expect(first.deduplicated).toBe(false);
    expect(first.queued).toBe(true);

    // Same user, same course, normalized same title -> deduplicated
    const dup = await createForumPost(
      {
        userId: "u1",
        authorName: "Alex",
        courseId: "c1",
        title: "offline sync question",
        body: "Duplicate body",
      },
      { db, isOnline: false }
    );
    expect(dup.deduplicated).toBe(true);
    expect(dup.post.id).toBe(first.post.id);
    expect(await db.forumPosts.count()).toBe(1);
    expect(await db.pendingSync.count()).toBe(1);

    // Different course -> allowed
    const otherCourse = await createForumPost(
      {
        userId: "u1",
        authorName: "Alex",
        courseId: "c2",
        title: "offline sync question",
        body: "Different course context",
      },
      { db, isOnline: false }
    );
    expect(otherCourse.deduplicated).toBe(false);
    expect(await db.forumPosts.count()).toBe(2);
    expect(await db.pendingSync.count()).toBe(2);
  });

  it("stores quiz attempts as provisional offline and upgrades to server score on sync", async () => {
    const submitted = await submitQuiz(
      {
        userId: "u1",
        quizId: "q1",
        answers: { question1: 2 },
        provisionalScore: 5,
        totalPoints: 10,
        timeSpent: 45,
      },
      { db, isOnline: false }
    );
    expect(submitted.queued).toBe(true);
    expect(submitted.attempt.isProvisional).toBe(1);
    expect(submitted.attempt.provisionalScore).toBe(5);
    expect(submitted.attempt.serverScore).toBeNull();

    const receivedHeaders: Array<Record<string, string>> = [];
    const mockFetcher = vi.fn(async (_path: string, opts?: RequestInit) => {
      const h = new Headers(opts?.headers);
      receivedHeaders.push({ idempotencyKey: h.get("idempotencyKey") ?? "" });
      return {
        attempt: { score: 10, totalPoints: 10 },
      };
    }) as unknown as typeof apiFetch;

    const result = await syncPendingData({ db, isOnline: true, fetcher: mockFetcher });
    expect(result.synced).toBe(1);
    expect(result.remaining).toBe(0);
    expect(receivedHeaders[0].idempotencyKey).toBe(submitted.idempotencyKey);

    const updated = await db.quizAttempts.get(submitted.idempotencyKey);
    expect(updated?.isProvisional).toBe(0);
    expect(updated?.synced).toBe(1);
    expect(updated?.serverScore).toBe(10);
  });

  it("replays pendingSync in FIFO order and deletes succeeded items", async () => {
    await updateProgress(
      { userId: "u1", courseId: "c1", lessonId: "l1", percent: 50, timeSpent: 10 },
      { db, isOnline: false }
    );
    await createForumPost(
      { userId: "u1", authorName: "Alex", courseId: "c1", title: "Hello", body: "World" },
      { db, isOnline: false }
    );

    const order: string[] = [];
    const mockFetcher = vi.fn(async (path: string) => {
      order.push(path);
      if (path === "/api/progress") {
        return {
          progress: { percent: 50, timeSpent: 10, updatedAt: new Date().toISOString() },
          pointsEarned: 0,
        };
      }
      return { id: "server-thread-1", updatedAt: new Date().toISOString() };
    }) as unknown as typeof apiFetch;

    const res = await syncPendingData({ db, isOnline: true, fetcher: mockFetcher });
    expect(res.synced).toBe(2);
    expect(res.failed).toBe(0);
    expect(order).toEqual(["/api/progress", "/api/forum/threads"]);
    expect(await db.pendingSync.count()).toBe(0);
  });

  it("enforces single-flight sync so concurrent triggers do not double-replay", async () => {
    await updateProgress(
      { userId: "u1", courseId: "c1", lessonId: "l1", percent: 30, timeSpent: 5 },
      { db, isOnline: false }
    );

    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const mockFetcher = vi.fn(async () => {
      await gate;
      return {
        progress: { percent: 30, timeSpent: 5, updatedAt: new Date().toISOString() },
        pointsEarned: 0,
      };
    }) as unknown as typeof apiFetch;

    const p1 = syncPendingData({ db, isOnline: true, fetcher: mockFetcher });
    const p2 = syncPendingData({ db, isOnline: true, fetcher: mockFetcher });

    const secondResult = await p2;
    expect(secondResult.alreadyRunning).toBe(true);

    release();
    const firstResult = await p1;
    expect(firstResult.alreadyRunning).toBe(false);
    expect(firstResult.synced).toBe(1);
    expect(mockFetcher).toHaveBeenCalledTimes(1);
  });

  it("stops retrying after 5 failures and triggers an error toast", async () => {
    await updateProgress(
      { userId: "u1", courseId: "c1", lessonId: "l1", percent: 25, timeSpent: 5 },
      { db, isOnline: false }
    );

    const mockFetcher = vi.fn(async () => {
      throw new Error("Network down");
    }) as unknown as typeof apiFetch;
    const onErrorToast = vi.fn();

    for (let i = 0; i < MAX_SYNC_RETRIES; i++) {
      await syncPendingData({ db, isOnline: true, fetcher: mockFetcher, onErrorToast });
    }

    expect(mockFetcher).toHaveBeenCalledTimes(MAX_SYNC_RETRIES);
    expect(onErrorToast).toHaveBeenCalledTimes(1);

    // 6th run must skip the exhausted item
    const extra = await syncPendingData({ db, isOnline: true, fetcher: mockFetcher, onErrorToast });
    expect(extra.skipped).toBe(1);
    expect(mockFetcher).toHaveBeenCalledTimes(MAX_SYNC_RETRIES);
    expect(await getPendingCount(db)).toBe(0);
  });

  it("downloads, verifies, clears a course, and clears all tables", async () => {
    const mockFetcher = vi.fn(async (path: string) => {
      if (path === "/api/courses/c1") {
        return {
          id: "c1",
          title: "Java Basics",
          description: "Core Java",
          price: 0,
          status: "published",
          category: "Java",
          level: "beginner",
          instructor: { id: "t1", name: "Sarah" },
          counts: { lessons: 1, enrollments: 3 },
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        };
      }
      if (path === "/api/lessons?courseId=c1") {
        return [
          {
            id: "l1",
            courseId: "c1",
            title: "Intro",
            description: "Welcome",
            contentTypes: ["text"],
            textContent: "Notes",
            externalLinks: [],
            sortOrder: 0,
            createdAt: "2026-01-01T00:00:00Z",
            updatedAt: "2026-01-01T00:00:00Z",
          },
        ];
      }
      if (path === "/api/quiz/public") {
        return [];
      }
      throw new Error(`Unexpected path: ${path}`);
    }) as unknown as typeof apiFetch;

    const dl = await downloadCourse("c1", { db, fetcher: mockFetcher });
    expect(dl.lessonCount).toBe(1);

    const verified = await verifyCourseDownload("c1", db);
    expect(verified.isDownloaded).toBe(true);
    expect(verified.lessonCount).toBe(1);

    await clearCourse("c1", db);
    const afterClear = await verifyCourseDownload("c1", db);
    expect(afterClear.isDownloaded).toBe(false);

    await updateProgress(
      { userId: "u1", courseId: "c1", lessonId: "l1", percent: 50, timeSpent: 10 },
      { db, isOnline: false }
    );
    await clearAll(db);
    expect(await db.studentProgress.count()).toBe(0);
    expect(await db.pendingSync.count()).toBe(0);
  });
});
