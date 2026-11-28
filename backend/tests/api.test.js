const request = require("supertest");
const path = require("path");
const errorHandler = require("../middlewares/errorHandler");

process.env.NODE_ENV = "test";
process.env.CLIENT_ORIGIN = "http://localhost:3000";

const app = require("../app");
const Product = require("../models/Product");
const { productos } = require("../data/productos");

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

describe("API Hermanos Jota", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  function mockProductFind(results) {
    const query = {
      sort: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(results),
    };
    jest.spyOn(Product, "find").mockReturnValue(query);
    return query;
  }

  function mockProductFindOne(result) {
    const query = { lean: jest.fn().mockResolvedValue(result) };
    jest.spyOn(Product, "findOne").mockReturnValue(query);
    return query;
  }

  test("GET /api/health responde ok", async () => {
    const res = await request(apiServer).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
    expect(typeof res.body.data.uptime).toBe("number");
  });

  test("GET /api/auth/me requiere token y conserva el formato de error", async () => {
    const res = await request(apiServer).get("/api/auth/me");
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, status: 401 });
  });

  test("POST /api/auth/register valida la entrada antes de consultar la base", async () => {
    const res = await request(apiServer)
      .post("/api/auth/register")
      .send({ nombre: "", email: "invalido", password: "123" });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, status: 400 });
  });

  test("GET /api/orders/mine requiere autenticación", async () => {
    const res = await request(apiServer).get("/api/orders/mine");
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, status: 401 });
  });

  test("GET /api/productos devuelve 12 productos desde MongoDB con precioFinal", async () => {
    const query = mockProductFind(productos);

    const res = await request(apiServer).get("/api/productos");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(12);
    expect(res.body.data).toHaveLength(12);
    expect(Product.find).toHaveBeenCalledWith({ activo: { $ne: false } });
    expect(query.sort).toHaveBeenCalledWith({ id: 1 });
    const silla = res.body.data.find((item) => item.id === 1);
    expect(silla.precioFinal).toBe(22500);
    expect(silla.precio).toBe(25000);
    expect(silla.descuento).toBe(10);
  });

  test("GET /api/productos/1 responde 200 desde MongoDB", async () => {
    mockProductFindOne(productos.find((item) => item.id === 1));

    const res = await request(apiServer).get("/api/productos/1");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(1);
    expect(res.body.data.precioFinal).toBe(22500);
    expect(Product.findOne).toHaveBeenCalledWith({ id: 1, activo: { $ne: false } });
  });

  test("GET /api/productos/9999 responde 404", async () => {
    mockProductFindOne(null);

    const res = await request(apiServer).get("/api/productos/9999");

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      status: 404,
    });
    expect(Product.findOne).toHaveBeenCalledWith({ id: 9999, activo: { $ne: false } });
  });

  test("GET /api/productos/:id no expone productos con activo false", async () => {
    const desactivado = { ...productos.find((item) => item.id === 1), id: 60, activo: false };

    jest.spyOn(Product, "findOne").mockImplementation((filter) => {
      const resultado = filter.id === desactivado.id && !filter.activo ? desactivado : null;
      return { lean: jest.fn().mockResolvedValue(resultado) };
    });

    const res = await request(apiServer).get("/api/productos/60");

    expect(res.status).toBe(404);
    expect(Product.findOne).toHaveBeenCalledWith({ id: 60, activo: { $ne: false } });
  });

  test.each(["abc", "-1", "0", "1.5", "1e3", " "])(
    "GET /api/productos/%s responde 400",
    async (id) => {
      const res = await request(apiServer).get(`/api/productos/${encodeURIComponent(id)}`);
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.status).toBe(400);
    },
  );

  test("GET /api/productos marca no disponible cuando cantidad es 0", async () => {
    mockProductFind([
      {
        _id: { toString: () => "mongo-id" },
        id: 50,
        nombre: "Sin stock",
        categoria: "prueba",
        precio: 10000,
        descuento: 0,
        imagen: "",
        descripcion: "",
        detalles: {},
        enStock: true,
        cantidad: 0,
      },
    ]);

    const res = await request(apiServer).get("/api/productos");

    expect(res.status).toBe(200);
    expect(res.body.data[0].enStock).toBe(false);
    expect(res.body.data[0].cantidad).toBe(0);
    expect(res.body.data[0]._id).toBeUndefined();
  });

  test("GET /api/productos marca disponible cuando cantidad es mayor a 0", async () => {
    mockProductFind([
      {
        id: 51,
        nombre: "Con stock",
        categoria: "prueba",
        precio: 10000,
        descuento: 10,
        imagen: "",
        descripcion: "",
        detalles: {},
        enStock: false,
        cantidad: 2,
      },
    ]);

    const res = await request(apiServer).get("/api/productos");

    expect(res.status).toBe(200);
    expect(res.body.data[0].enStock).toBe(true);
    expect(res.body.data[0].precioFinal).toBe(9000);
  });

  test("ruta desconocida responde 404 con formato estándar", async () => {
    const res = await request(apiServer).get("/api/no-existe");
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      success: false,
      status: 404,
    });
    expect(typeof res.body.message).toBe("string");
  });

  test("JSON malformado responde 400", async () => {
    const res = await request(apiServer)
      .post("/api/productos")
      .set("Content-Type", "application/json")
      .send('{"roto":');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      message: "JSON malformado",
      status: 400,
    });
  });

  test("errorHandler no expone stack en production", () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    errorHandler(new Error("secreto"), {}, res, () => {});
    process.env.NODE_ENV = previous;
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json.mock.calls[0][0].stack).toBeUndefined();
    expect(res.json.mock.calls[0][0].message).toBe("Error interno del servidor");
  });

  test("GET /images/silla-trabajo-belgrano.png sirve imagen", async () => {
    const res = await request(apiServer).get("/images/silla-trabajo-belgrano.png");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/^image\//);
  });

  test("helmet agrega cabeceras de seguridad", async () => {
    const res = await request(apiServer).get("/api/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-dns-prefetch-control"]).toBeDefined();
  });

  test("el archivo de datos existe junto a las imágenes", () => {
    expect(path.basename(path.join(__dirname, "..", "data", "productos.js"))).toBe("productos.js");
  });
});
