const request = require("supertest");
const mongoose = require("mongoose");
const env = require("../config/env");

process.env.JWT_SECRET = process.env.JWT_SECRET || "local-only-test-secret-not-for-production";
env.jwtSecret = process.env.JWT_SECRET;

const app = require("../app");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");

const testEmail = `sprint8-${process.pid}@example.com`;
const escalationEmail = `sprint8-role-${process.pid}@example.com`;
const testProductId = 999999;
const describeWithMongo = process.env.TEST_MONGODB_URI ? describe : describe.skip;

describeWithMongo("Sprint 8: autenticación y pedidos", () => {
  let apiServer;
  let userId;
  let token;

  beforeAll(async () => {
    await mongoose.connect(process.env.TEST_MONGODB_URI);
    await User.deleteOne({ email: testEmail });
    await User.deleteOne({ email: escalationEmail });
    await Product.deleteOne({ id: testProductId });
    await Product.create({
      id: testProductId,
      nombre: "Producto de integración",
      categoria: "mesas",
      precio: 10000,
      descuento: 20,
      imagen: "/images/silla-trabajo-belgrano.png",
      descripcion: "Producto reservado para pruebas",
      cantidad: 5,
      enStock: true,
    });
    apiServer = app.listen(0);
    await new Promise((resolve) => apiServer.once("listening", resolve));
  });

  afterAll(async () => {
    if (apiServer) {
      const closed = new Promise((resolve, reject) =>
        apiServer.close((error) => (error ? reject(error) : resolve())),
      );
      apiServer.closeAllConnections();
      await closed;
    }
    if (userId) {
      await Order.deleteMany({ user: userId });
      await User.deleteOne({ _id: userId });
    }
    await User.deleteOne({ email: escalationEmail });
    await Product.deleteOne({ id: testProductId });
    await mongoose.disconnect();
  });

  test("registra, autentica, restaura sesión y calcula el pedido con precios de MongoDB", async () => {
    const registerResponse = await request(apiServer).post("/api/auth/register").send({
      nombre: "Cliente de prueba",
      email: testEmail,
      password: "clave-segura-123",
    });

    expect(registerResponse.status).toBe(201);
    expect(registerResponse.body.success).toBe(true);
    expect(registerResponse.body.data.user).toMatchObject({
      nombre: "Cliente de prueba",
      email: testEmail,
      role: "cliente",
    });
    expect(registerResponse.body.data.user.password).toBeUndefined();
    userId = registerResponse.body.data.user.id;

    const storedUser = await User.findById(userId).select("+password");
    expect(storedUser.password).not.toBe("clave-segura-123");
    expect(storedUser.password).toMatch(/^\$2[aby]\$/);
    expect(storedUser.role).toBe("cliente");

    const invalidLogin = await request(apiServer)
      .post("/api/auth/login")
      .send({ email: testEmail, password: "incorrecta" });
    expect(invalidLogin.status).toBe(401);
    expect(invalidLogin.body.message).toBe("Credenciales inválidas");

    const loginResponse = await request(apiServer)
      .post("/api/auth/login")
      .send({ email: testEmail, password: "clave-segura-123" });
    expect(loginResponse.status).toBe(200);
    token = loginResponse.body.data.token;
    expect(loginResponse.body.data.user).toMatchObject({
      email: testEmail,
      role: "cliente",
    });
    expect(loginResponse.body.data.user.password).toBeUndefined();

    const meResponse = await request(apiServer)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(meResponse.status).toBe(200);
    expect(meResponse.body.data.user).toMatchObject({
      email: testEmail,
      role: "cliente",
    });

    const orderResponse = await request(apiServer)
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({ items: [{ product: testProductId, cantidad: 2, precio: 1 }], total: 1 });

    expect(orderResponse.status).toBe(201);
    expect(orderResponse.body.data.order.subtotal).toBe(16000);
    expect(orderResponse.body.data.order.shipping).toBe(5000);
    expect(orderResponse.body.data.order.total).toBe(21000);
    expect(orderResponse.body.data.order.items[0].precio).toBe(8000);

    const ordersResponse = await request(apiServer)
      .get("/api/orders/mine")
      .set("Authorization", `Bearer ${token}`);
    expect(ordersResponse.status).toBe(200);
    expect(ordersResponse.body.count).toBe(1);
    expect(ordersResponse.body.data[0].total).toBe(21000);
  });

  test("ignora el role enviado desde el registro público", async () => {
    const registerResponse = await request(apiServer).post("/api/auth/register").send({
      nombre: "Intento de administrador",
      email: escalationEmail,
      password: "clave-segura-123",
      role: "admin",
    });

    expect(registerResponse.status).toBe(201);
    expect(registerResponse.body.data.user).toMatchObject({
      email: escalationEmail,
      role: "cliente",
    });

    const storedUser = await User.findOne({ email: escalationEmail });
    expect(storedUser.role).toBe("cliente");
  });

  test("rechaza cantidades inválidas y pedidos sin autorización", async () => {
    const unauthorized = await request(apiServer).get("/api/orders/mine");
    expect(unauthorized.status).toBe(401);

    const invalidOrder = await request(apiServer)
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({ items: [{ product: testProductId, cantidad: 0 }] });
    expect(invalidOrder.status).toBe(400);
  });
});
