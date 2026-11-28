const request = require("supertest");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

process.env.JWT_SECRET = process.env.JWT_SECRET || "local-only-test-secret-not-for-production";
env.jwtSecret = process.env.JWT_SECRET;

const app = require("../app");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");

const adminUser = { _id: "admin-id", role: "admin" };
const clienteUser = { _id: "cliente-id", role: "cliente" };
const adminPaths = [
  "/api/admin/resumen",
  "/api/admin/usuarios",
  "/api/admin/productos",
  "/api/admin/ventas",
];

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

  function getAs(user, path) {
    return request(apiServer)
      .get(path)
      .set("Authorization", `Bearer ${tokenFor(user)}`);
  }

  function authenticateAs(user) {
    jest.spyOn(User, "findById").mockResolvedValue(user);
  }

  function mockFind(model, results) {
    jest.spyOn(model, "find").mockReturnValue({
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(results),
    });
  }

  test.each(adminPaths)("%s requiere autenticación", async (path) => {
    const res = await request(apiServer).get(path);

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, status: 401 });
  });

  test.each(adminPaths)("%s rechaza a un usuario con role cliente", async (path) => {
    authenticateAs(clienteUser);

    const res = await getAs(clienteUser, path);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      success: false,
      message: "No tenés permisos para realizar esta acción",
      status: 403,
    });
  });

  describe("con usuario admin", () => {
    beforeEach(() => {
      authenticateAs(adminUser);
    });

    test("GET /api/admin/resumen devuelve contadores e ingresos", async () => {
      jest.spyOn(User, "countDocuments").mockResolvedValue(3);
      jest.spyOn(Product, "countDocuments").mockResolvedValue(12);
      jest
        .spyOn(Order, "countDocuments")
        .mockResolvedValueOnce(5)
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(3);
      jest.spyOn(Order, "aggregate").mockResolvedValue([{ _id: null, total: 21000 }]);

      const res = await getAs(adminUser, "/api/admin/resumen");

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        success: true,
        data: {
          totalUsuarios: 3,
          totalProductos: 12,
          totalPedidos: 5,
          pedidosPendientes: 2,
          pedidosConfirmados: 3,
          ingresosTotales: 21000,
        },
      });
      expect(Order.aggregate).toHaveBeenCalledWith([
        { $match: { estado: { $in: ["pagado", "enviado", "entregado"] } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]);
    });

    test("GET /api/admin/usuarios lista usuarios sin password y aplica búsqueda", async () => {
      jest.spyOn(User, "countDocuments").mockResolvedValue(1);
      mockFind(User, [
        {
          _id: { toString: () => "user-1" },
          nombre: "Ana",
          email: "ana@example.com",
          role: "cliente",
          createdAt: "2026-01-01T00:00:00.000Z",
          password: "hash-secreto",
        },
      ]);

      const res = await getAs(adminUser, "/api/admin/usuarios?q=ana");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(1);
      expect(res.body.data[0]).toEqual({
        id: "user-1",
        nombre: "Ana",
        email: "ana@example.com",
        role: "cliente",
        createdAt: "2026-01-01T00:00:00.000Z",
      });
      expect(res.body.data[0].password).toBeUndefined();
      expect(res.body.pagination).toEqual({ page: 1, limit: 20, total: 1 });
      expect(User.find).toHaveBeenCalledWith({
        $or: [
          { nombre: { $regex: "ana", $options: "i" } },
          { email: { $regex: "ana", $options: "i" } },
        ],
      });
    });

    test("GET /api/admin/productos lista desde MongoDB con precioFinal", async () => {
      jest.spyOn(Product, "countDocuments").mockResolvedValue(1);
      mockFind(Product, [
        {
          _id: { toString: () => "mongo-id" },
          id: 999,
          nombre: "Mesa de prueba",
          categoria: "mesas",
          precio: 10000,
          descuento: 20,
          imagen: "/images/mesa-comedor-pampa.png",
          descripcion: "Producto admin",
          detalles: {},
          enStock: true,
          cantidad: 5,
        },
      ]);

      const res = await getAs(adminUser, "/api/admin/productos");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(1);
      expect(res.body.data[0]).toMatchObject({
        id: 999,
        nombre: "Mesa de prueba",
        categoria: "mesas",
        precio: 10000,
        descuento: 20,
        cantidad: 5,
        enStock: true,
        precioFinal: 8000,
      });
      expect(res.body.data[0]._id).toBeUndefined();
      expect(res.body.pagination).toEqual({ page: 1, limit: 20, total: 1 });
    });

    test("GET /api/admin/ventas lista pedidos filtrados por estado", async () => {
      jest.spyOn(Order, "countDocuments").mockResolvedValue(1);
      mockFind(Order, [
        {
          _id: { toString: () => "order-1" },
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
          estado: "pagado",
          createdAt: "2026-02-01T00:00:00.000Z",
        },
      ]);

      const res = await getAs(adminUser, "/api/admin/ventas?estado=pagado");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(1);
      expect(res.body.data[0]).toMatchObject({
        id: "order-1",
        usuario: {
          id: "user-1",
          nombre: "Ana",
          email: "ana@example.com",
          role: "cliente",
        },
        envio: 5000,
        total: 21000,
        estado: "pagado",
        createdAt: "2026-02-01T00:00:00.000Z",
      });
      expect(res.body.data[0].items).toHaveLength(1);
      expect(Order.find).toHaveBeenCalledWith({ estado: "pagado" });
    });

    test("valida límites de paginación y estados", async () => {
      const badLimit = await getAs(adminUser, "/api/admin/usuarios?limit=1000");
      const badEstado = await getAs(adminUser, "/api/admin/ventas?estado=invalido");

      expect(badLimit.status).toBe(400);
      expect(badLimit.body).toMatchObject({ success: false, status: 400 });
      expect(badEstado.status).toBe(400);
      expect(badEstado.body).toMatchObject({ success: false, status: 400 });
    });
  });
});
