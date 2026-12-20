import Dexie, { type EntityTable } from "dexie";

export type OfflineFlag = 0 | 1;

export interface OfflineCourse {
  id: string;
  title: string;
  description: string;
  price: number;
  status: "draft" | "published" | "archived";
  category: string;
  level: "beginner" | "intermediate" | "advanced";
  instructorId: string;
  instructorName: string;
  instructorImage?: string | null;
  lessonCount: number;
  enrollmentCount: number;
  isDownloaded: OfflineFlag;
  downloadedAt: string;
  updatedAt: string;
}

export interface OfflineLesson {
  id: string;
  courseId: string;
  title: string;
  description: string;
  contentTypes: string[];
  textContent?: string | null;
  externalLinks: string[];
  videoType?: "upload" | "youtube" | null;
  videoUrl?: string | null;
  videoPublicId?: string | null;
  youtubeUrl?: string | null;
  sortOrder: number;
  isDownloaded: OfflineFlag;
  updatedAt: string;
}

export interface OfflineQuiz {
  id: string;
  courseId?: string | null;
  title: string;
  description: string;
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  totalPoints: number;
  questions: Array<{
    id: string;
    question: string;
    options: string[];
    correctAnswer?: number | null;
    explanation?: string | null;
    points: number;
    sortOrder: number;
  }>;
  isDownloaded: OfflineFlag;
  updatedAt: string;
}

export interface OfflineStudentProgress {
  id: string; // `${userId}:${lessonId}`
  userId: string;
  lessonId: string;
  courseId: string;
  percent: number;
  completed: OfflineFlag;
  completedAt?: string | null;
  pointsEarned: number;
  timeSpent: number;
  synced: OfflineFlag;
  updatedAt: string;
}

export interface OfflineQuizAttempt {
  id: string; // client UUID / idempotencyKey
  quizId: string;
  userId: string;
  answers: Record<string, number>;
  provisionalScore: number;
  serverScore?: number | null;
  totalPoints: number;
  timeSpent: number;
  isProvisional: OfflineFlag;
  synced: OfflineFlag;
  createdAt: string;
}

export interface OfflineForumPost {
  id: string; // client UUID or server ID
  dedupeKey: string; // `${userId}::${courseId ?? "global"}::${normalizedTitle}`
  userId: string;
  courseId?: string | null;
  title: string;
  body: string;
  authorName: string;
  synced: OfflineFlag;
  createdAt: string;
  updatedAt: string;
}

export interface OfflineForumReply {
  id: string;
  threadId: string;
  parentReplyId?: string | null;
  userId: string;
  body: string;
  authorName: string;
  synced: OfflineFlag;
  createdAt: string;
}

export interface OfflineAiTutorCache {
  id: string; // hash/key of mode + prompt
  mode: string;
  prompt: string;
  response: string;
  provider: string;
  createdAt: string;
}

export type PendingSyncType = "progress" | "quiz_attempt" | "forum_post";

export interface PendingSyncItem {
  id?: number;
  idempotencyKey: string;
  type: PendingSyncType;
  endpoint: string;
  method: "POST" | "PUT" | "PATCH";
  payload: Record<string, unknown>;
  userId: string;
  dedupeKey?: string;
  retryCount: number;
  lastError?: string | null;
  createdAt: string;
}

export class KoraOfflineDatabase extends Dexie {
  courses!: EntityTable<OfflineCourse, "id">;
  lessons!: EntityTable<OfflineLesson, "id">;
  quizzes!: EntityTable<OfflineQuiz, "id">;
  studentProgress!: EntityTable<OfflineStudentProgress, "id">;
  quizAttempts!: EntityTable<OfflineQuizAttempt, "id">;
  forumPosts!: EntityTable<OfflineForumPost, "id">;
  forumReplies!: EntityTable<OfflineForumReply, "id">;
  aiTutorCache!: EntityTable<OfflineAiTutorCache, "id">;
  pendingSync!: EntityTable<PendingSyncItem, "id">;

  constructor(name = "KoraOffline") {
    super(name);
    // Never index boolean fields — all flags (synced, completed, isDownloaded, isProvisional) are 0 | 1.
    this.version(1).stores({
      courses: "id, status, category, level, isDownloaded, downloadedAt",
      lessons: "id, courseId, sortOrder, isDownloaded",
      quizzes: "id, courseId, topic, difficulty, isDownloaded",
      studentProgress: "id, userId, lessonId, courseId, completed, synced, updatedAt",
      quizAttempts: "id, quizId, userId, isProvisional, synced, createdAt",
      forumPosts: "id, dedupeKey, userId, courseId, synced, createdAt",
      forumReplies: "id, threadId, parentReplyId, userId, synced, createdAt",
      aiTutorCache: "id, mode, createdAt",
      pendingSync: "++id, &idempotencyKey, type, userId, dedupeKey, retryCount, createdAt",
    });
  }
}

let dbInstance: KoraOfflineDatabase | null = null;

/**
 * SSR-safe singleton accessor for KoraOffline IndexedDB.
 * Returns null on the server where window / indexedDB are unavailable.
 */
export function getOfflineDb(): KoraOfflineDatabase | null {
  if (typeof window === "undefined" || typeof window.indexedDB === "undefined") {
    return null;
  }
  if (!dbInstance) {
    dbInstance = new KoraOfflineDatabase("KoraOffline");
  }
  return dbInstance;
}

/**
 * Generate a client-side UUID for idempotency keys and local IDs.
 */
export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback RFC4122-ish UUID v4 generator
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function buildForumDedupeKey(
  userId: string,
  title: string,
  courseId?: string | null
): string {
  const normalizedTitle = title.trim().toLowerCase().replace(/\s+/g, " ");
  return `${userId}::${courseId ?? "global"}::${normalizedTitle}`;
}

export function buildProgressKey(userId: string, lessonId: string): string {
  return `${userId}:${lessonId}`;
}
