// middleware/auth.js — requireBearerToken: the one bearer-token check any
// route needing the fixed demo token applies. Reads Authorization, requires
// the exact "Bearer <token>" scheme (no scheme, the wrong scheme, or no
// token at all all fail the same way), and compares the captured token to
// fixtures.TOKEN by exact string equality. Not a JWT — no decoding, no
// expiry, no claims.
//
// The scheme match is case-SENSITIVE, which RFC 7235 does not require: §5.1
// pins the iOS client to `Authorization: Bearer <token>`, so `bearer <token>`
// is deliberately a 401 here (pinned in tests/home.test.js). Widen the regex
// to /^Bearer /i if a real client ever needs the RFC's leniency.
const { TOKEN } = require("../fixtures");
const { sendError } = require("../errors");

function requireBearerToken(req, res, next) {
  const authHeader = req.get("Authorization") || "";
  const match = authHeader.match(/^Bearer (.+)$/);

  if (!match || match[1] !== TOKEN) {
    return sendError(res, 401, "Unauthorized");
  }

  return next();
}

module.exports = { requireBearerToken };
