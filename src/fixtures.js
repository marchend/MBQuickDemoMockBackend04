// fixtures.js — THE source of truth for all demo data.
// Routes look data up here; they never return a literal response body.
// Change this file, restart the server, and the app shows the new numbers.

const CREDENTIALS = {
  username: "bankuser.one@acmebank.com",
  password: "Password123",
};

const TOKEN = "mock-token-cust-1002";

const CUSTOMER = {
  customerId: "cust-1002",
  firstName: "Bankuser",
  lastName: "One",
  phone: "+1-647-555-0198",
  authProvider: "Okta",
};

const ACCOUNTS = [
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
];

const RECENT_TRANSACTIONS = [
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
];

module.exports = {
  CREDENTIALS,
  TOKEN,
  CUSTOMER,
  ACCOUNTS,
  RECENT_TRANSACTIONS,
};
