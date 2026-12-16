const request = require("supertest");
const app = require("../src/app");

describe("GET /api/home", () => {
  it("returns 200 with customer, accounts and recentTransactions for a valid token", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", "Bearer mock-token-cust-1002");

    expect(res.status).toBe(200);
    expect(res.body.customer.customerId).toBe("cust-1002");
    expect(res.body.accounts).toHaveLength(4);
    expect(res.body.recentTransactions).toHaveLength(5);
  });

  it("returns 401 when the Authorization header is missing", async () => {
    const res = await request(app).get("/api/home");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  it("returns 401 for a malformed Authorization header", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", "mock-token-cust-1002");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  it("returns 401 for an unknown token", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", "Bearer not-a-real-token");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });
});
