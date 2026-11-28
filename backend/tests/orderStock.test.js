const request = require("supertest");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

process.env.JWT_SECRET = process.env.JWT_SECRET || "local-only-test-secret-not-for-production";
env.jwtSecret = process.env.JWT_SECRET;

const app = require("../app");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");

const cliente = { _id: "cliente-id", role: "cliente" };
const token = jwt.sign({ id: cliente._id }, env.jwtSecret);

function producto(datos) {
  return { imagen: "/images/mesa.png", activo: true, descuento: 0, ...datos };
}

function mockProductFind(productos) {
  const query = { lean: jest.fn().mockResolvedValue(productos) };
  jest.spyOn(Product, "find").mockReturnValue(query);
  return query;
}

function mockOrderCreate() {
  return jest
    .spyOn(Order, "create")
    .mockImplementation(async (datos) => ({ _id: "order-1", ...datos }));
}

describe("Descuento de stock al crear pedidos", () => {
  let apiServer;

  beforeAll(async () => {
    jest.spyOn(User, "findById").mockResolvedValue(cliente);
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
    jest.spyOn(User, "findById").mockResolvedValue(cliente);
  });

  function postOrder(body) {
    return request(apiServer)
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .send(body);
  }

  test("compra exitosa descuenta stock con actualización condicional", async () => {
    mockProductFind([
      producto({
        _id: "prod-1",
        id: 1,
        nombre: "Mesa de prueba",
        categoria: "mesas",
        precio: 10000,
        descuento: 10,
        cantidad: 5,
      }),
    ]);
    const updateOne = jest.spyOn(Product, "updateOne").mockResolvedValue({ matchedCount: 1 });
    const create = mockOrderCreate();

    const res = await postOrder({
      items: [{ product: 1, cantidad: 2, precio: 1, stock: 999 }],
    });

    expect(res.status).toBe(201);
    expect(Product.find).toHaveBeenCalledWith({ id: { $in: [1] } });
    expect(updateOne).toHaveBeenCalledWith(
      { _id: "prod-1", activo: { $ne: false }, cantidad: { $gte: 2 } },
      { $inc: { cantidad: -2 } },
    );
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        user: cliente._id,
        subtotal: 18000,
        shipping: 5000,
        total: 23000,
      }),
    );
    expect(res.body.data.order.items[0]).toMatchObject({
      productId: 1,
      nombre: "Mesa de prueba",
      precio: 9000,
      cantidad: 2,
    });
  });

  test("compra de varios productos descuenta cada stock", async () => {
    mockProductFind([
      producto({ _id: "prod-1", id: 1, nombre: "Mesa", precio: 10000, cantidad: 3 }),
      producto({
        _id: "prod-2",
        id: 2,
        nombre: "Silla",
        precio: 20000,
        descuento: 10,
        cantidad: 4,
      }),
    ]);
    const updateOne = jest.spyOn(Product, "updateOne").mockResolvedValue({ matchedCount: 1 });
    mockOrderCreate();

    const res = await postOrder({
      items: [
        { product: 1, cantidad: 2 },
        { product: 2, cantidad: 1 },
      ],
    });

    expect(res.status).toBe(201);
    expect(updateOne).toHaveBeenCalledTimes(2);
    expect(updateOne).toHaveBeenNthCalledWith(
      1,
      { _id: "prod-1", activo: { $ne: false }, cantidad: { $gte: 2 } },
      { $inc: { cantidad: -2 } },
    );
    expect(updateOne).toHaveBeenNthCalledWith(
      2,
      { _id: "prod-2", activo: { $ne: false }, cantidad: { $gte: 1 } },
      { $inc: { cantidad: -1 } },
    );
    expect(res.body.data.order.total).toBe(43000);
  });

  test("stock insuficiente rechaza la compra sin crear pedido ni descontar", async () => {
    mockProductFind([
      producto({ _id: "prod-1", id: 1, nombre: "Mesa", precio: 10000, cantidad: 1 }),
    ]);
    const updateOne = jest.spyOn(Product, "updateOne").mockResolvedValue({ matchedCount: 1 });
    const create = mockOrderCreate();

    const res = await postOrder({ items: [{ product: 1, cantidad: 2 }] });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("No hay stock suficiente de Mesa");
    expect(create).not.toHaveBeenCalled();
    expect(updateOne).not.toHaveBeenCalled();
  });

  test("producto inexistente responde 404 y no crea pedido", async () => {
    mockProductFind([]);
    const updateOne = jest.spyOn(Product, "updateOne").mockResolvedValue({ matchedCount: 1 });
    const create = mockOrderCreate();

    const res = await postOrder({ items: [{ product: 999, cantidad: 1 }] });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Producto no encontrado");
    expect(create).not.toHaveBeenCalled();
    expect(updateOne).not.toHaveBeenCalled();
  });

  test("producto inactivo rechaza la compra", async () => {
    mockProductFind([
      producto({
        _id: "prod-1",
        id: 1,
        nombre: "Mesa",
        precio: 10000,
        cantidad: 5,
        activo: false,
      }),
    ]);
    const updateOne = jest.spyOn(Product, "updateOne").mockResolvedValue({ matchedCount: 1 });
    const create = mockOrderCreate();

    const res = await postOrder({ items: [{ product: 1, cantidad: 1 }] });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("El producto Mesa no está disponible");
    expect(create).not.toHaveBeenCalled();
    expect(updateOne).not.toHaveBeenCalled();
  });

  test("cantidad inválida rechaza la compra antes de consultar MongoDB", async () => {
    const find = jest.spyOn(Product, "find");
    const updateOne = jest.spyOn(Product, "updateOne");
    const create = mockOrderCreate();

    const res = await postOrder({ items: [{ product: 1, cantidad: 0 }] });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Las cantidades deben ser enteros mayores a cero");
    expect(find).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    expect(updateOne).not.toHaveBeenCalled();
  });

  test("stock exacto deja lugar a una compra y descuenta hasta cero", async () => {
    mockProductFind([
      producto({ _id: "prod-1", id: 1, nombre: "Mesa", precio: 10000, cantidad: 2 }),
    ]);
    const updateOne = jest.spyOn(Product, "updateOne").mockResolvedValue({ matchedCount: 1 });
    mockOrderCreate();

    const res = await postOrder({ items: [{ product: 1, cantidad: 2 }] });

    expect(res.status).toBe(201);
    expect(updateOne).toHaveBeenCalledWith(
      { _id: "prod-1", activo: { $ne: false }, cantidad: { $gte: 2 } },
      { $inc: { cantidad: -2 } },
    );
  });

  test("multi-producto con uno sin stock no crea pedido ni descuenta nada", async () => {
    mockProductFind([
      producto({ _id: "prod-1", id: 1, nombre: "Mesa", precio: 10000, cantidad: 5 }),
      producto({ _id: "prod-2", id: 2, nombre: "Silla", precio: 10000, cantidad: 1 }),
    ]);
    const updateOne = jest.spyOn(Product, "updateOne").mockResolvedValue({ matchedCount: 1 });
    const create = mockOrderCreate();

    const res = await postOrder({
      items: [
        { product: 1, cantidad: 1 },
        { product: 2, cantidad: 2 },
      ],
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("No hay stock suficiente de Silla");
    expect(create).not.toHaveBeenCalled();
    expect(updateOne).not.toHaveBeenCalled();
  });

  test("si la actualización atómica falla por concurrencia se revierte y borra el pedido", async () => {
    mockProductFind([
      producto({ _id: "prod-1", id: 1, nombre: "Mesa", precio: 10000, cantidad: 5 }),
      producto({ _id: "prod-2", id: 2, nombre: "Silla", precio: 10000, cantidad: 5 }),
    ]);
    const updateOne = jest
      .spyOn(Product, "updateOne")
      .mockResolvedValueOnce({ matchedCount: 1 })
      .mockResolvedValueOnce({ matchedCount: 0 })
      .mockResolvedValueOnce({ matchedCount: 1 });
    const deleteOne = jest.spyOn(Order, "deleteOne").mockResolvedValue({ deletedCount: 1 });
    mockOrderCreate();

    const res = await postOrder({
      items: [
        { product: 1, cantidad: 2 },
        { product: 2, cantidad: 2 },
      ],
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("No hay stock suficiente de Silla");
    expect(deleteOne).toHaveBeenCalledWith({ _id: "order-1" });
    expect(updateOne).toHaveBeenNthCalledWith(3, { _id: "prod-1" }, { $inc: { cantidad: 2 } });
  });

  test("si falla la creación del pedido no se toca el stock", async () => {
    mockProductFind([
      producto({ _id: "prod-1", id: 1, nombre: "Mesa", precio: 10000, cantidad: 5 }),
    ]);
    const updateOne = jest.spyOn(Product, "updateOne").mockResolvedValue({ matchedCount: 1 });
    jest.spyOn(Order, "create").mockRejectedValue(new Error("Fallo al crear el pedido"));

    const res = await postOrder({ items: [{ product: 1, cantidad: 1 }] });

    expect(res.status).toBe(500);
    expect(updateOne).not.toHaveBeenCalled();
  });

  test("IDs duplicados se consolidan en una sola línea y un solo descuento", async () => {
    mockProductFind([
      producto({ _id: "prod-1", id: 1, nombre: "Mesa", precio: 10000, cantidad: 5 }),
    ]);
    const updateOne = jest.spyOn(Product, "updateOne").mockResolvedValue({ matchedCount: 1 });
    const create = mockOrderCreate();

    const res = await postOrder({
      items: [
        { product: 1, cantidad: 2 },
        { product: 1, cantidad: 3 },
      ],
    });

    expect(res.status).toBe(201);
    expect(updateOne).toHaveBeenCalledTimes(1);
    expect(updateOne).toHaveBeenCalledWith(
      { _id: "prod-1", activo: { $ne: false }, cantidad: { $gte: 5 } },
      { $inc: { cantidad: -5 } },
    );
    expect(create.mock.calls[0][0].items).toHaveLength(1);
    expect(create.mock.calls[0][0].items[0].cantidad).toBe(5);
  });
});
