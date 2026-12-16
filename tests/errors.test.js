// errors.test.js — asserts the shared error helper every future route will
// import (src/errors.js) always produces { "error": "<message>" } with the
// caller-supplied HTTP status code.
const { sendError } = require("../src/errors");

function makeFakeRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe("src/errors sendError", () => {
  it("sets the given status code", () => {
    const res = makeFakeRes();

    sendError(res, 400, "Username and password are required.");

    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("sends the { error: message } body shape", () => {
    const res = makeFakeRes();

    sendError(res, 401, "Unauthorized");

    expect(res.json).toHaveBeenCalledWith({ error: "Unauthorized" });
  });

  it("works for any status/message pair", () => {
    const res = makeFakeRes();

    sendError(res, 404, "Not found");

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: "Not found" });
  });
});
