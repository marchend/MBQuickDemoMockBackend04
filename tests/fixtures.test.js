// fixtures.test.js — spec snapshot of src/fixtures.js: pins the demo data
// to §5.2 exactly (values, types, count and order all follow from the
// full-row toEqual assertions below), so a typo'd balance or a swapped
// description/amount turns this file red.
//
// Note on scope: this file guards the CONTENT of the fixtures module, not
// that routes read from it. The "no inlined literals in routes" half of the
// single-source-of-truth invariant is covered by tests/login.test.js and
// tests/home.test.js, which assert these same values through the HTTP layer.
const { CREDENTIALS, TOKEN, CUSTOMER, ACCOUNTS, RECENT_TRANSACTIONS } = require("../src/fixtures");

describe("src/fixtures", () => {
  it("exports the demo credentials", () => {
    expect(CREDENTIALS).toEqual({
      username: "bankuser.one@acmebank.com",
      password: "Password123",
    });
  });

  it("exports the fixed demo token", () => {
    expect(TOKEN).toBe("mock-token-cust-1002");
  });

  it("exports the demo customer", () => {
    expect(CUSTOMER).toEqual({
      customerId: "cust-1002",
      firstName: "Bankuser",
      lastName: "One",
      phone: "+1-647-555-0198",
      authProvider: "Okta",
    });
  });

  it("exports the four §5.2 accounts exactly, in order", () => {
    expect(ACCOUNTS).toEqual([
      {
        accountId: "acct-11",
        nickname: "Everyday Chequing",
        type: "chequing",
        balance: 2543.17,
      },
      {
        accountId: "acct-12",
        nickname: "Rainy Day Savings",
        type: "savings",
        balance: 9871.42,
      },
      {
        accountId: "acct-13",
        nickname: "Cashback Mastercard",
        type: "creditCard",
        balance: -412.63,
      },
      {
        accountId: "acct-14",
        nickname: "TFSA Investment",
        type: "investment",
        balance: 18230.9,
      },
    ]);
  });

  it("exports the five §5.2 transactions exactly, newest-first", () => {
    expect(RECENT_TRANSACTIONS).toEqual([
      {
        transactionId: "txn-105",
        accountId: "acct-11",
        description: "Grocery Mart",
        amount: -84.21,
        postedDate: "2024-05-18",
      },
      {
        transactionId: "txn-104",
        accountId: "acct-13",
        description: "Streamflix Subscription",
        amount: -15.99,
        postedDate: "2024-05-17",
      },
      {
        transactionId: "txn-103",
        accountId: "acct-11",
        description: "Payroll Deposit",
        amount: 2100.0,
        postedDate: "2024-05-15",
      },
      {
        transactionId: "txn-102",
        accountId: "acct-12",
        description: "Interest Payment",
        amount: 4.52,
        postedDate: "2024-05-12",
      },
      {
        transactionId: "txn-101",
        accountId: "acct-11",
        description: "Coffee House",
        amount: -5.4,
        postedDate: "2024-05-10",
      },
    ]);
  });
});
