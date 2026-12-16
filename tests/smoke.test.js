// smoke.test.js — regression guard for the app/server split: src/app.js
// builds and exports the Express app and must never bind a port; only
// server.js calls `.listen()`, and server.js is never required here.
// Every assertion below is falsifiable — breaking the thing named in the
// test title turns the test red.
const fs = require("fs");
const request = require("supertest");
const app = require("../src/app");

describe("src/app (in-process, no port bound)", () => {
  it("is a requirable Express app that routes requests", async () => {
    const res = await request(app).get("/__smoke_test_unknown_route__");

    // 404 is Express's own "router ran, nothing matched" answer, so this
    // pins a real status instead of merely "some number came back": an
    // app export that is not a wired-up Express app cannot answer at all.
    expect(res.status).toBe(404);
  });

  it("never calls .listen() in src/app.js (the split itself)", () => {
    const source = fs.readFileSync(require.resolve("../src/app"), "utf8");

    expect(source).not.toMatch(/\.listen\s*\(/);
  });

  it("parses JSON request bodies (express.json() is enabled)", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: "wrong" })
      .set("Content-Type", "application/json");

    // Only reachable when the body actually parsed: without express.json()
    // req.body is undefined, src/routes/login.js falls back to `|| {}` and
    // answers 400 ("Username and password are required."), not 401.
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Incorrect username or password." });
  });
});
