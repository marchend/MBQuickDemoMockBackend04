const request = require("supertest");
const app = require("../src/app");

describe("POST /api/login", () => {
  it("returns 200 and a token for the fixture user", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: "Password123" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      token: "mock-token-cust-1002",
      customerId: "cust-1002",
      firstName: "Bankuser",
    });
  });

  it("matches username case-insensitively and trimmed", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "  BankUser.One@AcmeBank.com  ", password: "Password123" });

    expect(res.status).toBe(200);
    expect(res.body.token).toBe("mock-token-cust-1002");
  });

  it("returns 401 for an incorrect password", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: "wrong" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Incorrect username or password." });
  });

  it("returns 400 when username or password is missing", async () => {
    const res = await request(app).post("/api/login").send({ username: "" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Username and password are required." });
  });
});
