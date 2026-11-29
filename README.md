# Mueblería Hermanos Jota

[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-33251F)](.github/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-A0522D.svg)](LICENSE)

Plataforma de e-commerce para muebles artesanales de fabricación argentina. El catálogo y el carrito (gestionado con Context API) se amplían con cuentas de usuario y pedidos asociados, manteniendo las rutas y el contrato existente.

## Visión General

Mueblería Hermanos Jota es una tienda online que ofrece:

- **Catálogo interactivo** con filtrado por categoría, precio y búsqueda
- **Detalle de producto** con especificaciones técnicas completas
- **Carrito de compras** con gestión de stock y cálculo de envío
- **Formulario de contacto** con validación en tiempo real
- **Registro, login y sesión JWT** para usuarios
- **Pedidos protegidos** con precios y totales recalculados por el backend

La aplicación consta de dos servicios independientes que se comunican a través de una API REST.

## Entregables

| Entregable                    | Enlace                                                          |
| ----------------------------- | --------------------------------------------------------------- |
| Frontend (Vercel)             | https://muebleria-hermanos-jota-sprint-7-8-gamma.vercel.app     |
| API (Render)                  | https://hermanos-jota-api-v3mx.onrender.com/api/health          |
| Repositorio (GitHub)          | https://github.com/JoacoJust/muebleria-hermanos-jota-sprint-7-8 |
| Base de datos (MongoDB Atlas) | https://cloud.mongodb.com/ — clúster `hermanos-jota`            |

## Equipo de Desarrollo

