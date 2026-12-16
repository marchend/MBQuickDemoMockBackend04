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

  // Named for what it actually exercises: with express.json(), a POST that
  // declares JSON and sends nothing parses to `{}`, i.e. the same path as the
  // empty-body case above — it never reaches the `req.body || {}` fallback in
  // src/routes/login.js. Kept because it pins the bytes a client that sends no
  // body really sees, not because it is a distinct code path.
  it("returns 400 when the request declares JSON but sends no body (parsed as {})", async () => {
    const res = await request(app)
      .post("/api/login")
      .set("Content-Type", "application/json");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Username and password are required." });
  });

  // The body case that genuinely diverged from the pinned contract: body-parser
  // throws a SyntaxError, and until src/app.js registered an error handler
  // Express answered with an HTML page (plus a stack trace outside production)
  // instead of ErrorResponse. Asserting the Content-Type and the exact body is
  // what keeps the HTML page from coming back unnoticed.
  it("answers a malformed JSON body with a JSON ErrorResponse, never an HTML error page", async () => {
    const res = await request(app)
      .post("/api/login")
      .set("Content-Type", "application/json")
      .send('{"username":');

    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
    expect(res.body).toEqual({ error: "Request body must be valid JSON." });
    expect(res.text).not.toMatch(/<html/i);
  });

  // §5.1's trim rule leaves exactly one input ambiguous, and nothing pinned it.
  // `"   "` is truthy, so the `if (!username || !password)` presence guard in
  // src/routes/login.js passes and the trimmed value falls through to the
  // comparison, which no credential matches → 401. Pinned as the intended
  // answer: the required *fields* were supplied, so this is an unknown
  // credential rather than a malformed request, and it gets the same
  // non-leaking message as any other unknown username.
  it("returns 401, not 400, for a whitespace-only username", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "   ", password: "Password123" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Incorrect username or password." });
  });

  // The mirror case must stay 401 for a different reason: passwords are never
  // trimmed, so "   " is simply a wrong password.
  it("returns 401 for a whitespace-only password", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: "   " });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Incorrect username or password." });
  });

  it("sets Content-Type to application/json on success", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: "Password123" });

    expect(res.headers["content-type"]).toMatch(/application\/json/);
  });
});

// Every assertion above pins the contract literals, which means they would all
// stay green if src/routes/login.js hard-coded its response and never read
// src/fixtures.js. These two cover the property the literals cannot: §6's "it
// never returns a literal response body", and the promise in the fixture
// module's own header that editing it changes what the app serves.
describe("POST /api/login reads its answers from src/fixtures.js", () => {
  const SWAPPED = {
    CREDENTIALS: { username: "Someone.Else@AcmeBank.com", password: "Sw4ppedPass" },
    TOKEN: "mock-token-cust-9999",
    CUSTOMER: { customerId: "cust-9999", firstName: "Swapped", lastName: "Fixture" },
  };

  // Builds a fresh app in an isolated module registry so the swapped fixture is
  // what the router closes over; the outer `app` above is untouched.
  function appWithSwappedFixtures() {
    let scopedApp;
    jest.isolateModules(() => {
      jest.doMock("../src/fixtures", () => ({
        ...jest.requireActual("../src/fixtures"),
        ...SWAPPED,
      }));
      scopedApp = require("../src/app");
    });
    return scopedApp;
  }

  afterEach(() => {
    jest.dontMock("../src/fixtures");
    jest.resetModules();
  });

  it("returns the swapped token, customerId and firstName on success", async () => {
    const res = await request(appWithSwappedFixtures())
      .post("/api/login")
      .send({ username: "someone.else@acmebank.com", password: "Sw4ppedPass" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      token: "mock-token-cust-9999",
      customerId: "cust-9999",
      firstName: "Swapped",
    });
  });

  it("authenticates against the swapped credentials, not the committed ones", async () => {
    const res = await request(appWithSwappedFixtures())
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: "Password123" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Incorrect username or password." });
  });
});
