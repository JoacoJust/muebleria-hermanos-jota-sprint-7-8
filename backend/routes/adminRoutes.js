const express = require("express");
const {
  getResumen,
  listUsuarios,
  listVentas,
  updateEstadoVenta,
} = require("../controllers/adminController");
const {
  createProducto,
  deactivateProducto,
  editProducto,
  listProductos,
  updateStock,
} = require("../controllers/adminProductController");
const { protect } = require("../middlewares/auth");
const { requireAdmin } = require("../middlewares/requireAdmin");

const adminRoutes = express.Router();

adminRoutes.use(protect, requireAdmin);

adminRoutes.get("/resumen", getResumen);
adminRoutes.get("/usuarios", listUsuarios);
adminRoutes.get("/productos", listProductos);
adminRoutes.post("/productos", createProducto);
adminRoutes.put("/productos/:id", editProducto);
adminRoutes.patch("/productos/:id/stock", updateStock);
adminRoutes.delete("/productos/:id", deactivateProducto);
adminRoutes.get("/ventas", listVentas);
adminRoutes.patch("/ventas/:id/estado", updateEstadoVenta);

module.exports = adminRoutes;
