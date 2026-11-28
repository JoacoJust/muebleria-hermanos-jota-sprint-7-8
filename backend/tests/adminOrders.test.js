const request = require("supertest");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

process.env.JWT_SECRET = process.env.JWT_SECRET || "local-only-test-secret-not-for-production";
env.jwtSecret = process.env.JWT_SECRET;

const app = require("../app");
const User = require("../models/User");
const Order = require("../models/Order");

const adminUser = { _id: "admin-id", role: "admin" };
const clienteUser = { _id: "cliente-id", role: "cliente" };
const ORDER_ID = "650000000000000000000001";

function crearVenta(datos = {}) {
  const venta = {
    _id: { toString: () => ORDER_ID },
    user: {
      _id: { toString: () => "user-1" },
      nombre: "Ana",
      email: "ana@example.com",
      role: "cliente",
    },
    items: [{ productId: 999, nombre: "Mesa", precio: 8000, cantidad: 2, imagen: "" }],
    subtotal: 16000,
    shipping: 5000,
    total: 21000,
    estado: "pendiente",
    createdAt: "2026-02-01T00:00:00.000Z",
    ...datos,
  };
  venta.save = jest.fn().mockImplementation(async () => venta);
  return venta;
}

function mockFindById(venta) {
  const populate = jest.fn().mockResolvedValue(venta);
  jest.spyOn(Order, "findById").mockReturnValue({ populate });
  return populate;
}

describe("Cambio de estado administrativo de ventas", () => {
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

  beforeEach(() => {
    jest.spyOn(User, "findById").mockResolvedValue(adminUser);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function patchEstado(user, id, body) {
    const peticion = request(apiServer).patch(`/api/admin/ventas/${id}/estado`);
    if (user) {
      peticion.set("Authorization", `Bearer ${jwt.sign({ id: user._id }, env.jwtSecret)}`);
    }
    return peticion.send(body);
  }

  test("admin cambia pendiente → pagado", async () => {
    const venta = crearVenta({ estado: "pendiente" });
    mockFindById(venta);

    const res = await patchEstado(adminUser, ORDER_ID, { estado: "pagado" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: { id: ORDER_ID, estado: "pagado", total: 21000 },
    });
    expect(venta.save).toHaveBeenCalledTimes(1);
  });

  test("admin cambia pagado → enviado", async () => {
    const venta = crearVenta({ estado: "pagado" });
    mockFindById(venta);

    const res = await patchEstado(adminUser, ORDER_ID, { estado: "enviado" });

    expect(res.status).toBe(200);
    expect(res.body.data.estado).toBe("enviado");
    expect(venta.save).toHaveBeenCalledTimes(1);
  });

  test("admin cambia enviado → entregado", async () => {
    const venta = crearVenta({ estado: "enviado" });
    mockFindById(venta);

    const res = await patchEstado(adminUser, ORDER_ID, { estado: "entregado" });

    expect(res.status).toBe(200);
    expect(res.body.data.estado).toBe("entregado");
    expect(venta.save).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["pendiente", "cancelado"],
    ["pagado", "cancelado"],
  ])("admin cancela una venta desde %s", async (estadoInicial, estadoFinal) => {
    const venta = crearVenta({ estado: estadoInicial });
    mockFindById(venta);

    const res = await patchEstado(adminUser, ORDER_ID, { estado: estadoFinal });

    expect(res.status).toBe(200);
    expect(res.body.data.estado).toBe(estadoFinal);
    expect(venta.save).toHaveBeenCalledTimes(1);
  });

  test("un cliente recibe 403", async () => {
    jest.spyOn(User, "findById").mockResolvedValue(clienteUser);

    const res = await patchEstado(clienteUser, ORDER_ID, { estado: "pagado" });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ success: false, status: 403 });
  });

  test("sin token recibe 401", async () => {
    const res = await patchEstado(null, ORDER_ID, { estado: "pagado" });

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, status: 401 });
  });

  test("pedido inexistente responde 404", async () => {
    mockFindById(null);

    const res = await patchEstado(adminUser, ORDER_ID, { estado: "pagado" });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Pedido no encontrado");
  });

  test("estado inválido responde 400 sin consultar el pedido", async () => {
    const findById = jest.spyOn(Order, "findById");

    const res = await patchEstado(adminUser, ORDER_ID, { estado: "invalido" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Estado no válido");
    expect(findById).not.toHaveBeenCalled();
  });

  test("estado ausente responde 400", async () => {
    const res = await patchEstado(adminUser, ORDER_ID, {});

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Falta el campo estado");
  });

  test("campos adicionales son rechazados", async () => {
    const res = await patchEstado(adminUser, ORDER_ID, { estado: "pagado", motivo: "test" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Campos no permitidos: motivo");
  });

  test("id de pedido inválido responde 400", async () => {
    const findById = jest.spyOn(Order, "findById");

    const res = await patchEstado(adminUser, "no-es-un-objectid", { estado: "pagado" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("El id del pedido no es válido");
    expect(findById).not.toHaveBeenCalled();
  });

  test("no permite retrocesos", async () => {
    const venta = crearVenta({ estado: "enviado" });
    mockFindById(venta);

    const res = await patchEstado(adminUser, ORDER_ID, { estado: "pendiente" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("No se puede cambiar el estado de enviado a pendiente");
    expect(venta.save).not.toHaveBeenCalled();
  });

  test.each(["pagado", "enviado", "pendiente"])(
    "un pedido cancelado no puede volver a %s",
    async (estadoDestino) => {
      const venta = crearVenta({ estado: "cancelado" });
      mockFindById(venta);

      const res = await patchEstado(adminUser, ORDER_ID, { estado: estadoDestino });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe(
        `No se puede cambiar el estado de cancelado a ${estadoDestino}`,
      );
      expect(venta.save).not.toHaveBeenCalled();
    },
  );

  test("entregado no puede volver a estados anteriores", async () => {
    const venta = crearVenta({ estado: "entregado" });
    mockFindById(venta);

    const res = await patchEstado(adminUser, ORDER_ID, { estado: "pagado" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("No se puede cambiar el estado de entregado a pagado");
    expect(venta.save).not.toHaveBeenCalled();
  });
});
