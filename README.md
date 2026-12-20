# Kora

> **Built for low bandwidth. Designed for deep focus.**

Kora is an offline-first, AI-assisted learning platform for learners on real-world rural and urban networks. It combines structured courses, server-graded quizzes, peer discussions, announcements, gamification, and an AI tutor with active recall — engineered so learners can download a course, study offline, queue progress/quiz/forum writes in IndexedDB, and sync cleanly when connectivity returns.

[![CI](https://github.com/your-org/kora/actions/workflows/ci.yml/badge.svg)](.github/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser / PWA<br/>(Next.js UI, Dexie 4, Service Worker)"]
  Next["kora-web (:3000)<br/>Next.js 16 App Router<br/>NextAuth v4, proxy.ts"]
  Spring["kora-backend (:8080)<br/>Spring Boot 3.4.13, Security, JPA, Flyway"]
  PG[("PostgreSQL<br/>(Neon / Local)")]
  Cloud["Cloudinary<br/>(kora/videos)"]
  AI["AI Chain<br/>1. Gemini REST<br/>2. Groq (Spring AI)<br/>3. Local deterministic"]

  Browser -->|SSR / UI / /api/auth/*| Next
  Browser -->|GET/POST /api/*| Next
  Next -->|beforeFiles rewrite + Bearer JWT| Spring
  Next -->|signed upload params| Cloud
  Spring -->|Flyway + Hibernate validate| PG
  Spring -->|server-side AI calls only| AI
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the offline sync flow and conflict policy, and [docs/DECISIONS.md](docs/DECISIONS.md) for the full ADR log.

---

## Tech stack

- **Backend (`backend/`)**: Java 17+, Spring Boot 3.4.13, Spring Security 6 (stateless JWT), Spring Data JPA (Hibernate 6 with `ddl-auto=validate`), Flyway, PostgreSQL, Spring AI 1.0.3 (OpenAI-compatible client pointed at Groq), Springdoc OpenAPI 2.8.17, JUnit 5, Mockito, MockMvc.
- **Frontend (`frontend/`)**: Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 (strict), Tailwind CSS v4, shadcn/ui (Radix), NextAuth v4 (JWT strategy), Dexie 4 (`KoraOffline`), hand-written service worker (`public/sw.js`), Recharts, Framer Motion, Sonner, Vitest.

---

## Quick start (under 5 minutes)

### Prerequisites
- Java 17+
- Node.js 20+ and `pnpm` 9+
- PostgreSQL 16 (local or [Neon](https://neon.tech))

### 1. Configure environment variables
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Set `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `JWT_SECRET` (min 32 bytes), and `INTERNAL_API_SECRET` in `backend/.env`.
Set `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `BACKEND_URL=http://localhost:8080`, and the same `INTERNAL_API_SECRET` in `frontend/.env`.

AI keys (`GEMINI_API_KEY`, `GROQ_API_KEY`) are **optional** — when omitted, every AI feature (Tutor, AI Quiz Generation, Active Recall) works out of the box through Kora's deterministic local engine labeled `provider: "local"`.

### 2. Run the backend
```bash
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```
Flyway runs `V1__init.sql` automatically, and `DevDataSeeder` seeds demo accounts and sample data in the `dev` profile only.
Swagger UI: `http://localhost:8080/swagger-ui.html`

### 3. Run the frontend
```bash
cd frontend
pnpm install
pnpm dev
```
Open `http://localhost:3000`.

---

## Demo accounts (`dev` profile)

All seeded accounts use password: `password123`

| Role | Email |
| --- | --- |
| Teacher | `sarah.johnson@kora.study`, `mike.chen@kora.study`, `emma.davis@kora.study` |
| Student | `alex.smith@learner.kora.study`, `maria.garcia@learner.kora.study`, `james.wilson@learner.kora.study`, `lisa.brown@learner.kora.study`, `david.lee@learner.kora.study` |

> **Note:** Course prices are display-only in INR (`₹`). Payment processing is out of scope.

---

## Running tests & checks

```bash
# Backend unit & MockMvc tests
cd backend && ./mvnw test

# Frontend checks
cd frontend
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

---

## Design decisions & trade-offs

Drawn from [docs/DECISIONS.md](docs/DECISIONS.md):

1. **Flyway inside Spring Boot as the single schema owner (no Prisma)** — prevents drift between backend entities and frontend code; Hibernate runs with `ddl-auto=validate`.
2. **Next.js 16 `proxy.ts` for JWT forwarding and route gating** — injects `Authorization: Bearer <accessToken>` on `/api/*` calls; server components and backend services re-verify roles so the proxy is never the sole security boundary.
3. **Database user lookup on every JWT request** — avoids stale roles after onboarding or account deletion at the cost of one indexed primary-key lookup per request.
4. **Hand-written service worker (`public/sw.js`) instead of Workbox** — avoids webpack/Turbopack conflicts and keeps caching rules explicit (`kora-static-v1`, `kora-api-v1`, `kora-media-v1`; never caches non-GET or `/api/auth/*`).
5. **Offline conflict policy with idempotency keys** — progress is max-wins, quiz attempts are provisional locally until graded server-side on replay, forum posts dedupe on `(title, userId, courseId)`, and single-flight sync caps retries at 5 attempts.
6. **Three-tier server-side AI chain (Gemini → Groq → Local)** — keeps all AI keys off the frontend, strips markdown code fences and retries once on invalid JSON, and guarantees graceful offline/keyless operation labeled `provider: "local"`.
7. **Logout hygiene** — signing out clears `kora-api-v1`, all 9 `KoraOffline` IndexedDB tables, and `kora_*` localStorage keys to protect learners on shared devices.

---

## Deployment

- **Database**: Create a PostgreSQL database on [Neon](https://neon.tech) and copy the JDBC URL, username, and password.
- **Backend**: Deploy `backend/` to a Java-friendly host (Render, Railway, or Fly.io) with `SPRING_PROFILES_ACTIVE=prod`, required datasource/JWT/internal secrets, `CORS_ALLOWED_ORIGINS` set to your Vercel URL, and optional AI keys. Production fails fast on startup if required secrets are missing.
- **Frontend**: Deploy `frontend/` on [Vercel](https://vercel.com) with `BACKEND_URL` pointing to your deployed backend, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, and `INTERNAL_API_SECRET`.

---

## License

MIT — see [LICENSE](LICENSE).
