# FrontBase Angular

Base frontend en **Angular 21** (standalone) para consumir el API NestJS 11 con autenticación por **cookies HttpOnly** (`access_token`, `refresh_token`).

## Requisitos

- Node.js 20.19+ o 22.12+ (recomendado LTS)
- Backend en `http://localhost:3000` con CORS apuntando a `http://localhost:4200` y `credentials: true`

## Configuración del API

Edita `src/environments/environment.ts`:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api',
};
```

En producción, usa `environment.prod.ts` (reemplazo automático en `ng build`) y alinea dominio HTTPS, `SameSite`, `COOKIE_SECURE` y `FRONTEND_URL` en el backend.

## Credenciales de prueba (seed)

| Usuario | Contraseña |
|---------|------------|
| `admin@example.com` | `Admin123!` |

## Autenticación (contrato)

- **No** se guardan tokens en `localStorage` / `sessionStorage`.
- **No** se usa cabecera `Authorization: Bearer`.
- Todas las peticiones al `apiUrl` envían `withCredentials: true` (interceptor global).
- Tras login, el navegador almacena cookies HttpOnly; comprueba su presencia en DevTools → Application → Cookies (sin leer valores).
- Ante `401` en rutas protegidas, el front intenta **una vez** `POST /api/auth/refresh` y reintenta la petición original.

## Scripts

```bash
npm install
npm start      # http://localhost:4200
npm run build  # compilación producción
```

## Rutas

| Ruta | Descripción |
|------|-------------|
| `/login` | Formulario de acceso |
| `/dashboard` | Panel autenticado |
| `/admin/users` | Listado de usuarios (rol `ADMIN`) |

## Referencias backend

- Swagger: `http://localhost:3000/api/docs`
- Health: `GET /api/health`
