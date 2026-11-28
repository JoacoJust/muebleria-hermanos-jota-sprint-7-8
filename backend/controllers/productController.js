const Product = require("../models/Product");
const { toProductoPublico } = require("../utils/productFormat");

function parsePositiveIntId(idParam) {
  if (!/^\d+$/.test(String(idParam))) {
    const error = new Error("El id debe ser un entero positivo");
    error.status = 400;
    throw error;
  }

  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    const error = new Error("El id debe ser un entero positivo");
    error.status = 400;
    throw error;
  }

  return id;
}

async function listProducts(req, res, next) {
  try {
    // `$ne: false` incluye los documentos viejos que aún no tienen el campo `activo`.
    const productos = await Product.find({ activo: { $ne: false } })
      .sort({ id: 1 })
      .lean();
    const data = productos.map(toProductoPublico);

    res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    next(error);
  }
}

async function getProductById(req, res, next) {
  try {
    const id = parsePositiveIntId(req.params.id);
    const producto = await Product.findOne({ id, activo: { $ne: false } }).lean();

    if (!producto) {
      const error = new Error("Producto no encontrado");
      error.status = 404;
      throw error;
    }

    res.status(200).json({
      success: true,
      data: toProductoPublico(producto),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listProducts,
  getProductById,
};
