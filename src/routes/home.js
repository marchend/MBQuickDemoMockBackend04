// routes/home.js — GET /api/home
const express = require("express");
const { CUSTOMER, ACCOUNTS, RECENT_TRANSACTIONS } = require("../fixtures");
const { requireBearerToken } = require("../middleware/auth");

const router = express.Router();

router.get("/home", requireBearerToken, (req, res) => {
  return res.status(200).json({
    customer: CUSTOMER,
    accounts: ACCOUNTS,
    recentTransactions: RECENT_TRANSACTIONS,
  });
});

module.exports = router;
