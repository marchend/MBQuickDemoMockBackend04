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

## Contract

`openapi.yaml` at the repo root is the authoritative API contract for
both endpoints. CI lints it on every PR so it can't drift from the
implementation.

## Fixture data

All demo data (customer, accounts, transactions, credentials, token)
lives in `src/fixtures.js`. To change what the demo shows: edit that
file and restart the server.

See `docs/bootstrap.md` for the full brief this service was scaffolded
from, and `CLAUDE.md`/`AGENT.md` for project conventions.
