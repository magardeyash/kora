import { toast } from "sonner";
import { apiFetch } from "@/lib/api-client";
import {
  buildForumDedupeKey,
  buildProgressKey,
  generateIdempotencyKey,
  getOfflineDb,
  type KoraOfflineDatabase,
  type OfflineCourse,
  type OfflineForumPost,
  type OfflineLesson,
  type OfflineQuiz,
  type OfflineQuizAttempt,
  type OfflineStudentProgress,
  type PendingSyncItem,
} from "@/lib/offline-db";
import type {
  CourseDto,
  LessonDto,
  ProgressResponse,
  QuizDetailDto,
  QuizSummaryDto,
  SubmitQuizAttemptResponse,
  ThreadDto,
} from "@/lib/types";

export const MEDIA_CACHE_NAME = "kora-media-v1";
export const API_CACHE_NAME = "kora-api-v1";
export const MAX_SYNC_RETRIES = 5;

export type SyncStatus = "idle" | "syncing" | "error";

export interface SyncResult {
  synced: number;
  failed: number;
  skipped: number;
  remaining: number;
  alreadyRunning: boolean;
}

export interface OfflineRequestOptions {
  accessToken?: string;
  db?: KoraOfflineDatabase | null;
  fetcher?: typeof apiFetch;
  isOnline?: boolean;
  onErrorToast?: (message: string) => void;
}

export interface CourseDownloadVerification {
  isDownloaded: boolean;
  courseExists: boolean;
  lessonCount: number;
  quizCount: number;
  cachedMediaCount: number;
  downloadedAt: string | null;
}

export interface StorageUsageReport {
  usedBytes: number;
  quotaBytes: number;
  coursesCount: number;
  lessonsCount: number;
  quizzesCount: number;
  pendingCount: number;
}

type OfflineListener = () => void;
const listeners = new Set<OfflineListener>();

let currentSyncStatus: SyncStatus = "idle";
let activeSyncPromise: Promise<SyncResult> | null = null;

function notifyListeners(): void {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Never let a listener break offline processing
    }
  });
}

