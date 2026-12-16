const request = require("supertest");
const app = require("../src/app");
const { TOKEN, CUSTOMER, ACCOUNTS, RECENT_TRANSACTIONS } = require("../src/fixtures");

describe("GET /api/home", () => {
  it("returns 200 and the full fixture-derived payload for a valid token", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `Bearer ${TOKEN}`);

    expect(res.status).toBe(200);
    // Full deep-equal against the fixtures module — no literal duplication
    // here, and this is what pins exact key names/values/order together.
    expect(res.body).toEqual({
      customer: CUSTOMER,
      accounts: ACCOUNTS,
      recentTransactions: RECENT_TRANSACTIONS,
    });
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

    for (const account of res.body.accounts) {
      expect(typeof account.balance).toBe("number");
    }
  });

  it("serializes transaction amounts as JSON numbers, not strings", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `Bearer ${TOKEN}`);

    for (const txn of res.body.recentTransactions) {
      expect(typeof txn.amount).toBe("number");
    }
  });

  it("formats every postedDate as date-only yyyy-MM-dd, never a timestamp", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", `Bearer ${TOKEN}`);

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

  it("returns 401 for the Bearer scheme with no token", async () => {
    const res = await request(app).get("/api/home").set("Authorization", "Bearer ");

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
