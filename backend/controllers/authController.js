const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");

function toPublicUser(user) {
  return { id: user._id.toString(), nombre: user.nombre, email: user.email, role: user.role };
}

function createToken(user) {
  return jwt.sign({ id: user._id.toString() }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

function invalidInput(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

async function register(req, res, next) {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { nombre, password } = body;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (typeof nombre !== "string" || !nombre.trim() || nombre.trim().length > 100) {
      throw invalidInput("Ingresá un nombre de hasta 100 caracteres");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw invalidInput("Ingresá un email válido");
    }
    if (typeof password !== "string" || password.length < 6) {
      throw invalidInput("La contraseña debe tener al menos 6 caracteres");
    }
    if (await User.exists({ email })) {
      const error = new Error("Este email ya está registrado");
      error.status = 409;
      throw error;
    }

    // El registro público no toma el rol del body: siempre crea clientes.
    const user = await User.create({ nombre: nombre.trim(), email, password });
    res
      .status(201)
      .json({ success: true, data: { user: toPublicUser(user), token: createToken(user) } });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      const error = new Error("Credenciales inválidas");
      error.status = 401;
      throw error;
    }

    res
      .status(200)
      .json({ success: true, data: { user: toPublicUser(user), token: createToken(user) } });
  } catch (error) {
    next(error);
  }
}

function me(req, res) {
  res.status(200).json({ success: true, data: { user: toPublicUser(req.user) } });
}

module.exports = { register, login, me };
