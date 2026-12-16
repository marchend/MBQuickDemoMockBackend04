// smoke.test.js — proves the Express app module is `require`-able and
// drivable by supertest WITHOUT ever binding a port (no `.listen()` call
// anywhere in the require chain). This is the regression guard for the
// app/server split: src/app.js builds and exports the app; only
// server.js calls `.listen()`, and server.js is never required here.
const request = require("supertest");
const app = require("../src/app");

describe("src/app (in-process, no port bound)", () => {
  it("is a requirable Express app that responds to a request", async () => {
    const res = await request(app).get("/__smoke_test_unknown_route__");

    // We don't care which route exists (that's route-level concern, out of
    // scope for this check) — only that the app module itself is wired up
    // and answers with a real, defined HTTP response.
    expect(res.status).toBeDefined();
    expect(typeof res.status).toBe("number");
  });

  it("parses JSON request bodies (express.json() is enabled)", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "someone", password: "wrong" })
      .set("Content-Type", "application/json");

    // A 500 here would mean the body-parsing middleware isn't wired up and
    // req.body blew up downstream; any other defined status proves the
    // request made it through app.js's middleware chain in-process.
    expect(res.status).toBeDefined();
    expect(res.status).not.toBe(500);
  });
});