export function subscribeOfflineEvents(listener: OfflineListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSyncStatus(): SyncStatus {
  return currentSyncStatus;
}

function resolveOnline(override?: boolean): boolean {
  if (typeof override === "boolean") return override;
  if (typeof navigator === "undefined") return true;
  return navigator.onLine;
}

function resolveDb(override?: KoraOfflineDatabase | null): KoraOfflineDatabase | null {
  return override !== undefined ? override : getOfflineDb();
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function toOfflineCourse(course: CourseDto, downloadedAt: string): OfflineCourse {
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    price: course.price,
    status: course.status,
    category: course.category,
    level: course.level,
    instructorId: course.instructor.id,
    instructorName: course.instructor.name,
    instructorImage: course.instructor.image ?? null,
    lessonCount: course.counts.lessons,
    enrollmentCount: course.counts.enrollments,
    isDownloaded: 1,
    downloadedAt,
    updatedAt: course.updatedAt,
  };
}

function toOfflineLesson(lesson: LessonDto): OfflineLesson {
  return {
    id: lesson.id,
    courseId: lesson.courseId,
    title: lesson.title,
    description: lesson.description,
    contentTypes: lesson.contentTypes ?? [],
    textContent: lesson.textContent ?? null,
    externalLinks: lesson.externalLinks ?? [],
    videoType: lesson.videoType ?? null,
    videoUrl: lesson.videoUrl ?? null,
    videoPublicId: lesson.videoPublicId ?? null,
    youtubeUrl: lesson.youtubeUrl ?? null,
    sortOrder: lesson.sortOrder,
    isDownloaded: 1,
    updatedAt: lesson.updatedAt,
  };
}

async function cacheMediaUrls(urls: string[]): Promise<number> {
  if (typeof window === "undefined" || !("caches" in window) || urls.length === 0) {
    return 0;
  }
  let cached = 0;
  try {
    const cache = await window.caches.open(MEDIA_CACHE_NAME);
    for (const url of urls) {
      try {
        const response = await fetch(url, { mode: "cors" });
        if (response.ok) {
          await cache.put(url, response.clone());
          cached += 1;
        }
      } catch {
        // Skip unreachable or CORS-blocked media without failing the whole course download
      }
    }
  } catch {
    // Cache API unavailable
  }
  return cached;
}

export async function getPendingCount(dbOverride?: KoraOfflineDatabase | null): Promise<number> {
  const db = resolveDb(dbOverride);
  if (!db) return 0;
  try {
    return await db.pendingSync.where("retryCount").below(MAX_SYNC_RETRIES).count();
  } catch {
    return 0;
  }
}

export async function downloadCourse(
  courseId: string,
  options: OfflineRequestOptions = {}
): Promise<{ course: OfflineCourse; lessonCount: number; quizCount: number; cachedMediaCount: number }> {
  const db = resolveDb(options.db);
  if (!db) {
    throw new Error("Offline storage is not available in this browser.");
  }
  const fetcher = options.fetcher ?? apiFetch;
  const { accessToken } = options;

  const [course, lessons] = await Promise.all([
    fetcher<CourseDto>(`/api/courses/${courseId}`, { accessToken, skipAuthRedirect: true }),
    fetcher<LessonDto[]>(`/api/lessons?courseId=${courseId}`, { accessToken, skipAuthRedirect: true }),
  ]);

  const now = new Date().toISOString();
  const offlineCourse = toOfflineCourse(course, now);
  const offlineLessons = lessons.map(toOfflineLesson);

  // Fetch linked public quizzes (matching course category or title words)
  const offlineQuizzes: OfflineQuiz[] = [];
  try {
    const publicQuizzes = await fetcher<QuizSummaryDto[]>("/api/quiz/public", {
      accessToken,
      skipAuthRedirect: true,
    });
    const categoryLower = course.category.toLowerCase();
    const titleLower = course.title.toLowerCase();
    const matching = publicQuizzes.filter((q) => {
      const topicLower = q.topic.toLowerCase();
      return (
        topicLower.includes(categoryLower) ||
        categoryLower.includes(topicLower) ||
        titleLower.includes(topicLower)
      );
    });

    for (const summary of matching.slice(0, 5)) {
      try {
        const detail = await fetcher<QuizDetailDto>(`/api/quiz/${summary.id}`, {
          accessToken,
          skipAuthRedirect: true,
        });
        offlineQuizzes.push({
          id: detail.id,
          courseId,
          title: detail.title,
          description: detail.description,
          topic: detail.topic,
          difficulty: detail.difficulty,
          totalPoints: detail.totalPoints,
          questions: detail.questions,
          isDownloaded: 1,
          updatedAt: detail.updatedAt,
        });
      } catch {
        // Ignore individual quiz fetch errors
      }
    }
  } catch {
    // Public quiz list unavailable — continue saving course + lessons
  }

  await db.transaction("rw", db.courses, db.lessons, db.quizzes, async () => {
    await db.courses.put(offlineCourse);
    await db.lessons.where("courseId").equals(courseId).delete();
    if (offlineLessons.length > 0) {
      await db.lessons.bulkPut(offlineLessons);
    }
    if (offlineQuizzes.length > 0) {
      await db.quizzes.bulkPut(offlineQuizzes);
    }
  });

  const mediaUrls = offlineLessons
    .filter((l) => l.videoType === "upload" && Boolean(l.videoUrl))
    .map((l) => l.videoUrl as string);
  const cachedMediaCount = await cacheMediaUrls(mediaUrls);

  notifyListeners();
  return {
    course: offlineCourse,
    lessonCount: offlineLessons.length,
    quizCount: offlineQuizzes.length,
    cachedMediaCount,
  };
}

export async function verifyCourseDownload(
  courseId: string,
  dbOverride?: KoraOfflineDatabase | null
): Promise<CourseDownloadVerification> {
  const db = resolveDb(dbOverride);
  if (!db) {
    return {
      isDownloaded: false,
      courseExists: false,
      lessonCount: 0,
      quizCount: 0,
      cachedMediaCount: 0,
      downloadedAt: null,
    };
  }

  const [course, lessons, quizCount] = await Promise.all([
    db.courses.get(courseId),
    db.lessons.where("courseId").equals(courseId).toArray(),
    db.quizzes.where("courseId").equals(courseId).count(),
  ]);

  let cachedMediaCount = 0;
  if (typeof window !== "undefined" && "caches" in window) {
    try {
      const cache = await window.caches.open(MEDIA_CACHE_NAME);
      const mediaUrls = lessons
        .filter((l) => l.videoType === "upload" && Boolean(l.videoUrl))
        .map((l) => l.videoUrl as string);
      for (const url of mediaUrls) {
        const match = await cache.match(url);
        if (match) cachedMediaCount += 1;
      }
    } catch {
      // Ignore cache lookup errors
    }
  }

  return {
    isDownloaded: Boolean(course && course.isDownloaded === 1),
    courseExists: Boolean(course),
    lessonCount: lessons.length,
    quizCount,
    cachedMediaCount,
    downloadedAt: course?.downloadedAt ?? null,
  };
}

export async function clearCourse(
  courseId: string,
  dbOverride?: KoraOfflineDatabase | null
): Promise<void> {
  const db = resolveDb(dbOverride);
  if (!db) return;

  const lessons = await db.lessons.where("courseId").equals(courseId).toArray();
  const mediaUrls = lessons
    .filter((l) => l.videoType === "upload" && Boolean(l.videoUrl))
    .map((l) => l.videoUrl as string);

  if (typeof window !== "undefined" && "caches" in window && mediaUrls.length > 0) {
    try {
      const cache = await window.caches.open(MEDIA_CACHE_NAME);
      await Promise.all(mediaUrls.map((url) => cache.delete(url)));
    } catch {
      // Ignore cache deletion errors
    }
  }

  await db.transaction("rw", db.courses, db.lessons, db.quizzes, async () => {
    await db.courses.delete(courseId);
    await db.lessons.where("courseId").equals(courseId).delete();
    await db.quizzes.where("courseId").equals(courseId).delete();
  });

  notifyListeners();
}

export async function clearAll(dbOverride?: KoraOfflineDatabase | null): Promise<void> {
  const db = resolveDb(dbOverride);
  if (!db) return;

  await db.transaction(
    "rw",
    [
      db.courses,
      db.lessons,
      db.quizzes,
      db.studentProgress,
      db.quizAttempts,
      db.forumPosts,
      db.forumReplies,
      db.aiTutorCache,
      db.pendingSync,
    ],
    async () => {
      await Promise.all([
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
    }
  );

  notifyListeners();
}

export async function getStorageUsage(
  dbOverride?: KoraOfflineDatabase | null
): Promise<StorageUsageReport> {
  const db = resolveDb(dbOverride);
  let usedBytes = 0;
  let quotaBytes = 0;

  if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      usedBytes = estimate.usage ?? 0;
      quotaBytes = estimate.quota ?? 0;
    } catch {
      // Estimate API unsupported
    }
  }

  if (!db) {
    return {
      usedBytes,
      quotaBytes,
      coursesCount: 0,
      lessonsCount: 0,
      quizzesCount: 0,
      pendingCount: 0,
    };
  }

  const [coursesCount, lessonsCount, quizzesCount, pendingCount] = await Promise.all([
    db.courses.count(),
    db.lessons.count(),
    db.quizzes.count(),
    db.pendingSync.count(),
  ]);

  return { usedBytes, quotaBytes, coursesCount, lessonsCount, quizzesCount, pendingCount };
}

async function enqueueSyncItem(
  db: KoraOfflineDatabase,
  item: Omit<PendingSyncItem, "id" | "retryCount" | "lastError" | "createdAt">
): Promise<PendingSyncItem> {
  // Forum post dedupe guard at queue level
  if (item.type === "forum_post" && item.dedupeKey) {
    const existing = await db.pendingSync.where("dedupeKey").equals(item.dedupeKey).first();
    if (existing) {
      return existing;
    }
  }

  const entry: PendingSyncItem = {
    ...item,
    retryCount: 0,
    lastError: null,
    createdAt: new Date().toISOString(),
  };
  const id = await db.pendingSync.add(entry);
  notifyListeners();
  return { ...entry, id };
}

export interface UpdateProgressInput {
  userId: string;
  lessonId: string;
  courseId: string;
  percent: number;
  timeSpent?: number;
}

/**
 * Offline-first progress update with max-wins conflict resolution.
 * Always writes locally first; sends immediately if online, otherwise queues in pendingSync.
 */
export async function updateProgress(
  input: UpdateProgressInput,
  options: OfflineRequestOptions = {}
): Promise<{ progress: OfflineStudentProgress; queued: boolean; idempotencyKey: string }> {
  const db = resolveDb(options.db);
  const fetcher = options.fetcher ?? apiFetch;
  const idempotencyKey = generateIdempotencyKey();
  const key = buildProgressKey(input.userId, input.lessonId);
  const now = new Date().toISOString();
  const requestedPercent = clampPercent(input.percent);
  const addedTime = Math.max(0, Math.round(input.timeSpent ?? 0));

  let existing: OfflineStudentProgress | undefined;
  if (db) {
    existing = await db.studentProgress.get(key);
  }

  // Max-wins conflict policy: never regress lesson progress
  const mergedPercent = Math.max(existing?.percent ?? 0, requestedPercent);
  const mergedTimeSpent = (existing?.timeSpent ?? 0) + addedTime;
  const completed: 0 | 1 = mergedPercent >= 100 ? 1 : 0;

  let localRecord: OfflineStudentProgress = {
    id: key,
    userId: input.userId,
    lessonId: input.lessonId,
    courseId: input.courseId,
    percent: mergedPercent,
    completed,
    completedAt: completed === 1 ? existing?.completedAt ?? now : null,
    pointsEarned: existing?.pointsEarned ?? 0,
    timeSpent: mergedTimeSpent,
    synced: 0,
    updatedAt: now,
  };

  if (db) {
    await db.studentProgress.put(localRecord);
  }

  const payload = {
    lessonId: input.lessonId,
    percent: mergedPercent,
    timeSpent: addedTime,
  };

  if (resolveOnline(options.isOnline)) {
    try {
      const response = await fetcher<ProgressResponse>("/api/progress", {
        method: "POST",
        accessToken: options.accessToken,
        headers: { idempotencyKey },
        body: JSON.stringify(payload),
      });
      localRecord = {
        ...localRecord,
        percent: Math.max(localRecord.percent, response.progress.percent),
        completed: response.progress.percent >= 100 ? 1 : 0,
        completedAt: response.progress.completedAt ?? localRecord.completedAt,
        pointsEarned: response.pointsEarned ?? localRecord.pointsEarned,
        timeSpent: response.progress.timeSpent,
        synced: 1,
        updatedAt: response.progress.updatedAt,
      };
      if (db) {
        await db.studentProgress.put(localRecord);
      }
      notifyListeners();
      return { progress: localRecord, queued: false, idempotencyKey };
    } catch {
      // Fall through to queue on network failure
    }
  }

  if (db) {
    await enqueueSyncItem(db, {
      idempotencyKey,
      type: "progress",
      endpoint: "/api/progress",
      method: "POST",
      payload,
      userId: input.userId,
    });
  }

  return { progress: localRecord, queued: true, idempotencyKey };
}

export interface SubmitQuizInput {
  userId: string;
  quizId: string;
  answers: Record<string, number>;
  provisionalScore: number;
  totalPoints: number;
  timeSpent: number;
}

/**
 * Offline-first quiz submission.
 * Local score is stored as provisional until the server authoritatively grades on replay.
 */
export async function submitQuiz(
  input: SubmitQuizInput,
  options: OfflineRequestOptions = {}
): Promise<{ attempt: OfflineQuizAttempt; queued: boolean; idempotencyKey: string }> {
  const db = resolveDb(options.db);
  const fetcher = options.fetcher ?? apiFetch;
  const idempotencyKey = generateIdempotencyKey();
  const now = new Date().toISOString();

  let localAttempt: OfflineQuizAttempt = {
    id: idempotencyKey,
    quizId: input.quizId,
    userId: input.userId,
    answers: input.answers,
    provisionalScore: input.provisionalScore,
    serverScore: null,
    totalPoints: input.totalPoints,
    timeSpent: input.timeSpent,
    isProvisional: 1,
    synced: 0,
    createdAt: now,
  };

  if (db) {
    await db.quizAttempts.put(localAttempt);
  }

  const endpoint = `/api/quiz/${input.quizId}/attempt`;
  const payload = {
    answers: input.answers,
    timeSpent: input.timeSpent,
  };

  if (resolveOnline(options.isOnline)) {
    try {
      const response = await fetcher<SubmitQuizAttemptResponse>(endpoint, {
        method: "POST",
        accessToken: options.accessToken,
        headers: { idempotencyKey },
        body: JSON.stringify(payload),
      });
      localAttempt = {
        ...localAttempt,
        serverScore: response.attempt.score,
        totalPoints: response.attempt.totalPoints,
        isProvisional: 0,
        synced: 1,
      };
      if (db) {
        await db.quizAttempts.put(localAttempt);
      }
      notifyListeners();
      return { attempt: localAttempt, queued: false, idempotencyKey };
    } catch {
      // Fall through to queue on network failure
    }
  }

  if (db) {
    await enqueueSyncItem(db, {
      idempotencyKey,
      type: "quiz_attempt",
      endpoint,
      method: "POST",
      payload,
      userId: input.userId,
    });
  }

  return { attempt: localAttempt, queued: true, idempotencyKey };
}

export interface CreateForumPostInput {
  userId: string;
  authorName: string;
  title: string;
  body: string;
  courseId?: string | null;
}

/**
 * Offline-first forum post creation with dedupe on (title, userId, courseId).
 */
export async function createForumPost(
  input: CreateForumPostInput,
  options: OfflineRequestOptions = {}
): Promise<{ post: OfflineForumPost; queued: boolean; deduplicated: boolean; idempotencyKey: string }> {
  const db = resolveDb(options.db);
  const fetcher = options.fetcher ?? apiFetch;
  const dedupeKey = buildForumDedupeKey(input.userId, input.title, input.courseId);

  if (db) {
    const existing = await db.forumPosts.where("dedupeKey").equals(dedupeKey).first();
    if (existing) {
      return {
        post: existing,
        queued: existing.synced === 0,
        deduplicated: true,
        idempotencyKey: existing.id,
      };
    }
  }

  const idempotencyKey = generateIdempotencyKey();
  const now = new Date().toISOString();

  let localPost: OfflineForumPost = {
    id: idempotencyKey,
    dedupeKey,
    userId: input.userId,
    courseId: input.courseId ?? null,
    title: input.title.trim(),
    body: input.body.trim(),
    authorName: input.authorName,
    synced: 0,
    createdAt: now,
    updatedAt: now,
  };

  if (db) {
    await db.forumPosts.put(localPost);
  }

  const payload: Record<string, unknown> = {
    title: localPost.title,
    body: localPost.body,
  };
  if (localPost.courseId) {
    payload.courseId = localPost.courseId;
  }

  if (resolveOnline(options.isOnline)) {
    try {
      const created = await fetcher<ThreadDto>("/api/forum/threads", {
        method: "POST",
        accessToken: options.accessToken,
        headers: { idempotencyKey },
        body: JSON.stringify(payload),
      });
      localPost = {
        ...localPost,
        id: created.id,
        synced: 1,
        updatedAt: created.updatedAt,
      };
      if (db) {
        await db.transaction("rw", db.forumPosts, async () => {
          await db.forumPosts.delete(idempotencyKey);
          await db.forumPosts.put(localPost);
        });
      }
      notifyListeners();
      return { post: localPost, queued: false, deduplicated: false, idempotencyKey };
    } catch {
      // Fall through to queue
    }
  }

  if (db) {
    await enqueueSyncItem(db, {
      idempotencyKey,
      type: "forum_post",
      endpoint: "/api/forum/threads",
      method: "POST",
      payload,
      userId: input.userId,
      dedupeKey,
    });
  }

  return { post: localPost, queued: true, deduplicated: false, idempotencyKey };
}

/**
 * Single-flight replay of pendingSync items in FIFO order.
 * Stops retrying an item after MAX_SYNC_RETRIES (5) failures and notifies with a toast.
 */
export async function syncPendingData(options: OfflineRequestOptions = {}): Promise<SyncResult> {
  if (activeSyncPromise) {
    return {
      synced: 0,
      failed: 0,
      skipped: 0,
      remaining: await getPendingCount(options.db),
      alreadyRunning: true,
    };
  }

  const db = resolveDb(options.db);
  if (!db || !resolveOnline(options.isOnline)) {
    return {
      synced: 0,
      failed: 0,
      skipped: 0,
      remaining: await getPendingCount(options.db),
      alreadyRunning: false,
    };
  }

  const fetcher = options.fetcher ?? apiFetch;
  const notifyError =
    options.onErrorToast ??
    ((message: string) => {
      if (typeof window !== "undefined") {
        toast.error(message);
      }
    });

  activeSyncPromise = (async (): Promise<SyncResult> => {
    currentSyncStatus = "syncing";
    notifyListeners();

    let synced = 0;
    let failed = 0;
    let skipped = 0;

    try {
      const items = await db.pendingSync.orderBy("id").toArray();

      for (const item of items) {
        if (item.retryCount >= MAX_SYNC_RETRIES) {
          skipped += 1;
          continue;
        }

        try {
          const response = await fetcher<unknown>(item.endpoint, {
            method: item.method,
            accessToken: options.accessToken,
            headers: { idempotencyKey: item.idempotencyKey },
            body: JSON.stringify(item.payload),
          });

          // Update corresponding local record with authoritative server state
          if (item.type === "progress") {
            const lessonId = String(item.payload.lessonId ?? "");
            if (lessonId) {
              const key = buildProgressKey(item.userId, lessonId);
              const existing = await db.studentProgress.get(key);
              const res = response as ProgressResponse | undefined;
              if (existing) {
                const serverPercent = res?.progress?.percent ?? existing.percent;
                const finalPercent = Math.max(existing.percent, serverPercent);
                await db.studentProgress.put({
                  ...existing,
                  percent: finalPercent,
                  completed: finalPercent >= 100 ? 1 : 0,
                  completedAt: res?.progress?.completedAt ?? existing.completedAt,
                  pointsEarned: res?.pointsEarned ?? existing.pointsEarned,
                  timeSpent: res?.progress?.timeSpent ?? existing.timeSpent,
                  synced: 1,
                });
              }
            }
          } else if (item.type === "quiz_attempt") {
            const existing = await db.quizAttempts.get(item.idempotencyKey);
            const res = response as SubmitQuizAttemptResponse | undefined;
            if (existing) {
              await db.quizAttempts.put({
                ...existing,
                serverScore: res?.attempt?.score ?? existing.serverScore,
                totalPoints: res?.attempt?.totalPoints ?? existing.totalPoints,
                isProvisional: 0,
                synced: 1,
              });
            }
          } else if (item.type === "forum_post" && item.dedupeKey) {
            const existing = await db.forumPosts.where("dedupeKey").equals(item.dedupeKey).first();
            const res = response as ThreadDto | undefined;
            if (existing) {
              await db.forumPosts.put({
                ...existing,
                id: res?.id ?? existing.id,
                synced: 1,
                updatedAt: res?.updatedAt ?? existing.updatedAt,
              });
              if (res?.id && res.id !== existing.id) {
                await db.forumPosts.delete(existing.id);
              }
            }
          }

          if (item.id !== undefined) {
            await db.pendingSync.delete(item.id);
          }
          synced += 1;
        } catch (err) {
          failed += 1;
          const nextRetries = item.retryCount + 1;
          const lastError = err instanceof Error ? err.message : "Sync failed";
          if (item.id !== undefined) {
            await db.pendingSync.update(item.id, {
              retryCount: nextRetries,
              lastError,
            });
          }
          if (nextRetries >= MAX_SYNC_RETRIES) {
            notifyError(
              `Stopped retrying an offline ${item.type.replace("_", " ")} after ${MAX_SYNC_RETRIES} failures.`
            );
          }
        }
      }

      currentSyncStatus = failed > 0 ? "error" : "idle";
      return {
        synced,
        failed,
        skipped,
        remaining: await getPendingCount(db),
        alreadyRunning: false,
      };
    } finally {
      activeSyncPromise = null;
      notifyListeners();
    }
  })();

  return activeSyncPromise;
}
