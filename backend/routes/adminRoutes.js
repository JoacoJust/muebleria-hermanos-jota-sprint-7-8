const express = require("express");
const {
  getResumen,
  listProductos,
  listUsuarios,
  listVentas,
} = require("../controllers/adminController");
const { protect } = require("../middlewares/auth");
const { requireAdmin } = require("../middlewares/requireAdmin");

const adminRoutes = express.Router();

adminRoutes.use(protect, requireAdmin);

adminRoutes.get("/resumen", getResumen);
adminRoutes.get("/usuarios", listUsuarios);
adminRoutes.get("/productos", listProductos);
adminRoutes.get("/ventas", listVentas);

module.exports = adminRoutes;
