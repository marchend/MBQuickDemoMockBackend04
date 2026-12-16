// server.js — the only file that calls listen().
const app = require("./src/app");

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`MBQuickDemoMockBackend listening on port ${PORT}`);
});
