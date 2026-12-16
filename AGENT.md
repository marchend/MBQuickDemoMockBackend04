# MBQuickDemoMockBackend04

## Overview

Mock HTTP service behind Acme Bank's Mobile Sign-In & Accounts Overview
demo slice. It gives the iOS client two real endpoints to talk to — no
clickable prototype — backed by one hard-coded customer fixture. No
database, no identity provider, no real Okta integration anywhere in
this repo (Okta only appears as the `authProvider` string value and as
pixels in the iOS client).

## Tech stack

- Node.js 20 LTS, Express 4, plain CommonJS JavaScript — no TypeScript,
  no build step, no transpiler.
- Jest + supertest for tests — the app is exported without calling
  `listen()` so tests drive it in-process.
- No database/ORM/cache/external services. All fixture data lives in
  `src/fixtures.js`.

## Run locally

```bash
npm install
npm start
```
Serves on `PORT` (default `3000`).

## Run tests

```bash
npm test
```

## Directory structure

```
src/
  app.js          # builds and exports the Express app — never calls listen
  fixtures.js     # the source of truth for all demo data
  routes/
    login.js      # POST /api/login
    home.js       # GET  /api/home
  errors.js       # { "error": "<message>" } helper
server.js         # requires app.js, calls listen on PORT || 3000
openapi.yaml      # OpenAPI 3.0 contract, repo root — authoritative
tests/
  login.test.js
  home.test.js
.github/workflows/
  ci.yml              # generic stack-detecting test runner (platform-provided)
  openapi-lint.yml     # lints openapi.yaml so the contract can't rot
```

## Planned architecture (from the spec)

- Two-endpoint mock API (`POST /api/login`, `GET /api/home`) serving a
  single hard-coded customer, 4 accounts, 5 transactions — **implemented
  in this PR**.
- `openapi.yaml` as the pinned, CI-linted contract — **implemented in
  this PR**.
- Everything else the brief could have included is explicitly **out of
  scope by design**, not deferred-and-later: this mock is intentionally
  permanently small. See Deferred work below.

## Deferred work

- Any database, ORM, cache, or external service.
- Real Okta/OIDC, JWTs, refresh tokens, password hashing, account
  lockout, rate limiting.
- More than one customer; sign-up, password reset, profile editing.
- A logout endpoint (logout is client-side token discard, confirmed
  with Acme Bank).
- Pagination, per-account transaction endpoints, account/transaction
  detail endpoints.
- Transfers, payments, search, notifications.

## Conventions

- JSON, camelCase keys throughout.
- Money is a JSON number, never a string.
- `postedDate` is date-only `yyyy-MM-dd`, never a timestamp.
- Errors are always `{ "error": "<message>" }` with the matching status
  code.

## Git Workflow

> **Default PR target branch: `develop`.** Every feature/refactor/docs PR
> opens against `develop`. PRs are only opened against `qa`, `uat`, or
> `main` for explicit promotion PRs.

**Branch model (`develop` → `qa` → `uat` → `main`):**

| Branch  | Role                                 | Receives PRs from              | Promotes to |
|---------|--------------------------------------|---------------------------------|-------------|
| develop | Default integration branch           | feature branches                 | qa          |
| qa      | First quality gate                   | develop (promotion PR)           | uat         |
| uat     | Pre-prod acceptance                  | qa (promotion PR)                | main        |
| main    | Production / release tags            | uat (promotion PR)               | tagged only |

All feature PRs MUST target `develop`. Never open a feature PR against
`qa`, `uat`, or `main`. Promotions happen via dedicated promotion PRs.
