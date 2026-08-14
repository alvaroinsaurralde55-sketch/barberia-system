# BarberSystem — Sistema de Gestión para Barberías

Sistema web completo para administrar una barbería: clientes, barberos, servicios, turnos (agenda), ventas, productos, reportes, usuarios y configuración. Diseñado como un producto SaaS con arquitectura preparada para multi-barbería.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | React 18 + Vite + TypeScript + Tailwind CSS |
| Backend | Express + TypeScript |
| Base de datos | PostgreSQL 16 |
| ORM | Prisma |
| Autenticación | JWT (access + refresh httpOnly) + bcrypt |
| Validación | Zod (compartido entre frontend y backend) |
| Pruebas | Vitest + Supertest |

## Requisitos

- Node.js **24+** (se usa type-stripping nativo y Vite 5)
- npm 11+
- PostgreSQL 16

## Instalación

### 1. Instalar PostgreSQL (si no lo tenés)

```powershell
winget install PostgreSQL.PostgreSQL.16
```

Durante la instalación se configura la contraseña del usuario `postgres`.

### 2. Crear las bases de datos

```powershell
# Base de datos principal
psql -U postgres -h localhost -c "CREATE DATABASE barbersystem;"

# Base de datos de pruebas (para los tests)
psql -U postgres -h localhost -c "CREATE DATABASE barbersystem_test;"
```

> Si el instalador no agrega `psql` al PATH, usá la ruta completa:
> `"C:\Program Files\PostgreSQL\16\bin\psql.exe"`

### 3. Instalar dependencias

```bash
npm install
```

