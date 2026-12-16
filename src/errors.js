// errors.js — the one shape every error response takes: { "error": "<message>" }.

function sendError(res, status, message) {
  return res.status(status).json({ error: message });
}

module.exports = { sendError };
