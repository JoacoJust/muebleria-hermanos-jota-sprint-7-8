const API_BASE = process.env.REACT_APP_API_URL || "";

export async function apiRequest(path, { method = "GET", body, signal, headers = {} } = {}) {
  const token = window.localStorage.getItem("jota_token");
  const requestHeaders = { ...headers };

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
  }
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }
    throw new Error("No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo.");
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }
  if (!response.ok) {
    const error = new Error(payload.message || "No pudimos completar la solicitud");
    error.status = response.status;
    throw error;
  }

  return payload;
}

export async function apiGet(path, options) {
  return apiRequest(path, options);
}

export function fetchProductos(options) {
  return apiGet("/api/productos", options);
}

export function fetchProducto(id, options) {
  return apiGet(`/api/productos/${id}`, options);
}
