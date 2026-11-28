# Contrato de API — Hermanos Jota

Fuente de verdad para el backend. Cualquier cambio requiere acuerdo del equipo.

Base URL (desarrollo): `http://localhost:4000`

Formato de éxito: `{ "success": true, "data": ... }` (los listados suman `"count"`).

Formato de error: `{ "success": false, "message": "...", "status": <n> }` (`stack` solo si `NODE_ENV !== "production"` y el error es 500).

---

## Esquema `Producto`

| Campo         | Tipo                     | Notas                                                              |
| ------------- | ------------------------ | ------------------------------------------------------------------ |
| `id`          | number (entero positivo) | Identificador estable                                              |
| `nombre`      | string                   |                                                                    |
| `categoria`   | string                   | `sillas`, `mesas`, `sofas`, `escritorios`, `estanterias`           |
| `descripcion` | string                   |                                                                    |
| `precio`      | number                   | Precio de lista en ARS                                             |
| `descuento`   | number                   | Porcentaje 0–100                                                   |
| `precioFinal` | number                   | **Derivado** en el servidor: `precio - (precio * descuento / 100)` |
| `imagen`      | string                   | Ruta pública `/images/<archivo>`                                   |
| `detalles`    | object                   | `material`, `alto`, `ancho`, `profundidad`, `peso`, `fabricacion`  |
| `enStock`     | boolean                  |                                                                    |
| `cantidad`    | number                   | Unidades disponibles                                               |

---

## `GET /api/health`

Comprueba que el proceso está vivo.

**Respuesta 200**

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "uptime": 12.34
  }
}
```

---

## `GET /api/productos`

Listado completo del catálogo.

**Respuesta 200**

```json
{
  "success": true,
  "count": 12,
  "data": [
    {
      "id": 1,
      "nombre": "Silla Ejecutiva Premium",
      "categoria": "sillas",
      "descripcion": "Silla ergonómica con soporte lumbar ajustable",
      "precio": 25000,
      "descuento": 10,
      "precioFinal": 22500,
      "imagen": "/images/silla-trabajo-belgrano.png",
      "detalles": {
        "material": "Cuero vacuno y malla transpirable",
        "alto": "110 cm",
        "ancho": "65 cm",
        "profundidad": "60 cm",
        "peso": "15 kg",
        "fabricacion": "Hecha en Buenos Aires"
      },
      "enStock": true,
      "cantidad": 8
    }
  ]
}
```

---

## `GET /api/productos/:id`

Producto por id.

**Parámetros:** `id` — entero positivo en base 10 (sin signo, sin decimales, sin notación científica).

**Respuesta 200**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "nombre": "Silla Ejecutiva Premium"
  }
}
```

**400** — `:id` inválido (`abc`, `-1`, `0`, `1.5`, `1e3`, espacios)

```json
{
  "success": false,
  "message": "El id debe ser un entero positivo",
  "status": 400
}
```

**404** — no existe

```json
{
  "success": false,
  "message": "Producto no encontrado",
  "status": 404
}
```

---

## Errores globales

| Caso                       | Código | Cuerpo                                                                                             |
| -------------------------- | ------ | -------------------------------------------------------------------------------------------------- |
| Ruta inexistente           | 404    | `{ success: false, message, status: 404 }`                                                         |
| JSON malformado en el body | 400    | `{ success: false, message: "JSON malformado", status: 400 }`                                      |
| Error interno              | 500    | `{ success: false, message: "Error interno del servidor", status: 500 }` sin `stack` en producción |

Imágenes: `GET /images/<archivo>` — `200` y `Content-Type` de imagen si el archivo existe; si no, 404 del catch-all.

---

## `POST /api/auth/register`

Registra un usuario. Body: `{ "nombre": "...", "email": "...", "password": "..." }`.

**Respuesta 201**: `{ "success": true, "data": { "user": { "id", "nombre", "email" }, "token": "..." } }`.
La contraseña se guarda hasheada y nunca aparece en la respuesta. Email duplicado: 409.

## `POST /api/auth/login`

Body: `{ "email": "...", "password": "..." }`. Respuesta 200 con el mismo formato `data.user` + `data.token` que el registro. Credenciales inválidas: 401 con mensaje genérico.

## `GET /api/auth/me`

Protegida por `Authorization: Bearer <token>`. Devuelve el usuario autenticado, sin contraseña.

## `POST /api/orders`

Protegida por JWT. Body: `{ "items": [{ "product": 1, "cantidad": 2 }] }`, donde `product` es el `id` numérico del catálogo. El servidor obtiene nombre, precio final y stock de MongoDB; ignora precios y totales enviados por el cliente. Guarda el snapshot de cada ítem. El total incluye el envío calculado por las mismas reglas del carrito.

**Respuesta 201**: `{ "success": true, "data": { "order": ... } }`.

## `GET /api/orders/mine`

