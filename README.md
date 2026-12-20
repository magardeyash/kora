# Kora

> Built for low bandwidth. Designed for deep focus.

Fast, offline-first courses with an AI tutor, active recall, and peer discussions — built to work smoothly on real networks everywhere.

## Structure

- `backend/` — Spring Boot 3.4, Java 17+, Flyway, PostgreSQL, Spring Security (JWT), Spring AI (`com.kora:kora-backend`)
- `frontend/` — Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4 (`kora-web`)
- `docs/` — [DECISIONS.md](docs/DECISIONS.md) and [ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Quick start

1. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`.
2. Provide a local PostgreSQL or Neon connection via `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD`.
3. Run backend tests: `cd backend && ./mvnw test`
4. Install frontend dependencies and build: `cd frontend && pnpm install && pnpm build`

> Note: Course prices are display-only in INR (`₹`). Payment processing is out of scope.

## License

MIT
