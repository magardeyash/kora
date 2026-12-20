# Architecture Decision Records (ADRs)

Plain-language log of non-obvious technical decisions, alternatives considered, reasons, and trade-offs.

---

## ADR-001: Flyway inside Spring Boot as the single schema owner (no Prisma)

- **Decision:** All database schema changes live in Flyway migrations under `backend/src/main/resources/db/migration/`. Hibernate runs with `ddl-auto=validate`.
- **Alternatives:** Prisma in the frontend, Hibernate `ddl-auto=update`, or maintaining two schemas.
- **Reason:** Keeping one schema owner in the backend prevents drift between Java entities, SQL tables, and frontend code. Hibernate `validate` catches mismatches immediately on startup.
- **Trade-off:** Schema changes require writing explicit SQL migrations, and the frontend relies on API contracts rather than direct database access.

## ADR-002: Next.js 16 `proxy.ts` instead of `middleware.ts`

- **Decision:** Request interception, auth gating, and `Authorization` header forwarding use Next.js 16's `proxy.ts` convention.
- **Alternatives:** Legacy `middleware.ts`.
- **Reason:** Next.js 16 replaces `middleware.ts` with `proxy.ts`. Role checks are still re-verified in server components and the backend because proxy alone is not a security boundary.
- **Trade-off:** Teams familiar with older Next.js versions need to look in `proxy.ts`.

## ADR-003: Hand-written service worker (`public/sw.js`) instead of Workbox

- **Decision:** Maintain a concise, versioned `public/sw.js` with `kora-static-v1`, `kora-api-v1`, and `kora-media-v1` caches.
- **Alternatives:** `workbox-webpack-plugin` or `next-pwa`.
- **Reason:** Webpack plugins conflict with Turbopack and add unnecessary build complexity. A hand-written service worker makes caching rules explicit (never cache non-GET or `/api/auth/*`).
- **Trade-off:** We own the cache versioning and invalidation logic directly.

## ADR-004: Spring Boot 3.4.13, Spring AI 1.0.3 GA, Springdoc 2.8.17, JJWT 0.12.7

- **Decision:** Pin backend dependencies to the latest verified patch releases within the spec's target lines: `spring-boot-starter-parent` `3.4.13`, `spring-ai-bom` `1.0.3` (GA), `springdoc-openapi-starter-webmvc-ui` `2.8.17`, and `jjwt` `0.12.7`.
- **Alternatives:** Spring AI milestones, JJWT `0.13.x`.
- **Reason:** The spec locks Spring AI to GA 1.0.x and JJWT to 0.12.x, and these are the latest stable patches in Maven Central for each line.
- **Trade-off:** Upgrading to Spring Boot 3.5+ or JJWT 0.13.x is deferred until after Core is complete.

## ADR-005: Spring AI OpenAI-compatible starter pointed at Groq

- **Decision:** Use `spring-ai-starter-model-openai` (via `spring-ai-bom` 1.0.3) configured with Groq's OpenAI-compatible base URL (`AI_BASE_URL`), with Gemini REST as primary and a deterministic local fallback.
- **Alternatives:** Vendor-specific SDKs in backend or frontend.
- **Reason:** Keeps all AI keys and calls server-side, avoids needing an OpenAI account, and guarantees every AI feature still works with `provider: 'local'` when no keys are configured.
- **Trade-off:** Relies on Groq maintaining OpenAI-compatible chat completions formatting.

## ADR-006: `next-auth` v4 with JWT session strategy and logout hygiene

- **Decision:** Use `next-auth` `4.24.15` with JWT sessions and an 8-hour access token lifetime, clearing `kora-api-v1`, IndexedDB tables, and `kora_*` localStorage keys on sign-out.
- **Alternatives:** Server-side database sessions or Auth.js v5 beta.
- **Reason:** Avoids extra `sessions`/`verification_tokens` tables and keeps shared-device usage safe by wiping user data on logout.
- **Trade-off:** Any `401` signs the user out and redirects to `/login?callbackUrl=...`; peer dependency warnings with React 19 / Next 16 are handled via `pnpm.peerDependencyRules` rather than `--force`.

## ADR-007: Offline-first conflict policy and idempotency keys

- **Decision:** Every offline mutation (`updateProgress`, `submitQuiz`, `createForumPost`) writes to Dexie `KoraOffline` first with a client-generated UUID `idempotencyKey`. Progress uses max-wins (`max(existing, input)`), quiz attempts store a provisional local score until graded authoritatively on replay, and forum posts dedupe on `(title, userId, courseId)`.
- **Alternatives:** Last-write-wins for everything, or blocking mutations when offline.
- **Reason:** Progress must never regress when syncing from multiple devices, quiz scores must never be client-authoritative, and flaky networks frequently retry requests that may already have succeeded.
- **Trade-off:** Quiz scores shown offline are clearly provisional until sync completes, and failed sync items stop retrying after 5 attempts with a user toast.

## ADR-008: Load user from database on every JWT request (stale-role safety)

- **Decision:** `JwtAuthenticationFilter` loads the user record from PostgreSQL on every authenticated request rather than trusting role claims inside the JWT alone.
- **Alternatives:** Stateless claim-only role checks until token expiry (8 hours).
- **Reason:** Role changes (e.g. onboarding from `null` to `STUDENT`/`TEACHER`) and account deletions take effect immediately instead of waiting for an 8-hour token to expire.
- **Trade-off:** One indexed primary-key lookup per authenticated API request.
