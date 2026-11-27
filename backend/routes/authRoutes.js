const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { login, me, register } = require("../controllers/authController");
const { protect } = require("../middlewares/auth");

const authRoutes = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler(req, res) {
    res.status(429).json({
      success: false,
      message: "Demasiados intentos. Probá de nuevo más tarde",
      status: 429,
    });
  },
});

authRoutes.post("/register", authLimiter, register);
authRoutes.post("/login", authLimiter, login);
authRoutes.get("/me", protect, me);

module.exports = authRoutes;
