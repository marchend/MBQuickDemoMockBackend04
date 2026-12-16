const request = require("supertest");
const app = require("../src/app");
const { loadSpec, validateDocument, describeDrift, schemaFor } = require("../scripts/openapi-validate");

const spec = loadSpec();

// The spec-vs-implementation divergence flagged in openapi.yaml's NOTE and
// tracked by MBQDM04-15, pinned so it cannot grow or shrink unnoticed: this
// repo's suite goes red the moment either side moves, which is the point.
// Reconciling the two is a product call, NOT something this test decides.
const KNOWN_HOME_DRIFT = [
  "accounts[].availableBalance: missing required property",
  "accounts[].currencyCode: missing required property",
  "accounts[].maskedNumber: missing required property",
  "accounts[].name: missing required property",
  'accounts[].type: "chequing" is not one of [CHEQUING, SAVINGS, CREDIT, INVESTMENT]',
  'accounts[].type: "creditCard" is not one of [CHEQUING, SAVINGS, CREDIT, INVESTMENT]',
  'accounts[].type: "investment" is not one of [CHEQUING, SAVINGS, CREDIT, INVESTMENT]',
  'accounts[].type: "savings" is not one of [CHEQUING, SAVINGS, CREDIT, INVESTMENT]',
  'accounts[]: unexpected property "nickname" (not described by the schema)',
  "customer.phoneNumber: missing required property",
  'customer: unexpected property "phone" (not described by the schema)',
  'recentTransactions[]: unexpected property "accountId" (not described by the schema)',
];

describe("openapi.yaml", () => {
  it("is a structurally valid OpenAPI 3.0 document", () => {
    // Same check `npm run validate` runs; here it is part of the suite, so a
    // broken spec cannot merge green.
    expect(validateDocument(spec)).toEqual([]);
  });

  it("fails validation if an operation drops its security declaration", () => {
    // Proof the local gate now catches what the CI linter catches: this is the
    // exact shape that made `security-defined` exit 1 before this change.
    const withoutSecurity = JSON.parse(JSON.stringify(spec));
    delete withoutSecurity.paths["/api/login"].post.security;

    expect(validateDocument(withoutSecurity)).toEqual([
      expect.stringContaining("POST /api/login: no security defined"),
    ]);
  });

  it("documents both routes the app calls", () => {
    expect(Object.keys(spec.paths)).toEqual(expect.arrayContaining(["/api/login", "/api/home"]));
  });

  it("declares security on every operation, as Redocly's security-defined rule requires", () => {
    // The linter accepts an operation-level OR a root-level declaration; this
    // document has no root default, so each operation must carry its own.
    const methods = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];
    for (const [route, pathItem] of Object.entries(spec.paths)) {
      for (const method of methods) {
        if (!pathItem[method]) continue;
        expect({ route, method, security: pathItem[method].security }).toEqual({
          route,
          method,
          security: expect.any(Array),
        });
      }
    }
  });

  it("leaves /api/login public and keeps /api/home behind bearerAuth", () => {
    // `[]` is the explicit "public" declaration: login is what ISSUES the
    // token, so requiring one here would be unsatisfiable.
    expect(spec.paths["/api/login"].post.security).toEqual([]);
    expect(spec.paths["/api/home"].get.security).toEqual([{ bearerAuth: [] }]);
  });

  it("describes the bearer token without claiming a format it does not have", () => {
    const bearerAuth = spec.components.securitySchemes.bearerAuth;
    expect(bearerAuth).toMatchObject({ type: "http", scheme: "bearer" });
    expect(bearerAuth.bearerFormat).toBeUndefined();
  });

  it("marks the fields the mock always sends as required", () => {
    for (const name of ["LoginResponse", "Customer", "Account", "Transaction", "HomeResponse"]) {
      expect(schemaFor(spec, name).required || []).not.toHaveLength(0);
    }
  });
});

describe("live responses vs. the documented contract", () => {
  it("POST /api/login 200 conforms to LoginResponse", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: "Password123" });

    expect(res.status).toBe(200);
    expect(describeDrift(res.body, schemaFor(spec, "LoginResponse"), spec)).toEqual([]);
  });

  it("POST /api/login error bodies conform to ErrorResponse", async () => {
    const badPassword = await request(app)
      .post("/api/login")
      .send({ username: "bankuser.one@acmebank.com", password: "wrong" });
    const missingFields = await request(app).post("/api/login").send({ username: "" });

    expect(badPassword.status).toBe(401);
    expect(missingFields.status).toBe(400);
    for (const res of [badPassword, missingFields]) {
      expect(describeDrift(res.body, schemaFor(spec, "ErrorResponse"), spec)).toEqual([]);
    }
  });

  it("GET /api/home 401 conforms to ErrorResponse", async () => {
    const res = await request(app).get("/api/home");

    expect(res.status).toBe(401);
    expect(describeDrift(res.body, schemaFor(spec, "ErrorResponse"), spec)).toEqual([]);
  });

  it("GET /api/home 200 diverges from HomeResponse in exactly the ways MBQDM04-15 tracks", async () => {
    const res = await request(app)
      .get("/api/home")
      .set("Authorization", "Bearer mock-token-cust-1002");

    expect(res.status).toBe(200);
    // Not `toEqual([])`: today the server genuinely does not emit these bytes.
    // Pinning the exact list keeps the drift visible and bounded instead of
    // asserting a contract the mock does not yet honour.
    expect(describeDrift(res.body, schemaFor(spec, "HomeResponse"), spec)).toEqual(KNOWN_HOME_DRIFT);
  });
});
