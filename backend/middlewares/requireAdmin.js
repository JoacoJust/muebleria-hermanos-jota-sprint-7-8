function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "No tenés permisos para realizar esta acción",
      status: 403,
    });
    return;
  }

  next();
}

module.exports = { requireAdmin };
