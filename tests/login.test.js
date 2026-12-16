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

  it("rejects a password that only differs by case (password comparison is case-sensitive)", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: "password123" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Incorrect username or password." });
  });

  it("rejects a correct password padded with whitespace (password is not trimmed)", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: " Password123 " });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Incorrect username or password." });
  });

  it("returns 401 for an unknown username, with the same non-leaking message", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "nobody@acmebank.com", password: "Password123" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Incorrect username or password." });
  });

  it("returns 400 when username is missing entirely", async () => {
    const res = await request(app).post("/api/login").send({ password: "Password123" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Username and password are required." });
  });

  it("returns 400 when password is missing entirely", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Username and password are required." });
  });

  it("returns 400 when username is an empty string", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "", password: "Password123" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Username and password are required." });
  });

  it("returns 400 when password is an empty string", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: "" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Username and password are required." });
  });

  it("returns 400 for an empty body", async () => {
    const res = await request(app).post("/api/login").send({});

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Username and password are required." });
  });

  it("returns 400 for an absent body", async () => {
    const res = await request(app)
      .post("/api/login")
      .set("Content-Type", "application/json");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Username and password are required." });
  });

  it("sets Content-Type to application/json on success", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: "Password123" });

    expect(res.headers["content-type"]).toMatch(/application\/json/);
  });
});
