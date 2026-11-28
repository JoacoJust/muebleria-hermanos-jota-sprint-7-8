const Order = require("../models/Order");
const Product = require("../models/Product");
const { calcularPrecioFinal } = require("../utils/productFormat");

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function badRequest(message) {
  return httpError(400, message);
}

function notFound(message) {
  return httpError(404, message);
}

// Cada baja se hace con un filtro que incluye el stock disponible: Mongo sólo
// aplica el $inc si la condición sigue siendo válida en el momento exacto de la
// escritura. Dos compras concurrentes no pueden ganar la misma unidad.
async function descontarStock(orderItems) {
  const descontados = [];

  for (const item of orderItems) {
    const resultado = await Product.updateOne(
      { _id: item.product, activo: { $ne: false }, cantidad: { $gte: item.cantidad } },
      { $inc: { cantidad: -item.cantidad } },
    );

    if (resultado.matchedCount !== 1) {
      return { ok: false, item, descontados };
    }
    descontados.push(item);
  }

  return { ok: true, descontados };
}

async function revertirStock(items) {
  for (const item of items) {
    await Product.updateOne({ _id: item.product }, { $inc: { cantidad: item.cantidad } });
  }
}

async function createOrder(req, res, next) {
  try {
    const items = req.body && typeof req.body === "object" ? req.body.items : undefined;
    if (!Array.isArray(items) || items.length === 0) {
      throw badRequest("El carrito está vacío");
    }

    const quantities = new Map();
    for (const item of items) {
      if (!item || !Number.isSafeInteger(item.product) || item.product < 1) {
        throw badRequest("Hay productos inválidos en el carrito");
      }
      if (!Number.isSafeInteger(item.cantidad) || item.cantidad < 1) {
        throw badRequest("Las cantidades deben ser enteros mayores a cero");
      }
      // IDs repetidos se consolidan en una sola línea: el stock se descuenta
      // una sola vez por el total y el pedido no guarda items duplicados.
      const quantity = (quantities.get(item.product) || 0) + item.cantidad;
      if (!Number.isSafeInteger(quantity)) {
        throw badRequest("La cantidad solicitada es demasiado grande");
      }
      quantities.set(item.product, quantity);
    }

    const products = await Product.find({ id: { $in: [...quantities.keys()] } }).lean();
    if (products.length !== quantities.size) {
      throw notFound("Producto no encontrado");
    }

    const orderItems = products.map((product) => {
      if (product.activo === false) {
        throw badRequest(`El producto ${product.nombre} no está disponible`);
      }

      const cantidad = quantities.get(product.id);
      if (product.cantidad < cantidad) {
        throw badRequest(`No hay stock suficiente de ${product.nombre}`);
      }

      return {
        product: product._id,
        productId: product.id,
        nombre: product.nombre,
        precio: calcularPrecioFinal(product.precio, product.descuento),
        cantidad,
        imagen: product.imagen,
      };
    });

    const subtotal = orderItems.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
    const shipping = subtotal > 50000 ? 0 : 5000;
    const total = subtotal + shipping;

    // El pedido se crea ANTES de tocar el stock: si Order.create falla, no hay
    // stock descontado que recuperar.
    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      subtotal,
      shipping,
      total,
    });

    const descuento = await descontarStock(orderItems);
    if (!descuento.ok) {
      // Otra compra pudo consumir el stock entre la lectura y la escritura, o
      // el producto se desactivó. Se devuelve lo ya descontado y se borra el
      // pedido para no dejar un pedido parcial.
      await revertirStock(descuento.descontados);
      await Order.deleteOne({ _id: order._id });
      throw badRequest(`No hay stock suficiente de ${descuento.item.nombre}`);
    }

    res.status(201).json({ success: true, data: { order } });
  } catch (error) {
    next(error);
  }
}

async function listMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    next(error);
  }
}

module.exports = { createOrder, listMyOrders };
