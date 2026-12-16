// app.js — builds and exports the Express app. Never calls listen().
const express = require("express");
const loginRouter = require("./routes/login");
const homeRouter = require("./routes/home");
const { sendError } = require("./errors");

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api", loginRouter);
  app.use("/api", homeRouter);

  // body-parser throws a SyntaxError (`type: "entity.parse.failed"`) on a
  // malformed JSON body. With no error-handling middleware registered,
  // Express's default handler answered that with an HTML page — plus a stack
  // trace outside NODE_ENV=production — which breaks the single
  // { "error": "<message>" } shape src/errors.js and openapi.yaml pin for
  // every error response. Anything else is passed along untouched.
  app.use((err, req, res, next) => {
    if (err && err.type === "entity.parse.failed") {
      return sendError(res, 400, "Request body must be valid JSON.");
    }
    return next(err);
  });

  return app;
}

module.exports = createApp();
