const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true, min: 1 },
    nombre: { type: String, required: true, trim: true },
    categoria: { type: String, required: true },
    precio: { type: Number, required: true, min: 0 },
    descuento: { type: Number, default: 0, min: 0, max: 100 },
    imagen: { type: String, default: "" },
    descripcion: { type: String, default: "" },
    detalles: { type: mongoose.Schema.Types.Mixed, default: {} },
    enStock: { type: Boolean, default: true },
    cantidad: { type: Number, required: true, min: 0 },
    activo: { type: Boolean, default: true },
  },
  { versionKey: false, timestamps: true },
);

module.exports = mongoose.model("Product", productSchema);
