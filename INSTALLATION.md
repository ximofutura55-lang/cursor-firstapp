# ChurnGuard - Instalación y Puesta en Marcha

Guía paso a paso para levantar el proyecto completo (backend + frontend), configurar el entorno y probar los endpoints.

## Requisitos previos
- Node.js 18+ y npm 9+
- PostgreSQL 14+ (o el motor que use tu backend)
- Git
- pnpm (opcional) o yarn (opcional)

## 1) Clonar el repositorio
```bash
git clone <TU_REPO_URL>
cd <TU_REPO_DIR>
```

## 2) Variables de entorno
Crea un archivo `.env` en la raíz del backend con las variables necesarias. Ejemplo típico:

```bash
# Backend
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/churnguard"
PORT=4000
JWT_SECRET="cambia_esto_por_un_secreto_seguro"
# Notificaciones / Emails (si aplica)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=tu_usuario
SMTP_PASS=tu_password
FRONTEND_URL=http://localhost:5173
```

Ajusta los valores a tu entorno local. Si tu backend necesita otras variables, agrégalas aquí.

## 3) Instalar dependencias
### Backend
```bash
cd backend
npm install
```

### Frontend
```bash
cd ../frontend
npm install
```

> Si usas pnpm o yarn, sustituye `npm install` por `pnpm i` o `yarn`.

## 4) Base de datos con Prisma
Asegúrate de tener el servicio de base de datos corriendo.

```bash
# En la carpeta del backend
cd backend
# Generar Cliente Prisma
npx prisma generate
# Ejecutar migraciones
npx prisma migrate dev --name init
# (Opcional) Semillas de datos si tienes seed configurado
npm run seed
```

## 5) Ejecutar el proyecto en desarrollo
En dos terminales separadas:

- Backend:
```bash
cd backend
npm run dev
```

- Frontend:
```bash
cd frontend
npm run dev
```

- Abre `http://localhost:5173` en tu navegador.

## 6) Configurar Axios y CORS
Asegúrate de que el backend permita CORS desde `http://localhost:5173`.

En el frontend, configura la baseURL de Axios (por ejemplo, en `src/utils/api.js`):

```js
import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000',
  withCredentials: true,
});
```

Crea o ajusta `VITE_API_URL` en `frontend/.env.local` si necesitas un valor distinto:

```bash
VITE_API_URL=http://localhost:4000
```

## 7) Probar endpoints principales
Puedes usar `curl`, `HTTPie` o una colección de Postman/Insomnia.

Ejemplos con `curl` (ajusta rutas según tu backend):

```bash
# Salud
curl -i http://localhost:4000/health

# Usuarios en riesgo de churn
curl -s http://localhost:4000/users/at-risk | jq

# Métricas del dashboard
curl -s http://localhost:4000/dashboard/metrics | jq

# Configuración de notificaciones (GET)
curl -s http://localhost:4000/settings/notifications | jq
```

Si hay endpoints protegidos, primero autentícate y usa el token o cookies adecuadas.

## 8) Scripts útiles
Frontend:
- `npm run dev`: arranca Vite en modo desarrollo en `5173`.
- `npm run build`: build de producción.
- `npm run preview`: sirve el build de producción localmente.

Backend (ejemplos comunes, revisa tu `package.json` real):
- `npm run dev`: arranca el servidor con reload.
- `npm run build`: compila (si aplica).
- `npm run start`: inicia el servidor con el build (si aplica).

## 9) Troubleshooting
- "CORS error" en el navegador:
  - Verifica CORS en el backend, origen `http://localhost:5173` permitido.
  - Comprueba `VITE_API_URL` y que el backend corra en el puerto correcto.
- "ECONNREFUSED" o tiempo de espera:
  - Asegúrate de que el backend esté arriba y accesible.
  - Verifica firewall o puertos ocupados.
- Prisma no conecta a DB:
  - Revisa `DATABASE_URL` en `.env` y que la DB esté corriendo.
  - Ejecuta `npx prisma migrate dev` para crear el esquema inicial.
- Variables de entorno no se reflejan en el frontend:
  - Asegúrate de usar el prefijo `VITE_` (por ejemplo `VITE_API_URL`).
  - Reinicia `npm run dev` tras cambios.
- Error 404 en rutas del frontend al refrescar:
  - Usa `vite preview` o configura fallback en el servidor de producción.
- Estilos de Tailwind no aplican:
  - Confirma que `content` en `tailwind.config.js` cubra `./index.html` y `./src/**/*.{js,jsx,ts,tsx}`.
  - Verifica que importes `index.css` con `@tailwind base; @tailwind components; @tailwind utilities;`.

## 10) Deploy (resumen rápido)
- Frontend: `npm run build` genera `dist/` para servir estáticamente.
- Backend: configurar variables de entorno en el servidor y levantar el proceso (PM2, Docker, etc.).
- Asegurar CORS, HTTPS, dominios y secretos.

---

¡Listo! Con esto deberías poder levantar ChurnGuard localmente y empezar a desarrollar el frontend completo.