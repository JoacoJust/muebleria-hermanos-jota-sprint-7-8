const Product = require("../models/Product");
const { toProductoPublico } = require("../utils/productFormat");

const CREATE_FIELDS = [
  "id",
  "nombre",
  "categoria",
  "precio",
  "descuento",
  "cantidad",
  "imagen",
  "descripcion",
  "detalles",
];
const EDIT_FIELDS = [
  "nombre",
  "categoria",
  "precio",
  "descuento",
  "imagen",
  "descripcion",
  "detalles",
  "activo",
];
const STOCK_FIELDS = ["cantidad"];
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function invalidInput(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function notFound() {
  const error = new Error("Producto no encontrado");
  error.status = 404;
  return error;
}

function parseBody(body, allowedFields, requiredFields) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw invalidInput("Cuerpo inválido");
  }

  const keys = Object.keys(body);
  const extras = keys.filter((key) => !allowedFields.includes(key));
  if (extras.length > 0) {
    throw invalidInput(`Campos no permitidos: ${extras.join(", ")}`);
  }

  const missing = requiredFields.filter((key) => body[key] === undefined);
  if (missing.length > 0) {
    throw invalidInput(`Faltan campos: ${missing.join(", ")}`);
  }
}

function parseQueryPositiveInt(value, name, defaultValue) {
  if (value === undefined) {
    return defaultValue;
  }
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw invalidInput(`${name} debe ser un entero positivo`);
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw invalidInput(`${name} debe ser un entero positivo`);
  }
  return parsed;
}

function parsePagination(query) {
  const page = parseQueryPositiveInt(query.page, "page", 1);
  const limit = parseQueryPositiveInt(query.limit, "limit", DEFAULT_LIMIT);
  if (limit > MAX_LIMIT) {
    throw invalidInput(`El límite máximo es ${MAX_LIMIT}`);
  }
  return { page, limit, skip: (page - 1) * limit };
}

function parseId(value) {
  if (!Number.isInteger(value) || value <= 0) {
    throw invalidInput("id debe ser un entero positivo");
  }
  return value;
}

function parseIdParam(value) {
  if (!/^\d+$/.test(String(value))) {
    throw invalidInput("El id debe ser un entero positivo");
  }
  return parseId(Number(value));
}

function parseRequiredText(value, name) {
  if (typeof value !== "string" || value.trim() === "") {
    throw invalidInput(`${name} debe ser un texto no vacío`);
  }
  return value.trim();
}

function parseOptionalText(value, name) {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "string") {
    throw invalidInput(`${name} debe ser un texto`);
  }
  return value;
}

function parseNonNegativeNumber(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw invalidInput(`${name} no puede ser negativo`);
  }
  return value;
}

function parseCantidad(value) {
  if (!Number.isInteger(value) || value < 0) {
    throw invalidInput("cantidad debe ser un entero no negativo");
  }
  return value;
}

function parseDescuento(value) {
  const descuento = value === undefined ? 0 : value;
  if (
    typeof descuento !== "number" ||
    !Number.isFinite(descuento) ||
    descuento < 0 ||
    descuento > 100
  ) {
    throw invalidInput("descuento debe estar entre 0 y 100");
  }
  return descuento;
}

function parseDetalles(value) {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw invalidInput("detalles debe ser un objeto");
  }
  return value;
}

function parseActivo(value) {
  if (typeof value !== "boolean") {
    throw invalidInput("activo debe ser booleano");
  }
  return value;
}

function toResponse(producto) {
  const plano = typeof producto.toObject === "function" ? producto.toObject() : { ...producto };

  return {
    ...toProductoPublico(plano),
    activo: plano.activo !== false,
  };
}

async function findProducto(id) {
  const producto = await Product.findOne({ id });
  if (!producto) {
    throw notFound();
  }
  return producto;
}

async function listProductos(req, res, next) {
  try {
    const query = req.query || {};
    const { page, limit, skip } = parsePagination(query);

    const [total, productos] = await Promise.all([
      Product.countDocuments({}),
      Product.find({}).sort({ id: 1 }).skip(skip).limit(limit).lean(),
    ]);

    const data = productos.map(toResponse);

    res.status(200).json({
      success: true,
      count: data.length,
      data,
      pagination: { page, limit, total },
    });
  } catch (error) {
    next(error);
  }
}

async function createProducto(req, res, next) {
  try {
    parseBody(req.body, CREATE_FIELDS, ["id", "nombre", "categoria", "precio", "cantidad"]);

    const datos = {
      id: parseId(req.body.id),
      nombre: parseRequiredText(req.body.nombre, "nombre"),
      categoria: parseRequiredText(req.body.categoria, "categoria"),
      precio: parseNonNegativeNumber(req.body.precio, "precio"),
      descuento: parseDescuento(req.body.descuento),
      cantidad: parseCantidad(req.body.cantidad),
      imagen: parseOptionalText(req.body.imagen, "imagen"),
      descripcion: parseOptionalText(req.body.descripcion, "descripcion"),
      detalles: parseDetalles(req.body.detalles),
    };

    const existente = await Product.findOne({ id: datos.id });
    if (existente) {
      throw invalidInput("Ya existe un producto con ese id");
    }

    const creado = await Product.create(datos);
    res.status(200).json({ success: true, data: toResponse(creado) });
  } catch (error) {
    if (error.code === 11000) {
      next(invalidInput("Ya existe un producto con ese id"));
      return;
    }
    next(error);
  }
}

async function editProducto(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    parseBody(req.body, EDIT_FIELDS, []);

    const cambios = {};
    if (req.body.nombre !== undefined) {
      cambios.nombre = parseRequiredText(req.body.nombre, "nombre");
    }
    if (req.body.categoria !== undefined) {
      cambios.categoria = parseRequiredText(req.body.categoria, "categoria");
    }
    if (req.body.precio !== undefined) {
      cambios.precio = parseNonNegativeNumber(req.body.precio, "precio");
    }
    if (req.body.descuento !== undefined) {
      cambios.descuento = parseDescuento(req.body.descuento);
    }
    if (req.body.imagen !== undefined) {
      cambios.imagen = parseOptionalText(req.body.imagen, "imagen");
    }
    if (req.body.descripcion !== undefined) {
      cambios.descripcion = parseOptionalText(req.body.descripcion, "descripcion");
    }
    if (req.body.detalles !== undefined) {
      cambios.detalles = parseDetalles(req.body.detalles);
    }
    if (req.body.activo !== undefined) {
      cambios.activo = parseActivo(req.body.activo);
    }

    if (Object.keys(cambios).length === 0) {
      throw invalidInput("No hay campos para actualizar");
    }

    const producto = await findProducto(id);
    Object.assign(producto, cambios);
    await producto.save();

    res.status(200).json({ success: true, data: toResponse(producto) });
  } catch (error) {
    next(error);
  }
}

async function updateStock(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    parseBody(req.body, STOCK_FIELDS, ["cantidad"]);
    const cantidad = parseCantidad(req.body.cantidad);

    const producto = await findProducto(id);
    producto.cantidad = cantidad;
    await producto.save();

    res.status(200).json({ success: true, data: toResponse(producto) });
  } catch (error) {
    next(error);
  }
}

async function deactivateProducto(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    const producto = await findProducto(id);

    producto.activo = false;
    await producto.save();

    res.status(200).json({ success: true, data: toResponse(producto) });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listProductos,
  createProducto,
  editProducto,
  updateStock,
  deactivateProducto,
};
