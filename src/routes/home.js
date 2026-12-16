// routes/home.js — GET /api/home
const express = require("express");
const { TOKEN, CUSTOMER, ACCOUNTS, RECENT_TRANSACTIONS } = require("../fixtures");
const { sendError } = require("../errors");

const router = express.Router();

router.get("/home", (req, res) => {
  const authHeader = req.get("Authorization") || "";
  const match = authHeader.match(/^Bearer (.+)$/);

  if (!match || match[1] !== TOKEN) {
    return sendError(res, 401, "Unauthorized");
  }

  return res.status(200).json({
    customer: CUSTOMER,
    accounts: ACCOUNTS,
    recentTransactions: RECENT_TRANSACTIONS,
  });
});

module.exports = router;
