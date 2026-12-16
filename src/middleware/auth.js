// middleware/auth.js — requireBearerToken: the one bearer-token check any
// route needing the fixed demo token applies. Reads Authorization, requires
// the exact "Bearer <token>" scheme (no scheme, the wrong scheme, or no
// token at all all fail the same way), and compares the captured token to
// fixtures.TOKEN by exact string equality. Not a JWT — no decoding, no
// expiry, no claims.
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
