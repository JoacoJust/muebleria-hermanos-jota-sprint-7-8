const express = require("express");
const { createOrder, listMyOrders } = require("../controllers/orderController");
const { protect } = require("../middlewares/auth");

const orderRoutes = express.Router();
orderRoutes.use(protect);
orderRoutes.post("/", createOrder);
orderRoutes.get("/mine", listMyOrders);

module.exports = orderRoutes;
