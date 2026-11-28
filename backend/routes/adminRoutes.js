const express = require("express");
const { adminAccess } = require("../controllers/adminController");
const { protect } = require("../middlewares/auth");
const { requireAdmin } = require("../middlewares/requireAdmin");

const adminRoutes = express.Router();

adminRoutes.use(protect, requireAdmin);

adminRoutes.get("/", adminAccess);

module.exports = adminRoutes;
