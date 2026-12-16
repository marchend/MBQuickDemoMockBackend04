// app.js — builds and exports the Express app. Never calls listen().
const express = require("express");
const loginRouter = require("./routes/login");
const homeRouter = require("./routes/home");

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api", loginRouter);
  app.use("/api", homeRouter);
  return app;
}

module.exports = createApp();