Protegida por JWT. Devuelve `{ "success": true, "count": n, "data": [...] }`, solo con pedidos del usuario autenticado, del más nuevo al más antiguo.

## `POST /api/contacto`

El formulario sigue simulando el envío; el endpoint de contacto no forma parte de Sprint 8.

---

## Administración

Todas las rutas `/api/admin/...` requieren `Authorization: Bearer <token>` y `role: "admin"`. Sin token: 401. Con un usuario `cliente`: 403.

Los listados devuelven `count` (ítems de la página) y `pagination: { page, limit, total }`. Parámetros: `page` (default 1), `limit` (default 20, máximo 100).

### `GET /api/admin/resumen`

**Respuesta 200**

```json
{
  "success": true,
  "data": {
    "totalUsuarios": 12,
    "totalProductos": 12,
    "totalPedidos": 5,
    "pedidosPendientes": 1,
    "pedidosConfirmados": 3,
    "ingresosTotales": 63000
  }
}
```

`pedidosConfirmados` e `ingresosTotales` incluyen los estados `pagado`, `enviado` y `entregado`; excluyen `pendiente` y `cancelado`.

### `GET /api/admin/usuarios`

Query opcional: `q` (busca por nombre o email). Nunca devuelve `password`.

**Respuesta 200**

```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "id": "...",
      "nombre": "Ana",
      "email": "ana@example.com",
      "role": "cliente",
      "createdAt": "..."
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 1 }
}
```

### `GET /api/admin/productos`

Lee de MongoDB (`Product`), no del archivo estático del catálogo público. Devuelve los campos del producto más `precioFinal` y `activo`, con `count` y `pagination`. Incluye también los productos desactivados.

### `POST /api/admin/productos`

Campos obligatorios: `id`, `nombre`, `categoria`, `precio`, `cantidad`. Opcionales: `descuento` (0-100), `imagen`, `descripcion`, `detalles`. Rechaza campos no listados e `id` duplicado.

**Respuesta 200**

```json
{
  "success": true,
  "data": { "id": 100, "precioFinal": 9000, "enStock": true, "activo": true }
}
```

### `PUT /api/admin/productos/:id`

Edita los campos permitidos: `nombre`, `categoria`, `precio`, `descuento`, `imagen`, `descripcion`, `detalles` y `activo`. No permite cambiar `id` ni `cantidad`. Responde con el producto actualizado.

### `PATCH /api/admin/productos/:id/stock`

Body: `{ "cantidad": <entero >= 0> }`. Establece el stock disponible; `enStock` se deriva de `cantidad > 0`.

### `DELETE /api/admin/productos/:id`

Baja lógica: marca `activo: false` y conserva el documento para no romper referencias de pedidos. El catálogo público excluye esos productos (`activo !== false`). No hay borrado físico.

### `GET /api/admin/ventas`

Query opcional: `estado` (`pendiente`, `pagado`, `enviado`, `entregado`, `cancelado`).

**Respuesta 200**

```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "id": "...",
      "usuario": { "id": "...", "nombre": "Ana", "email": "ana@example.com", "role": "cliente" },
      "items": [],
      "subtotal": 16000,
      "envio": 5000,
      "total": 21000,
      "estado": "pagado",
      "createdAt": "..."
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 1 }
}
```

### `PATCH /api/admin/ventas/:id/estado`

Protegida con `protect` + `requireAdmin`. `:id` es el `_id` de MongoDB del pedido (ObjectId de 24 caracteres hexadecimales).

**Body** (sólo se acepta este campo)

```json
{
  "estado": "pagado"
}
```

Estados válidos: `pendiente`, `pagado`, `enviado`, `entregado`, `cancelado`.

**Transiciones permitidas**

| Estado actual | Estados destino        |
| ------------- | ---------------------- |
| `pendiente`   | `pagado`, `cancelado`  |
| `pagado`      | `enviado`, `cancelado` |
| `enviado`     | `entregado`            |
| `entregado`   | ninguno                |
| `cancelado`   | ninguno                |

No se permiten retrocesos (`enviado → pendiente`, `cancelado → pagado`, etc.) ni pasar de `entregado` o `cancelado` a otro estado. Cualquier transición no listada responde `400`.

**Respuesta 200**

```json
{
  "success": true,
  "data": {
    "id": "...",
    "usuario": { "id": "...", "nombre": "Ana", "email": "ana@example.com", "role": "cliente" },
    "items": [],
    "subtotal": 16000,
    "envio": 5000,
    "total": 21000,
    "estado": "pagado",
    "createdAt": "..."
  }
}
```

**Errores**: `400` (estado ausente/inválido, campo extra o transición no permitida), `401` (sin token), `403` (rol distinto de admin), `404` (pedido inexistente).

El resumen ya contabiliza `pagado`, `enviado` y `entregado` en `pedidosConfirmados` e `ingresosTotales`, por lo que un cambio `pendiente → pagado` se refleja automáticamente allí.
