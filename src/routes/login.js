// routes/login.js — POST /api/login
const express = require("express");
const { CREDENTIALS, TOKEN, CUSTOMER } = require("../fixtures");
const { sendError } = require("../errors");

const router = express.Router();

router.post("/login", (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return sendError(res, 400, "Username and password are required.");
  }

  const usernameMatches =
    String(username).trim().toLowerCase() === CREDENTIALS.username.toLowerCase();
  const passwordMatches = password === CREDENTIALS.password;

  if (!usernameMatches || !passwordMatches) {
    return sendError(res, 401, "Incorrect username or password.");
  }

  return res.status(200).json({
    token: TOKEN,
    customerId: CUSTOMER.customerId,
    firstName: CUSTOMER.firstName,
  });
});

module.exports = router;
