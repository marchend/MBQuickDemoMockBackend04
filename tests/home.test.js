const request = require("supertest");
const app = require("../src/app");
const { TOKEN, CUSTOMER, ACCOUNTS, RECENT_TRANSACTIONS } = require("../src/fixtures");
const { loadSpec, describeDrift, schemaFor } = require("../scripts/openapi-validate");
const { KNOWN_HOME_DRIFT } = require("./known-home-drift");

const spec = loadSpec();

describe("GET /api/home", () => {
  it("returns 200 and the full fixture-derived payload for a valid token", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `Bearer ${TOKEN}`);

    expect(res.status).toBe(200);
    // Literal contract values from the brief (§5.2, restated in
    // docs/bootstrap.md), so a figure edited on BOTH sides at once still
    // fails here rather than sliding through a fixture-vs-fixture compare.
    expect(res.body.customer.customerId).toBe("cust-1002");
    expect(res.body.customer.firstName).toBe("Bankuser");
    expect(res.body.customer.lastName).toBe("One");

    // The deep-equal below pins route↔fixture WIRING: every key the route was
    // handed is forwarded, nothing added, nothing dropped, order preserved. It
    // does NOT prove §5.2 conformance — both sides read src/fixtures.js, so a
    // key renamed on both at once stays green. That claim is gated by
    // describeDrift() against openapi.yaml in the next test.
    expect(res.body).toEqual({
      customer: CUSTOMER,
      accounts: ACCOUNTS,
      recentTransactions: RECENT_TRANSACTIONS,
    });
  });

  it("diverges from the documented §5.2 HomeResponse only where MBQDM04-15 tracks", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `Bearer ${TOKEN}`);

    expect(res.status).toBe(200);
    // AC1 asks this payload to deep-equal the §5.2 payload "including key
    // names". At this head it does NOT: src/fixtures.js ships
    // `customer.phone` where §5.2 / openapi.yaml require `phoneNumber`, and
    // accounts ship `nickname` + lowercase `type` while omitting
    // `maskedNumber`/`availableBalance`/`currencyCode`. That divergence is
    // pre-existing, tracked under MBQDM04-15 as a product call, and is NOT
    // introduced or decided by this PR.
    //
    // Routing the "conforms to §5.2" claim through describeDrift() — this
    // repo's established gate, same list tests/openapi-contract.test.js pins —
    // is the only assertion here that can catch a fixture key being renamed on
    // both sides at once, and it keeps the shortfall visible instead of
    // letting a green suite imply AC1 is met.
    expect(describeDrift(res.body, schemaFor(spec, "HomeResponse"), spec)).toEqual(KNOWN_HOME_DRIFT);
  });

  it("orders accounts acct-11, acct-12, acct-13, acct-14", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `Bearer ${TOKEN}`);

    expect(res.body.accounts).toHaveLength(4);
    expect(res.body.accounts.map((a) => a.accountId)).toEqual([
      "acct-11",
      "acct-12",
      "acct-13",
      "acct-14",
    ]);
  });

  it("orders recentTransactions txn-105 down to txn-101", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `Bearer ${TOKEN}`);

    expect(res.body.recentTransactions).toHaveLength(5);
    expect(res.body.recentTransactions.map((t) => t.transactionId)).toEqual([
      "txn-105",
      "txn-104",
      "txn-103",
      "txn-102",
      "txn-101",
    ]);
  });

  it("serializes account balances as JSON numbers, not strings", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `Bearer ${TOKEN}`);

    // Self-contained: an empty array would pass the loop vacuously.
    expect(res.body.accounts.length).toBeGreaterThan(0);
    for (const account of res.body.accounts) {
      expect(typeof account.balance).toBe("number");
    }
  });

  it("serializes transaction amounts as JSON numbers, not strings", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `Bearer ${TOKEN}`);

    // Self-contained: an empty array would pass the loop vacuously.
    expect(res.body.recentTransactions.length).toBeGreaterThan(0);
    for (const txn of res.body.recentTransactions) {
      expect(typeof txn.amount).toBe("number");
    }
  });

  it("formats every postedDate as date-only yyyy-MM-dd, never a timestamp", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `Bearer ${TOKEN}`);

    // Self-contained: an empty array would pass the loop vacuously.
    expect(res.body.recentTransactions.length).toBeGreaterThan(0);
    for (const txn of res.body.recentTransactions) {
      expect(txn.postedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("returns 401 when the Authorization header is missing", async () => {
    const res = await request(app).get("/api/home");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  it("returns 401 for a raw token with no scheme at all", async () => {
    const res = await request(app).get("/api/home").set("Authorization", TOKEN);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  it("returns 401 for the scheme with nothing after it", async () => {
    // HTTP strips trailing optional whitespace from header values (RFC 7230
    // §3.2.4, and Node's parser does it), so `requireBearerToken` sees the
    // bare string "Bearer" here, not "Bearer ". That fails the same branch as
    // an absent/wrong scheme — the "scheme present, token empty" case is not
    // reachable over the wire, so do not read this as pinning it.
    const res = await request(app).get("/api/home").set("Authorization", "Bearer ");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  it("returns 401 for a lowercase bearer scheme", async () => {
    // RFC 7235 makes auth-scheme case-INsensitive, but §5.1 pins the client to
    // `Authorization: Bearer <token>` and the mock matches that exactly. Pinned
    // here so the case-sensitivity is a recorded decision, not an accident: if
    // an interop need ever makes `bearer` legal, this test is what changes.
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `bearer ${TOKEN}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  it("returns 401 for the wrong scheme (Basic)", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `Basic ${TOKEN}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  it("returns 401 for an unknown token", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", "Bearer mock-token-cust-9999");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });
});
