const request = require("supertest");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

process.env.JWT_SECRET = process.env.JWT_SECRET || "local-only-test-secret-not-for-production";
env.jwtSecret = process.env.JWT_SECRET;

const app = require("../app");
const User = require("../models/User");

const adminUser = { _id: "admin-id", role: "admin" };
const clienteUser = { _id: "cliente-id", role: "cliente" };

describe("Rutas administrativas", () => {
  let apiServer;

  beforeAll(async () => {
    apiServer = app.listen(0);
    await new Promise((resolve) => apiServer.once("listening", resolve));
  });

  afterAll(async () => {
    const closed = new Promise((resolve, reject) =>
      apiServer.close((error) => (error ? reject(error) : resolve())),
    );
    apiServer.closeAllConnections();
    await closed;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function tokenFor(user) {
    return jwt.sign({ id: user._id }, env.jwtSecret);
  }

  function getAs(user) {
    return request(apiServer)
      .get("/api/admin")
      .set("Authorization", `Bearer ${tokenFor(user)}`);
  }

  test("requiere autenticación", async () => {
    const res = await request(apiServer).get("/api/admin");

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, status: 401 });
  });

  test("rechaza a un usuario con role cliente", async () => {
    jest.spyOn(User, "findById").mockResolvedValue(clienteUser);

    const res = await getAs(clienteUser);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      message: "No tenés permisos para realizar esta acción",
      status: 403,
    });
    expect(User.findById).toHaveBeenCalledWith(clienteUser._id);
  });

  test("permite a un usuario con role admin", async () => {
    jest.spyOn(User, "findById").mockResolvedValue(adminUser);

    const res = await getAs(adminUser);

    expect(res.status).toBe(200);
    expect(User.findById).toHaveBeenCalledWith(adminUser._id);
  });

  test("la respuesta administrativa incluye success: true", async () => {
    jest.spyOn(User, "findById").mockResolvedValue(adminUser);

    const res = await getAs(adminUser);

    expect(res.body).toEqual({
      success: true,
      message: "Acceso administrativo autorizado",
    });
  });
});
