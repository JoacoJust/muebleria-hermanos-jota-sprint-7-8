const { requireAdmin } = require("../middlewares/requireAdmin");

describe("requireAdmin", () => {
  let next;
  let res;

  beforeEach(() => {
    next = jest.fn();
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
  });

  test("llama a next cuando el usuario es admin", () => {
    requireAdmin({ user: { role: "admin" } }, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });

  test("responde 403 cuando el usuario es cliente", () => {
    requireAdmin({ user: { role: "cliente" } }, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "No tenés permisos para realizar esta acción",
      status: 403,
    });
  });

  test("responde 403 cuando no hay usuario autenticado", () => {
    requireAdmin({}, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "No tenés permisos para realizar esta acción",
      status: 403,
    });
  });

  test("responde 403 cuando el usuario no tiene rol", () => {
    requireAdmin({ user: {} }, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "No tenés permisos para realizar esta acción",
      status: 403,
    });
  });

  test("no confía en un role admin enviado en el body", () => {
    requireAdmin({ user: { role: "cliente" }, body: { role: "admin" } }, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "No tenés permisos para realizar esta acción",
      status: 403,
    });
  });
});
