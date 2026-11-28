import { apiRequest } from "./api";

function withQuery(path, params = {}) {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, value);
    }
  });

  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export function fetchAdminResumen(options) {
  return apiRequest("/api/admin/resumen", options);
}

export function fetchAdminProductos(options) {
  return apiRequest("/api/admin/productos", options);
}

export function createAdminProducto(body) {
  return apiRequest("/api/admin/productos", { method: "POST", body });
}

export function updateAdminProducto(id, body) {
  return apiRequest(`/api/admin/productos/${id}`, { method: "PUT", body });
}

export function updateAdminStock(id, cantidad) {
  return apiRequest(`/api/admin/productos/${id}/stock`, {
    method: "PATCH",
    body: { cantidad },
  });
}

export function deactivateAdminProducto(id) {
  return apiRequest(`/api/admin/productos/${id}`, { method: "DELETE" });
}

export function fetchAdminUsuarios(params, options) {
  return apiRequest(withQuery("/api/admin/usuarios", params), options);
}

export function fetchAdminVentas(params, options) {
  return apiRequest(withQuery("/api/admin/ventas", params), options);
}

export function updateAdminVentaEstado(id, estado) {
  return apiRequest(`/api/admin/ventas/${id}/estado`, {
    method: "PATCH",
    body: { estado },
  });
}
