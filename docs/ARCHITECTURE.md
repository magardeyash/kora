# Kora Architecture

> Built for low bandwidth. Designed for deep focus.

## High-Level Runtime Split

```mermaid
flowchart LR
  Browser["Browser / PWA<br/>(Next.js UI, Dexie, Service Worker)"]
  Next["kora-web (:3000)<br/>Next.js 16 App Router<br/>NextAuth, proxy.ts, Cloudinary signing"]
  Spring["kora-backend (:8080)<br/>Spring Boot 3.4, Security, JPA, Flyway"]
  PG[("PostgreSQL<br/>(Neon / Local)")]
  Redis[("Upstash Redis<br/>(optional public cache)")]
  Cloud["Cloudinary<br/>(kora/videos)"]
  AI["AI Chain<br/>1. Gemini REST<br/>2. Groq (OpenAI-compat)<br/>3. Local deterministic"]

  Browser -->|SSR / UI / /api/auth/*| Next
  Browser -->|GET/POST /api/*| Next
  Next -->|beforeFiles rewrite + Bearer JWT| Spring
  Next -->|optional read cache| Redis
  Next -->|signed upload params| Cloud
  Spring -->|Flyway + Hibernate validate| PG
  Spring -->|server-side AI calls only| AI
```

## Responsibilities

- **`backend/` (`com.kora:kora-backend`)**: Sole API and database layer. Owns Flyway migrations, JPA entities, Spring Security stateless JWT auth, business rules, gamification transactions, server-side quiz grading, forum/announcements, and the AI provider fallback chain.
- **`frontend/` (`kora-web`)**: Owns UI, SSR/RSC, NextAuth v4 (JWT strategy), `proxy.ts` request interception/header forwarding, Cloudinary signed upload endpoint (`/api/upload/video-signature`), hand-written service worker (`public/sw.js`), and Dexie 4 offline database (`KoraOffline`).
- **Offline Sync Policy & Flow**:
  - **Storage**: Dexie 4 IndexedDB (`KoraOffline`, SSR-safe) with 9 tables: `courses`, `lessons`, `quizzes`, `studentProgress`, `quizAttempts`, `forumPosts`, `forumReplies`, `aiTutorCache`, and `pendingSync`. All boolean-like flags (`synced`, `completed`, `isDownloaded`, `isProvisional`) are stored as `0 | 1` and never indexed as booleans.
  - **Service Worker Caches** (`public/sw.js`, hand-written without Workbox):
    - `kora-static-v1`: Static assets (stale-while-revalidate).
    - `kora-api-v1`: Safe `GET /api/*` reads (network-first with cache fallback). Never caches `/api/auth/*` or non-GET requests.
    - `kora-media-v1`: Explicitly downloaded course media (uploaded videos).
    - Navigation requests use network-first with `/offline` fallback.
  - **Write & Replay Flow**:
    1. Mutations (`updateProgress`, `submitQuiz`, `createForumPost`) always persist locally first with a client-generated UUID (`idempotencyKey`).
    2. When online, the request goes immediately to the Spring Boot API with the `idempotencyKey` header; on success, local records are marked `synced: 1`.
    3. When offline or on network failure, the mutation is queued in `pendingSync` (FIFO by `id`).
    4. `syncPendingData()` is **single-flight** and triggers automatically on `online`, service worker `TRIGGER_SYNC` messages, and app start.
    5. Failed items increment `retryCount`; after **5 failures**, retries stop for that item and a toast notifies the user.
  - **Conflict Policy**:
    - **Progress**: max-wins (`percent = max(existing, input)`). Lesson progress never regresses, and `idempotencyKey` prevents double XP awards on replay.
    - **Quiz attempts**: saved locally with `isProvisional: 1` and a provisional score; on replay, the server grades authoritatively and replaces the provisional flag with the server score.
    - **Forum posts**: deduped locally and in `pendingSync` on `(title, userId, courseId)` (normalized lowercase title), with `idempotencyKey` keeping duplicate replays safe.
  - **Logout Hygiene**: `clearKoraClientData()` deletes `kora-api-v1`, clears all `KoraOffline` tables, and removes every `kora_*` localStorage key so shared devices never leak previous users' data.
