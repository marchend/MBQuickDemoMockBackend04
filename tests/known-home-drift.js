// tests/known-home-drift.js \u2014 the ONE copy of the pinned
// spec-vs-implementation divergence for GET /api/home.
//
// The divergence flagged in openapi.yaml's NOTE and tracked by MBQDM04-15,
// pinned so it cannot grow or shrink unnoticed: this repo's suite goes red the
// moment either side moves, which is the point. Reconciling the two is a
// product call, NOT something a test decides.
//
// Two suites assert against this list \u2014 tests/openapi-contract.test.js (the
// contract gate) and tests/home.test.js (so the route suite's own "conforms to
// \u00a75.2" claim is bounded by the same gate). It lives here rather than being
// copied into both so the two can never disagree about what today's drift is.
// Not named *.test.js, so jest does not collect it as a suite.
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

module.exports = { KNOWN_HOME_DRIFT };
