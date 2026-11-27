const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");

async function protect(req, res, next) {
  const authorization = req.headers.authorization || "";
  const [scheme, token] = authorization.split(" ");
  if (scheme !== "Bearer" || !token) {
    res.status(401).json({ success: false, message: "Iniciá sesión para continuar", status: 401 });
    return;
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.id);
    if (!user) {
      res.status(401).json({ success: false, message: "La sesión ya no es válida", status: 401 });
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      res.status(401).json({ success: false, message: "Token inválido o vencido", status: 401 });
      return;
    }
    next(error);
  }
}

module.exports = { protect };
