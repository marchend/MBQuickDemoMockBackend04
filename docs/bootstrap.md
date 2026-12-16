# Bootstrap — MBQuickDemoMockBackend

## What this is

The HTTP service behind Acme Bank's Mobile Sign-In & Accounts Overview demo slice. It serves two endpoints to the iOS client: sign-in, and one call that returns everything the Landing screen shows. It exists so the committee sees a real app talking to a real HTTP service on a laptop in a boardroom — not a clickable prototype.

It is a **mock**: there is one hard-coded customer, no database, and no identity provider.

## Stack decisions

| Decision | Why |
|---|---|
| Node.js 20 LTS | Pinned by the brief (§6). |
| Express 4 | Pinned by the brief (§6). |
| Plain CommonJS JavaScript | Pinned by the brief (§6). **No TypeScript, no build step, no transpiler** — the service must start from a clean clone with `npm install && npm start`. |
| Jest + supertest | Pinned by the brief (§6). The app is exported **without listening** so tests drive it in-process. |
| No database, ORM, cache or external service | Forbidden (§6, §9). All fixture data lives in one module. |
| No password hashing, no session store, no identity provider | Forbidden (§6, §9). Sign-in is a comparison against a hard-coded fixture and nothing else. |

### A standing constraint

Okta appears in this project **as pixels in the iOS client only** — a drawn logo and some drawn strings. This service has **no** Okta tenant, application registration, client id, secret, redirect URI, SDK, or environment variable naming Okta (§1, §9). The string `"Okta"` appears exactly once here: as the `authProvider` value in the fixture payload. Do not add an auth library.

## The first runnable shell

```
src/
  app.js          # builds and exports the Express app — never calls listen
  fixtures.js     # THE source of truth for all demo data
  routes/
    login.js      # POST /api/login
    home.js       # GET  /api/home
  errors.js       # { "error": "<message>" } helper
server.js         # requires app.js, calls listen on PORT || 3000
openapi.yaml      # OpenAPI 3.0, repository ROOT
tests/
  login.test.js
  home.test.js
README.md
.github/workflows/ci.yml
```

### `fixtures.js` is the whole point

One module holds the demo customer, the credentials, the token, the four accounts and the five transactions. **Routes look data up; they never return a literal response body** (§6). The committee will ask whether the figures are real — the answer has to be "change this one file, restart, and the app shows the new number".

Fixture contents (§3, §5.2): username `bankuser.one@acmebank.com`, password `Password123`, token `mock-token-cust-1002`, customer `cust-1002` / Bankuser One / `+1-647-555-0198` / authProvider `Okta`; accounts `acct-11` Everyday Chequing, `acct-12` Rainy Day Savings, `acct-13` Cashback Mastercard, `acct-14` TFSA Investment; transactions `txn-105` down to `txn-101`.

### Endpoints this repo SERVES

Contract is pinned in brief §5. Both sides build against it; if either side thinks it needs to change, raise it before changing it.

**`POST /api/login`**
- Request `{ "username", "password" }`
- `200` → `{ "token": "mock-token-cust-1002", "customerId": "cust-1002", "firstName": "Bankuser" }`
- `401` → `{ "error": "Incorrect username or password." }`
- `400` → `{ "error": "Username and password are required." }`
- Username matched **case-insensitively and trimmed**; password matched **exactly**. The token is opaque and fixed — no JWT, no expiry, no refresh.

**`GET /api/home`**
- Header `Authorization: Bearer mock-token-cust-1002`
- `401` → `{ "error": "Unauthorized" }` for missing, malformed **or** unknown tokens
- `200` → `{ customer, accounts[4], recentTransactions[5] }` exactly as §5.2, in the order listed there.

There is **no logout endpoint**. Logging out is client-side discarding of the token — confirmed with Acme Bank against §10 Q2.

### Conventions

- JSON, camelCase keys throughout.
- Money is a JSON **number**, never a string.
- `postedDate` is **date-only** `yyyy-MM-dd` — not a timestamp. The client is explicitly told not to parse it as ISO-8601 with a time component, so don't emit one.
- Errors are always `{ "error": "<message>" }` with the matching status code.
- `npm start` serves on `PORT`, defaulting to `3000`.

### `openapi.yaml`

OpenAPI 3.0 at the **repository root**, covering both endpoints and every response shape, so the app side can generate against it rather than hand-writing types (§5.2). Validate it in CI so it cannot rot.

### README and CI

The README gets a new developer from clone to running in **under five minutes**, with no undocumented step (§6, gate §8.1). CI installs and runs the test suite.

## How work here earns "done"

Unit tests are necessary and not sufficient (§7). For this repo specifically, gate §8.2 is the bar: with `npm start` running, both endpoints answer correctly against `curl` — **including the 400 and 401 paths**. Put the commands and their output in the PR.

## Deferred / explicitly not built

- Any database, ORM, cache or external service.
- Real Okta or OIDC, JWTs, refresh tokens, password hashing, account lockout, rate limiting.
- More than one customer; sign-up, password reset, profile editing.
- A logout endpoint.
- Pagination, per-account transaction endpoints, account or transaction detail endpoints.
- Transfers, payments, search, notifications.

## Source

`acme-bank-quick-demo-brief.md` v1.1 — §1, §2, §3, §5, §6, §7, §8, §9. §10 Q1 and Q2 answered by Acme Bank: "Keep me signed in" is visual only; logout is client-side with no service endpoint.