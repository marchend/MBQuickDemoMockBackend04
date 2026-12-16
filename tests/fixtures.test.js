// fixtures.test.js — regression guard for the "single source of truth"
// invariant: src/fixtures.js is the only place this demo data may live.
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

  it("exports exactly four accounts", () => {
    expect(Array.isArray(ACCOUNTS)).toBe(true);
    expect(ACCOUNTS).toHaveLength(4);
    expect(ACCOUNTS.map((a) => a.accountId)).toEqual([
      "acct-11",
      "acct-12",
      "acct-13",
      "acct-14",
    ]);
  });

  it("exports exactly five transactions in newest-first order", () => {
    expect(Array.isArray(RECENT_TRANSACTIONS)).toBe(true);
    expect(RECENT_TRANSACTIONS).toHaveLength(5);
    expect(RECENT_TRANSACTIONS.map((t) => t.transactionId)).toEqual([
      "txn-105",
      "txn-104",
      "txn-103",
      "txn-102",
      "txn-101",
    ]);
  });

  it("gives every account a numeric balance (money is never a string)", () => {
    ACCOUNTS.forEach((account) => {
      expect(typeof account.balance).toBe("number");
    });
  });

  it("gives every transaction a numeric amount and a date-only postedDate", () => {
    RECENT_TRANSACTIONS.forEach((txn) => {
      expect(typeof txn.amount).toBe("number");
      expect(txn.postedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });
});
