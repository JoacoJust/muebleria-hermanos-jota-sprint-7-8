function adminAccess(req, res) {
  res.status(200).json({ success: true, message: "Acceso administrativo autorizado" });
}

module.exports = { adminAccess };