> **Nota (npm 11 en Windows)**: si `npm install` no materializa algunos paquetes (typescript, tsx, esbuild, @types/*), ejecutá este comando para forzar su instalación:
> ```bash
> npm install --no-save typescript tsx esbuild tailwindcss@3.4.14 autoprefixer vitest supertest @types/react @types/react-dom @types/express @types/cors @types/cookie-parser @types/bcryptjs @types/jsonwebtoken @types/supertest --foreground-scripts
> ```
> Es un bug conocido del sistema `allow-scripts` de npm 11 en ciertas máquinas Windows.

### 4. Configurar variables de entorno

```bash
cd server
copy .env.example .env
```

Editar `.env` con la URL de la base de datos y claves JWT:

```
DATABASE_URL="postgresql://postgres:TU_PASSWORD@localhost:5432/barbersystem?schema=public"
JWT_ACCESS_SECRET="clave-secreta-acceso"
JWT_REFRESH_SECRET="clave-secreta-refresh"
```

### 5. Migrar y sembrar

```bash
npm run db:migrate
npm run db:seed
```

## Ejecución

### Desarrollo

```bash
# Frontend + Backend juntos (compila shared, luego levanta puertos 5173 y 4000)
npm run dev

# O por separado
npm run dev:server   # API en http://localhost:4000
npm run dev:client   # Web en http://localhost:5173
```

> El paquete `shared` (esquemas Zod) se compila a `dist/` automáticamente al ejecutar `npm run dev` o `npm run build`. Si se cambia `shared/src`, hay que recompilar (`npm run build -w shared`).

Abrir **http://localhost:5173**

### Producción

```bash
npm run build
npm start   # Sirve la API (los estáticos del frontend se pueden servir con un proxy)
```

Para producción real: configurar `NODE_ENV=production`, claves JWT fuertes, y apuntar `DATABASE_URL` a un PostgreSQL remoto.

## Credenciales de desarrollo

| Rol | Email | Contraseña |
|---|---|---|
| Administrador | `admin@barberstudio.com` | `Admin123!` |
| Recepción | `recepcion@barberstudio.com` | `Recepcion123!` |

> Cambiá estas contraseñas en producción (módulo Usuarios → "Contraseña").

## Estructura del proyecto

```
barberia-system/
├── client/                  # Frontend React + Vite + Tailwind
│   └── src/
│       ├── api/             # Cliente axios + endpoints por módulo
│       ├── components/
│       │   ├── ui/          # Button, Card, Input, Modal, DataTable, Badge, ConfirmDialog, Notification, EmptyState
│       │   └── layout/      # Sidebar, Topbar, Layout, ProtectedRoute
│       ├── contexts/        # AuthContext
│       ├── pages/           # Login, Dashboard, Clientes, Barberos, Servicios, Agenda, Ventas, Productos, Reportes, Usuarios, Configuracion
│       ├── types/           # Tipos de dominio
│       └── utils/           # formatMoneda (PYG), fechas
├── server/                  # Backend Express + Prisma
│   ├── prisma/
│   │   ├── schema.prisma    # Modelo de datos
│   │   └── seed.ts          # Datos demo
│   ├── src/
│   │   ├── config/          # Variables de entorno
│   │   ├── middleware/       # auth (JWT), roles, tenantScope, errorHandler
│   │   ├── modules/         # Un módulo por entidad (routes, controller, service)
│   │   └── utils/           # asyncHandler, errores, formato
│   └── tests/               # Tests de integración (Vitest + Supertest)
└── shared/                  # Esquemas Zod + tipos compartidos frontend/backend
```

## Variables de entorno

Ver `server/.env.example`:

| Variable | Descripción |
|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL |
| `PORT` | Puerto de la API (default 4000) |
| `JWT_ACCESS_SECRET` | Clave para tokens de acceso |
| `JWT_REFRESH_SECRET` | Clave para tokens de refresco |
| `NODE_ENV` | `development` / `production` / `test` |
| `JWT_ACCESS_EXPIRES` | Expiración access (default `2h`) |
| `JWT_REFRESH_EXPIRES` | Expiración refresh (default `7d`) |

## Módulos y permisos

| Módulo | Administrador | Recepción |
|---|---|---|
| Dashboard | ✅ | ✅ |
| Clientes | CRUD completo | CRUD completo |
| Barberos | CRUD completo | Solo lectura |
| Servicios | CRUD completo | Solo lectura |
| Agenda / Turnos | CRUD completo | Crear y modificar |
| Ventas | CRUD completo | Registrar |
| Productos | CRUD completo | Solo lectura |
| Reportes | ✅ | ❌ |
| Usuarios | ✅ | ❌ |
| Configuración | ✅ | ❌ |

## Decisiones técnicas

- **Multi-tenancy preparado**: todas las tablas de negocio tienen `barberiaId`. El middleware `tenantScope` aplica el filtro automáticamente. Para multi-barbería en V2 solo hay que quitar la barbería "por defecto" en el login.
- **Cédula de identidad en clientes**: campo `cedula` (texto) obligatorio y único dentro de cada barbería (`@@unique([barberiaId, cedula])`). Se guarda como texto para conservar cualquier formato (guiones, puntos, letras). Si el cliente fue creado antes de la migración, la cédula se completa con un valor provisional autogenerado (`CI-NNNNNNNN`); hay que editarlo desde Clientes → Editar para cargar la cédula real.
- **Validación de disponibilidad de turnos**: antes de crear/editar un turno se verifica que el barbero esté activo, el servicio activo, el cliente exista, el horario laboral y que no se solape con otro turno.
- **Moneda por defecto**: PYG (Guaraní paraguayo), formateada como `Gs. 30.000`.
- **Eliminación lógica**: clientes, barberos, servicios y productos se desactivan (estado activo/inactivo) para preservar el historial.
- **JWT con refresh**: el refresh token viaja en cookie httpOnly; el access token en localStorage. El interceptor de axios renueva el access automáticamente.
- **Errores**: el middleware central devuelve mensajes amigables y registra el detalle técnico en consola.

## Pruebas

```bash
npm test
```

Cubren: login, permisos por rol, CRUD de clientes/servicios, creación de turnos, rechazo de solapamiento, validación de horario laboral, registro de ventas, cálculo de totales y descuentos.

> Los tests usan la base `barbersystem_test` (configurada en `server/tests/setup.ts`).

## Cómo crear un nuevo usuario

1. Iniciar sesión como **administrador**.
2. Ir a **Usuarios** → **+ Nuevo usuario**.
3. Completar nombre, email, contraseña (mínimo 8 caracteres) y rol (Administrador o Recepción).
4. Guardar.

## Flujo de uso típico

1. Login como admin → Dashboard con estadísticas reales.
2. Clientes → crear cliente.
3. Barberos → crear barbero.
4. Servicios → crear servicio.
5. Agenda → nuevo turno (cliente + barbero + servicio + horario).
6. Completar el turno → registrar el pago en Ventas.
7. Reportes → ver ingresos por período.
