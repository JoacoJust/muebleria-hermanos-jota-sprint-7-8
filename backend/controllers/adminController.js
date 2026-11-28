const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { conPrecioFinal } = require("../data/productos");

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const INGRESOS_ESTADOS = ["pagado", "enviado", "entregado"];
const ESTADOS_VALIDOS = Order.schema.path("estado").enumValues;

function invalidInput(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function parsePositiveInt(value, name, defaultValue) {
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
  const page = parsePositiveInt(query.page, "page", 1);
  const limit = parsePositiveInt(query.limit, "limit", DEFAULT_LIMIT);
  if (limit > MAX_LIMIT) {
    throw invalidInput(`El límite máximo es ${MAX_LIMIT}`);
  }
  return { page, limit, skip: (page - 1) * limit };
}

function parseSearch(value) {
  if (value === undefined) {
    return "";
  }
  if (typeof value !== "string") {
    throw invalidInput("q debe ser un texto");
  }

  const trimmed = value.trim();
  if (trimmed.length > 100) {
    throw invalidInput("q debe tener hasta 100 caracteres");
  }
  // Escapa caracteres especiales para que la búsqueda sea literal, no una regex arbitraria.
  return trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseEstado(value) {
  if (value === undefined) {
    return null;
  }
  if (typeof value !== "string" || !ESTADOS_VALIDOS.includes(value)) {
    throw invalidInput("Estado no válido");
  }
  return value;
}

function toAdminVenta(venta) {
  const usuario = venta.user;
  let usuarioPublico = null;

  if (usuario && typeof usuario === "object") {
    usuarioPublico = {
      id: usuario._id.toString(),
      nombre: usuario.nombre,
      email: usuario.email,
      role: usuario.role,
    };
  } else if (usuario) {
    usuarioPublico = usuario.toString();
  }

  return {
    id: venta._id.toString(),
    usuario: usuarioPublico,
    items: venta.items,
    subtotal: venta.subtotal,
    envio: venta.shipping,
    total: venta.total,
    estado: venta.estado,
    createdAt: venta.createdAt,
  };
}

async function getResumen(req, res, next) {
  try {
    const [
      totalUsuarios,
      totalProductos,
      totalPedidos,
      pedidosPendientes,
      pedidosConfirmados,
      ingresos,
    ] = await Promise.all([
      User.countDocuments({}),
      Product.countDocuments({}),
      Order.countDocuments({}),
      Order.countDocuments({ estado: "pendiente" }),
      Order.countDocuments({ estado: { $in: INGRESOS_ESTADOS } }),
      Order.aggregate([
        { $match: { estado: { $in: INGRESOS_ESTADOS } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsuarios,
        totalProductos,
        totalPedidos,
        pedidosPendientes,
        pedidosConfirmados,
        ingresosTotales: ingresos.length > 0 ? ingresos[0].total : 0,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function listUsuarios(req, res, next) {
  try {
    const query = req.query || {};
    const { page, limit, skip } = parsePagination(query);
    const q = parseSearch(query.q);
    const filter = q
      ? {
          $or: [{ nombre: { $regex: q, $options: "i" } }, { email: { $regex: q, $options: "i" } }],
        }
      : {};

    const [total, usuarios] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);

    const data = usuarios.map((usuario) => ({
      id: usuario._id.toString(),
      nombre: usuario.nombre,
      email: usuario.email,
      role: usuario.role,
      createdAt: usuario.createdAt,
    }));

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

async function listProductos(req, res, next) {
  try {
    const query = req.query || {};
    const { page, limit, skip } = parsePagination(query);

    const [total, productos] = await Promise.all([
      Product.countDocuments({}),
      Product.find({}).sort({ id: 1 }).skip(skip).limit(limit).lean(),
    ]);

    const data = productos.map((producto) => {
      const campos = { ...producto };
      delete campos._id;
      return conPrecioFinal(campos);
    });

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

async function listVentas(req, res, next) {
  try {
    const query = req.query || {};
    const { page, limit, skip } = parsePagination(query);
    const estado = parseEstado(query.estado);
    const filter = estado ? { estado } : {};

    const [total, ventas] = await Promise.all([
      Order.countDocuments(filter),
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("user", "nombre email role")
        .lean(),
    ]);

    const data = ventas.map(toAdminVenta);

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

module.exports = { getResumen, listUsuarios, listProductos, listVentas };
