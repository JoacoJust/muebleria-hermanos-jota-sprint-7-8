const request = require("supertest");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

process.env.JWT_SECRET = process.env.JWT_SECRET || "local-only-test-secret-not-for-production";
env.jwtSecret = process.env.JWT_SECRET;

const app = require("../app");
const User = require("../models/User");
const Product = require("../models/Product");

const adminUser = { _id: "admin-id", role: "admin" };
const clienteUser = { _id: "cliente-id", role: "cliente" };
const productoBase = {
  id: 100,
  nombre: "Mesa de prueba",
  categoria: "mesas",
  precio: 10000,
  descuento: 10,
  cantidad: 4,
  imagen: "/images/mesa-comedor-pampa.png",
  descripcion: "Producto de prueba",
  detalles: { material: "Madera" },
  activo: true,
};
const protectedRoutes = [
  ["post", "/api/admin/productos"],
  ["put", "/api/admin/productos/100"],
  ["patch", "/api/admin/productos/100/stock"],
  ["delete", "/api/admin/productos/100"],
];

describe("CRUD administrativo de productos", () => {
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

  function requestAs(user, method, path) {
    return request(apiServer)
      [method](path)
      .set("Authorization", `Bearer ${tokenFor(user)}`);
  }

  function authenticateAs(user) {
    jest.spyOn(User, "findById").mockResolvedValue(user);
  }

  function productDoc(datos = productoBase) {
    const doc = { ...datos };
    doc.save = jest.fn().mockResolvedValue(doc);
    doc.toObject = jest.fn(() => {
      const plano = {};
      Object.keys(datos).forEach((key) => {
        plano[key] = doc[key];
      });
      return plano;
    });
    return doc;
  }

  function cuerpoCreate(overrides = {}) {
    const cuerpo = { ...productoBase };
    delete cuerpo.activo;
    return { ...cuerpo, ...overrides };
  }

  test.each(protectedRoutes)("%s %s requiere autenticación", async (method, path) => {
    const res = await request(apiServer)[method](path);

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, status: 401 });
  });

  test.each(protectedRoutes)("%s %s rechaza a un cliente", async (method, path) => {
    authenticateAs(clienteUser);

    const res = await requestAs(clienteUser, method, path).send({});

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ success: false, status: 403 });
  });

  describe("con usuario admin", () => {
    beforeEach(() => {
      authenticateAs(adminUser);
    });

    test("crea un producto válido con precioFinal y sin campos arbitrarios", async () => {
      jest.spyOn(Product, "findOne").mockResolvedValue(null);
      const create = jest.spyOn(Product, "create").mockResolvedValue(productDoc());

      const res = await requestAs(adminUser, "post", "/api/admin/productos").send(cuerpoCreate());

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        id: 100,
        nombre: "Mesa de prueba",
        categoria: "mesas",
        precio: 10000,
        descuento: 10,
        cantidad: 4,
        precioFinal: 9000,
        enStock: true,
        activo: true,
      });
      expect(Product.findOne).toHaveBeenCalledWith({ id: 100 });
      expect(create).toHaveBeenCalledTimes(1);
      expect(create.mock.calls[0][0]).toMatchObject({ id: 100, nombre: "Mesa de prueba" });
      expect(create.mock.calls[0][0]).not.toHaveProperty("role");
    });

    test.each([
      { caso: "id inválido", body: cuerpoCreate({ id: 0 }) },
      { caso: "falta nombre", body: cuerpoCreate({ nombre: undefined }) },
      { caso: "precio negativo", body: cuerpoCreate({ precio: -1 }) },
      { caso: "descuento fuera de rango", body: cuerpoCreate({ descuento: 101 }) },
      { caso: "cantidad negativa", body: cuerpoCreate({ cantidad: -1 }) },
      { caso: "campo arbitrario", body: cuerpoCreate({ role: "admin" }) },
    ])("rechaza $caso al crear", async ({ body }) => {
      const findOne = jest.spyOn(Product, "findOne").mockResolvedValue(null);
      const create = jest.spyOn(Product, "create").mockResolvedValue(productDoc());

      const res = await requestAs(adminUser, "post", "/api/admin/productos").send(body);

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ success: false, status: 400 });
      expect(findOne).not.toHaveBeenCalled();
      expect(create).not.toHaveBeenCalled();
    });

    test("rechaza un id de producto duplicado", async () => {
      jest.spyOn(Product, "findOne").mockResolvedValue({ id: 100 });
      const create = jest.spyOn(Product, "create").mockResolvedValue(productDoc());

      const res = await requestAs(adminUser, "post", "/api/admin/productos").send(cuerpoCreate());

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Ya existe un producto con ese id");
      expect(create).not.toHaveBeenCalled();
    });

    test("editar producto recalcula precioFinal", async () => {
      const doc = productDoc({ ...productoBase, nombre: "Nombre viejo", precio: 10000 });
      jest.spyOn(Product, "findOne").mockResolvedValue(doc);

      const res = await requestAs(adminUser, "put", "/api/admin/productos/100").send({
        nombre: "Nombre nuevo",
        precio: 12000,
      });

      expect(res.status).toBe(200);
      expect(doc.nombre).toBe("Nombre nuevo");
      expect(doc.precio).toBe(12000);
      expect(doc.save).toHaveBeenCalledTimes(1);
      expect(res.body.data.precioFinal).toBe(10800);
      expect(Product.findOne).toHaveBeenCalledWith({ id: 100 });
    });

    test("rechaza descuento inválido al editar sin guardar", async () => {
      const doc = productDoc(productoBase);
      jest.spyOn(Product, "findOne").mockResolvedValue(doc);

      const res = await requestAs(adminUser, "put", "/api/admin/productos/100").send({
        descuento: -1,
      });

      expect(res.status).toBe(400);
      expect(doc.save).not.toHaveBeenCalled();
    });

    test("reactiva un producto desactivado con PUT", async () => {
      const doc = productDoc({ ...productoBase, activo: false });
      jest.spyOn(Product, "findOne").mockResolvedValue(doc);

      const res = await requestAs(adminUser, "put", "/api/admin/productos/100").send({
        activo: true,
      });

      expect(res.status).toBe(200);
      expect(doc.activo).toBe(true);
      expect(res.body.data.activo).toBe(true);
    });

    test.each([
      [0, false],
      [5, true],
    ])("establece stock en %i y actualiza enStock", async (cantidad, enStockEsperado) => {
      const doc = productDoc({ ...productoBase, cantidad: 3 });
      jest.spyOn(Product, "findOne").mockResolvedValue(doc);

      const res = await requestAs(adminUser, "patch", "/api/admin/productos/100/stock").send({
        cantidad,
      });

      expect(res.status).toBe(200);
      expect(doc.cantidad).toBe(cantidad);
      expect(doc.save).toHaveBeenCalledTimes(1);
      expect(res.body.data.enStock).toBe(enStockEsperado);
    });

    test("rechaza stock negativo sin guardar", async () => {
      const doc = productDoc(productoBase);
      jest.spyOn(Product, "findOne").mockResolvedValue(doc);

      const res = await requestAs(adminUser, "patch", "/api/admin/productos/100/stock").send({
        cantidad: -1,
      });

      expect(res.status).toBe(400);
      expect(doc.save).not.toHaveBeenCalled();
    });

    test("desactiva un producto sin borrarlo físicamente", async () => {
      const doc = productDoc(productoBase);
      jest.spyOn(Product, "findOne").mockResolvedValue(doc);
      const deleteOne = jest.spyOn(Product, "deleteOne");

      const res = await requestAs(adminUser, "delete", "/api/admin/productos/100");

      expect(res.status).toBe(200);
      expect(doc.activo).toBe(false);
      expect(doc.save).toHaveBeenCalledTimes(1);
      expect(res.body.data.activo).toBe(false);
      expect(deleteOne).not.toHaveBeenCalled();
    });

    test.each([
      ["put", "/api/admin/productos/999", { nombre: "Inexistente" }],
      ["patch", "/api/admin/productos/999/stock", { cantidad: 1 }],
      ["delete", "/api/admin/productos/999", undefined],
    ])("devuelve 404 si el producto no existe en %s", async (method, path, body) => {
      jest.spyOn(Product, "findOne").mockResolvedValue(null);

      let peticion = requestAs(adminUser, method, path);
      if (body) {
        peticion = peticion.send(body);
      }

      const res = await peticion;

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ success: false, status: 404 });
    });
  });
});
