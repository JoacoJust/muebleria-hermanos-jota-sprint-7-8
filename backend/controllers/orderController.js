const Order = require("../models/Order");
const Product = require("../models/Product");

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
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
      const quantity = (quantities.get(item.product) || 0) + item.cantidad;
      if (!Number.isSafeInteger(quantity)) {
        throw badRequest("La cantidad solicitada es demasiado grande");
      }
      quantities.set(item.product, quantity);
    }

    const products = await Product.find({ id: { $in: [...quantities.keys()] } });
    if (products.length !== quantities.size) {
      throw badRequest("Uno o más productos ya no están disponibles");
    }

    const orderItems = products.map((product) => {
      const cantidad = quantities.get(product.id);
      if (!product.enStock || product.cantidad < cantidad) {
        throw badRequest(`No hay stock suficiente de ${product.nombre}`);
      }
      const precio = product.precio - (product.precio * product.descuento) / 100;
      return {
        product: product._id,
        productId: product.id,
        nombre: product.nombre,
        precio,
        cantidad,
        imagen: product.imagen,
      };
    });

    const subtotal = orderItems.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
    const shipping = subtotal > 50000 ? 0 : 5000;
    const total = subtotal + shipping;
    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      subtotal,
      shipping,
      total,
    });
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
