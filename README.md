# MBQuickDemoMockBackend04

Mock HTTP backend for the Acme Bank Quick Demo iOS client. Serves the
two endpoints the Sign-In and Accounts Overview screens need — one
hard-coded customer, no database, no identity provider.

## Run locally (under 5 minutes)

```bash
npm install
npm start
```

The server listens on `PORT` (default `3000`).

## Try it

```bash
curl -i -X POST http://localhost:3000/api/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"bankuser.one@acmebank.com","password":"Password123"}'

curl -i http://localhost:3000/api/home \
  -H 'Authorization: Bearer mock-token-cust-1002'
```

## Run tests

```bash
npm test
```

Jest + supertest drive the Express app in-process (the app is exported
without calling `listen()`).

`tests/login.test.js` pins the brief's §5.1 sign-in rules against the
already-implemented `src/routes/login.js`: username trimmed and
case-folded, password compared exactly, one non-leaking 401 message for
both an unknown user and a bad password, a whitespace-only username
answered as 401 (the fields were supplied, so it is an unknown
credential, not a malformed request), and a malformed JSON body answered
with the `{ "error": ... }` shape rather than Express's default HTML
error page. It also swaps `src/fixtures.js` under the router to prove
the 200 body is read from the fixtures rather than hard-coded — §6's
"never returns a literal response body".

## Contract

`openapi.yaml` at the repo root is the authoritative API contract for
both endpoints.

```bash
npm run validate
```

`npm run validate` structurally checks the document as OpenAPI 3.0
(version, operationIds, `$ref` resolution, `required` entries naming
declared properties). The same check also runs inside the jest suite
(`tests/openapi-contract.test.js`), so `npm test` — the command CI runs —
goes red on a broken spec; a syntactically broken document can no longer
merge green.

That suite additionally validates the live `/api/login` and `/api/home`
response bodies against these schemas and pins the known
spec-vs-implementation divergence (see the NOTE in `openapi.yaml`,
tracked by MBQDM04-15). Fixing — or widening — either side changes the
drift list and fails the build, so the divergence stays visible instead
of silent.

Concretely, the `GET /api/home` 200 body does **not** yet match §5.2 on
key names: `src/fixtures.js` sends `customer.phone` where §5.2 requires
`phoneNumber`, and accounts send `nickname` + a lowercase `type` while
omitting `maskedNumber`/`availableBalance`/`currencyCode`. Reconciling
them is a product call under MBQDM04-15, not a test-level decision; the
pinned list in `tests/known-home-drift.js` is what both suites assert
against so the shortfall cannot be mistaken for conformance.

`package-lock.json` is committed so `npm ci` in CI installs the exact
dev tree (jest, supertest, js-yaml) these checks run against.

## Fixture data

All demo data (customer, accounts, transactions, credentials, token)
lives in `src/fixtures.js`. To change what the demo shows: edit that
file and restart the server.

See `docs/bootstrap.md` for the full brief this service was scaffolded
from, and `CLAUDE.md`/`AGENT.md` for project conventions.
