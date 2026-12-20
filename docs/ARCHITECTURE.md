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
- **Offline Sync Policy**:
  - Progress: max-wins (`percent = max(existing, input)`), with client `idempotencyKey` preventing double XP awards.
  - Quiz attempts: provisional local score until replayed; server grades authoritatively on sync.
  - Forum posts: deduped on `(title, userId, courseId)` and protected by `idempotencyKey`.
