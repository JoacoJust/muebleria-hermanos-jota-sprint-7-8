function calcularPrecioFinal(precio, descuento) {
  return precio - (precio * descuento) / 100;
}

function conPrecioFinal(producto) {
  return {
    ...producto,
    precioFinal: calcularPrecioFinal(producto.precio, producto.descuento),
  };
}

function toProductoPublico(producto) {
  const publico = { ...producto };
  delete publico._id;

  return {
    ...conPrecioFinal(publico),
    // La disponibilidad se deriva del stock, incluso si el guardado quedó desactualizado.
    enStock: producto.cantidad > 0,
  };
}

module.exports = { calcularPrecioFinal, conPrecioFinal, toProductoPublico };