| Integrante   | GitHub                                         |
| ------------ | ---------------------------------------------- |
| Joaquín Just | [@JoacoJust](https://github.com/JoacoJust)     |
| Marcos Ford  | [@MarcosFord5](https://github.com/MarcosFord5) |

## Stack Tecnológico

### Backend

- **Runtime**: Node.js 22
- **Framework**: Express 4.x
- **Seguridad**: CORS, Helmet
- **Persistencia y autenticación**: MongoDB con Mongoose, bcrypt, JWT y rate limit en autenticación
- **Testing**: Jest + Supertest
- **Herramientas**: dotenv, nodemon (desarrollo)

### Frontend

- **Framework**: React 18 (create-react-app)
- **Enrutamiento**: React Router 6.x
- **Estilos**: Tailwind CSS 3.4.x
- **Testing**: React Testing Library
- **Linting**: ESLint, Prettier

### Calidad de Código

- **Husky**: Git hooks pre-commit y commit-msg
- **lint-staged**: Linting automático en archivos staged
- **commitlint**: Validación de mensajes de commit (Conventional Commits)

## Arquitectura del Proyecto

```
/
├── backend/                 API REST (puerto 4000)
│   ├── data/               Datos de productos
│   ├── models/             Modelos de usuarios, productos y pedidos
│   ├── config/             Entorno y conexión a MongoDB
│   ├── public/images/      Imágenes del catálogo
│   ├── controllers/        Lógica de negocio
│   ├── routes/             Definición de endpoints
│   └── middlewares/        Manejo de errores y logging
├── client/                  SPA React (puerto 3000)
│   ├── src/
│   │   ├── components/     Componentes UI
│   │   ├── pages/          Páginas de la aplicación
│   │   ├── context/        AuthContext y CartContext (Context API)
│   │   ├── hooks/          Custom hooks
│   │   └── utils/          Utilidades
│   └── public/             Assets estáticos
├── docs/                    Documentación
│   ├── api-contract.md     Contrato de la API
│   ├── AUDITORIA.md        Plan de pruebas adversariales
│   ├── USO-DE-IA.md        Registro de uso de IA
│   └── brand-kit/          Kit de marca oficial
└── .github/workflows/       CI/CD con GitHub Actions
```

### Flujo cliente-servidor

1. El navegador carga la SPA de React (puerto 3000).
2. El catálogo existente sigue usando `GET /api/productos` y `GET /api/productos/:id`, con los mismos datos e imágenes.
3. Registro y login devuelven JWT dentro de `data`; el cliente lo conserva en `localStorage` y envía `Authorization: Bearer <token>` en rutas protegidas. Al recargar, consulta `/api/auth/me`.
4. El checkout manda solo identificadores y cantidades. La API busca precios vigentes en MongoDB, calcula envío y total y guarda un snapshot del pedido.
5. El backend responde usando el contrato `{ success, data }`; los errores mantienen `{ success: false, message, status }`.
6. Las imágenes del catálogo siguen sirviéndose desde el backend (`GET /images/<archivo>`).

### Endpoints de autenticación y pedidos

| Método | Ruta                 | Descripción                         | Requiere JWT |
| ------ | -------------------- | ----------------------------------- | ------------ |
| `POST` | `/api/auth/register` | Crea un usuario                     | No           |
| `POST` | `/api/auth/login`    | Devuelve el token JWT               | No           |
| `GET`  | `/api/auth/me`       | Restaura el usuario de la sesión    | Sí           |
| `POST` | `/api/orders`        | Crea un pedido recalculando precios | Sí           |
| `GET`  | `/api/orders/mine`   | Lista los pedidos del usuario       | Sí           |

## Decisiones de Diseño

- **Monorepo con workspaces de npm**: `backend/` y `client/` conviven en un mismo repositorio, comparten herramientas de calidad (ESLint, Prettier, Husky) y se levantan juntos con un solo comando (`npm run dev`).
- **API REST organizada por capas**: las rutas (`express.Router`) solo definen endpoints, los controladores contienen la lógica y los middlewares (logger, `notFound`, `errorHandler`) son globales y reutilizables.
- **Formato de respuesta uniforme**: todas las respuestas usan `{ success, data }` (los listados suman `count`) y los errores `{ success: false, message, status }`, para que el cliente maneje cualquier respuesta de la misma manera.
- **Precio final calculado en el servidor**: el campo `precioFinal` se deriva en el backend para que el cliente no repita la lógica de descuentos.
- **Validación del `:id`**: un id inválido (`abc`, `-1`, `0`, `1.5`) responde 400 y un id inexistente responde 404, para distinguir un pedido mal formado de un producto que no existe.
- **Carrito con Context API**: `CartProvider` se monta en `index.js` y publica el carrito para toda la app. Navbar, Home, Catálogo, Detalle y Carrito consumen `useCart()` directamente, sin pasar props ni usar `Outlet context`.
- **React Router**: se usa para navegar entre inicio, catálogo, detalle, carrito y contacto con URLs propias. Dentro de cada vista se usa renderizado condicional para mostrar carga, error, "no existe" o el contenido.
- **Hooks personalizados para datos**: `useProducts` y `useProduct` encapsulan el `fetch`, cancelan la petición con `AbortController` al desmontar y ofrecen un botón de reintento ante errores.
- **Formulario de contacto controlado**: cada campo se maneja con `useState` y la validación está separada en `utils/validateContact.js`. El envío se simula hasta que exista `POST /api/contacto`.
- **Persistencia del carrito en `localStorage`**: con manejo de datos corruptos, para que el carrito no se pierda al recargar.
- **Seguridad básica**: Helmet para cabeceras HTTP, CORS limitado al origen del cliente y variables de entorno para la configuración.
- **Contraseñas y sesión**: bcrypt con 10 rondas, JWT firmado y middleware que vuelve a cargar al usuario sin el campo `password`.
- **Precios de pedidos**: los importes del carrito enviados por el navegador no son confiables; el servidor recalcula artículos, stock, envío y total usando MongoDB.
- **Rate limit**: restricción general de API y más estricta en registro e inicio de sesión.
- **Calidad de código**: Conventional Commits validados con commitlint y Husky, ESLint y Prettier, y CI en GitHub Actions.

## Características Técnicas

### Gestión de Estado

- `CartProvider` envuelve la aplicación desde `index.js` y expone el carrito con `useCart()`
- Los componentes consumen el contexto directamente, sin `Outlet context` ni cadenas de props
- Persistencia en `localStorage` con manejo de errores

### Validación de Formularios

- Formulario de contacto con inputs controlados (`useState`)
- Validación personalizada en `utils/validateContact.js`
- Mensajes de error en español rioplatense

### Seguridad

- Headers de seguridad con Helmet
- Validación de inputs en backend y frontend
- Sin exposición de stacks en producción
- Variables de entorno para configuración sensible

### Imágenes

- Servidas desde el backend (`GET /images/<archivo>`)
- Fotos reales del kit de marca oficial
- Control centralizado para futuras optimizaciones (CDN, cache)

## Requisitos Previos

- Node.js >= 20 (recomendado 22)
- npm >= 9

## Instalación

```bash
# Clonar el repositorio
git clone https://github.com/JoacoJust/muebleria-hermanos-jota-sprint-7-8.git
cd muebleria-hermanos-jota-sprint-7-8

# Instalar dependencias (raíz, backend y client)
npm run install:all

# Configurar variables de entorno
copy backend\.env.example backend\.env
copy client\.env.example client\.env
```

En Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item client/.env.example client/.env
```

Completá `MONGODB_URI` en `backend/.env` con tu base MongoDB y reemplazá `JWT_SECRET` por un secreto privado. Podés generarlo con `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. `backend/.env` y `client/.env` están ignorados por Git: no los compartas ni los subas.

## Ejecución

### Servicios Independientes

```bash
# Backend (API)
cd backend
npm run dev
# Disponible en http://localhost:4000

# Frontend (React), en otra terminal
cd client
npm start
# Disponible en http://localhost:3000
```

### Desarrollo Concurrente

```bash
npm run dev
```

Este comando inicia ambos servicios simultáneamente:

- Cliente: http://localhost:3000
- API: http://localhost:4000

## Scripts Disponibles

| Comando               | Descripción                               |
| --------------------- | ----------------------------------------- |
| `npm run install:all` | Instala dependencias de raíz y workspaces |
| `npm run dev`         | Inicia API y cliente en modo desarrollo   |
| `npm test`            | Ejecuta suite de tests completo           |
| `npm run lint`        | Ejecuta linter de código                  |
| `npm run format`      | Formatea código con Prettier              |
| `npm run build`       | Genera build de producción del cliente    |

## Testing

### Backend

- Validación de IDs inválidos
- Manejo de rutas inexistentes (404)
- JSON malformado (400)
- Headers de seguridad (Helmet)
- Serving de imágenes
- Registro, hash de contraseña, login, `/me` y autorización de pedidos
- Creación de pedido con precio, descuento y envío recalculados en el backend

### Frontend

- Estados de carga, error y vacío en listados
- Lógica del carrito (stock, envío $50.000/$50.001)
- Recuperación de `localStorage` corrupto
- Validación de formulario de contacto
- Persistencia de sesión, rutas protegidas y navegación condicional

El plan de pruebas adversariales está documentado en [docs/AUDITORIA.md](docs/AUDITORIA.md).

## Documentación

- **Contrato de API**: [docs/api-contract.md](docs/api-contract.md)
- **Auditoría**: [docs/AUDITORIA.md](docs/AUDITORIA.md)
- **Uso de IA**: [docs/USO-DE-IA.md](docs/USO-DE-IA.md)
- **Guía de Contribución**: [CONTRIBUTING.md](CONTRIBUTING.md)

## Despliegue Sprint 8

El repositorio incluye `render.yaml` (API) y `client/vercel.json` (rutas SPA). Las cuentas y los secretos se configuran desde los paneles; no se guardan en Git.

### MongoDB Atlas

1. Creá un clúster gratuito M0 si está disponible en tu región y un usuario de base de datos exclusivo para esta app.
2. En **Network Access**, agregá `0.0.0.0/0` para que Render (IP dinámica) pueda conectar. Esta regla permite intentos desde cualquier IP: usá una contraseña fuerte y única.
3. En **Database → Connect → Drivers**, copiá la URI de Node. Reemplazá usuario/contraseña y agregá `/hermanos-jota` antes de los parámetros. No compartas esta URI.

### Subir el código a GitHub

Esta entrega vive en `JoacoJust/muebleria-hermanos-jota-sprint-7-8`, separada del proyecto original. Para publicar los cambios de esta rama desde tu terminal:

```powershell
git push -u origin main
```

Revisá que el workflow de **Actions** termine correctamente antes de desplegar.

### Render (API)

1. Creá/iniciá sesión en Render y conectá GitHub.
2. Elegí **New → Blueprint**, seleccioná este repositorio y la rama `main`.
3. Render leerá `render.yaml`. Cuando solicite valores, completá `MONGODB_URI` con Atlas y `CLIENT_URL` temporalmente con `https://example.com`. Dejá que Render genere `JWT_SECRET`.
4. El Blueprint define `Root Directory: backend`, `npm install --ignore-scripts` (evita el `prepare` de husky del monorepo), `npm start`, `NODE_ENV=production`, `JWT_EXPIRES_IN=7d` y health check `/api/health`.
5. El dominio de esta entrega es `https://hermanos-jota-api-v3mx.onrender.com`; comprobá que `/api/health` responda con `status: ok`.

### Vercel (frontend)

1. Creá/iniciá sesión en Vercel, elegí **Add New → Project** e importá el mismo repositorio y rama.
2. Seleccioná **Root Directory: `client`** y mantené Create React App. El comando es `npm run build` y la carpeta de salida `build`.
3. Agregá `REACT_APP_API_URL=https://hermanos-jota-api-v3mx.onrender.com` (sin `/api` ni barra final) y desplegá.
4. El dominio de Vercel es `https://muebleria-hermanos-jota-sprint-7-8-gamma.vercel.app`. En Render → Environment, cargá ese origen exacto (sin barra final) en `CLIENT_URL` o en `CLIENT_ORIGIN`: el backend acepta ambos. Si un sync del Blueprint vuelve a escribir `CLIENT_URL`, `CLIENT_ORIGIN` no se sobrescribe. Guardá y volvé a desplegar la API.
5. `client/vercel.json` usa `npm install --ignore-scripts` por el `prepare` de husky del monorepo, y permite recargar directamente `/perfil` y `/mis-pedidos`.

### Datos iniciales y verificación

Al arrancar, la API carga en MongoDB los 12 productos existentes solo si la colección está vacía. Para probar localmente, completá `backend/.env` y ejecutá `npm run seed` desde `backend`; el seed no borra ni duplica productos existentes.

- [x] Registro, login y restauración de sesión al recargar (verificado en producción con una cuenta temporal).
- [x] Perfil y Mis pedidos requieren sesión: la recarga directa de `/perfil` y de `/mis-pedidos` redirige a `/login`.
- [x] Finalizar compra crea el pedido del usuario; no confía en precios del navegador (totales recalculados por la API y casos de manipulación cubiertos por tests).
- [x] El carrito se vacía y el pedido aparece en Mis pedidos (verificado con una compra real).
- [x] Recargar una ruta SPA no produce 404 ni errores de CORS (verificado en `/perfil`, `/mis-pedidos` y `/carrito`).
- [x] Carrito con Context API: agregar un producto actualiza el contador del Navbar, persiste en `localStorage` y aparece en `/carrito`.
- [x] API y frontend públicos: `/api/health` responde 200, el catálogo devuelve 12 productos y CORS acepta el origen de Vercel.
- [x] Completar los enlaces de frontend y API con los dominios finales.

La cuenta y el pedido usados en la verificación se eliminaron de MongoDB después de comprobar el flujo; no quedan datos de prueba en Atlas.

Render gratuito puede suspender servicios inactivos; la primera solicitud al volver puede tardar. Esta versión registra pedidos pendientes y **no procesa pagos**.

## Estado del Proyecto

✅ **Proyecto completo y funcional** — Sprint 7 y 8 entregado.

Todos los requisitos implementados y verificados:

- ✅ API REST con tests (103/103 pasan)
- ✅ Frontend React con tests (49/49 pasan) y build exitoso
- ✅ Carrito con Context API y persistencia en `localStorage`
- ✅ Registro, login, sesión JWT y rutas protegidas
- ✅ Pedidos con precios recalculados en el servidor y descuento automático de stock
- ✅ Panel de administración con CRUD de productos y gestión de ventas
- ✅ Formulario de contacto con validación
- ✅ Documentación completa (API, auditoría, uso de IA)
- ✅ CI/CD con GitHub Actions
- ✅ Despliegue de API en Render y SPA en Vercel
- ✅ Código limpio con Conventional Commits

## Licencia

Este proyecto está licenciado bajo MIT License - ver [LICENSE](LICENSE) para detalles.
