# Bootstrap Plan — MBQuickDemoMockBackend04

## In scope (this PR)

This repo IS the mock HTTP backend for the Acme Bank Quick Demo's iOS
client. Per `docs/bootstrap.md`, the whole service is deliberately tiny:
one hard-coded customer, no database, no identity provider — so the
"first runnable shell" the brief describes is the entire bootstrap
deliverable, not a trimmed-down placeholder. There are no app
features beyond the two endpoints the iOS client needs on day one.

**Tech stack:**
- Node.js 20 LTS, Express 4, plain CommonJS JavaScript (no TypeScript,
  no build step/transpiler) — pinned by the brief.
- Jest + supertest — app is exported without calling `listen()` so tests
  drive it in-process.
- No database/ORM/cache/external services — fixtures live in one module.

**Directory structure:**
```
src/
  app.js          # builds and exports the Express app — never calls listen
  fixtures.js     # source of truth for all demo data
  routes/
    login.js      # POST /api/login
    home.js       # GET  /api/home
  errors.js       # { "error": "<message>" } helper
server.js         # requires app.js, calls listen on PORT || 3000
openapi.yaml      # OpenAPI 3.0, repo root
tests/
  login.test.js
  home.test.js
README.md
.github/workflows/ci.yml
package.json
.gitignore
```

**Files this PR creates:**
- `src/fixtures.js` — hard-coded customer, credentials, token, 4 accounts,
  5 transactions.
- `src/errors.js` — `{ error }` response helper.
- `src/routes/login.js` — `POST /api/login` per contract (200/400/401).
- `src/routes/home.js` — `GET /api/home` per contract (200/401).
- `src/app.js` — wires routes into an Express app, exported unlistened.
- `server.js` — calls `app.listen(process.env.PORT || 3000)`.
- `openapi.yaml` — OpenAPI 3.0 spec covering both endpoints and shapes.
- `tests/login.test.js`, `tests/home.test.js` — supertest coverage of the
  success/error paths for both endpoints (serves as "the one trivial
  test" requirement, scaled to the two endpoints that exist).
- `package.json` — `npm start`, `npm test`, deps (express, jest, supertest).
- `.github/workflows/ci.yml` — `npm install && npm test`, plus `npx
  @redocly/cli lint openapi.yaml` (or swagger-cli) so the spec can't rot.
- `README.md` — clone-to-running in under 5 minutes.
- `CLAUDE.md` / `AGENT.md` — project context + git workflow.
- `.gitignore` — `node_modules/`, etc.

**Run locally:** `npm install && npm start` → serves on `PORT` (default 3000).

**Run tests:** `npm test` → Jest + supertest, in-process against the
exported app (no network listener needed).

**Definition of "Hello World" here:** the two contract endpoints answer
correctly — `POST /api/login` returns a token for the fixture user (and
400/401 for bad input), `GET /api/home` returns the fixture
customer/accounts/transactions for a valid bearer token (401 otherwise).
This *is* the trivial, provable "it runs" output for a mock backend
whose whole job is exactly these two endpoints.

## Out of scope — deferred to future work

- Any database, ORM, cache, or external service.
- Real Okta/OIDC, JWTs, refresh tokens, password hashing, account
  lockout, rate limiting.
- More than one customer; sign-up, password reset, profile editing.
- A logout endpoint (logout is client-side token discard).
- Pagination, per-account transaction endpoints, account/transaction
  detail endpoints.
- Transfers, payments, search, notifications.
