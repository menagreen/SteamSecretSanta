# Intercambio Navideño en Steam

Aplicación web en **Next.js (App Router + TypeScript + Tailwind CSS)** con **Prisma + PostgreSQL**, pensada para desplegarse en **Vercel** y organizar intercambios de juegos en Steam (Amigo Secreto).

## Características

- **Inicio de sesión con Steam (OpenID 2.0)**: Sin contraseñas, verifica el SteamID64 real de cada participante.
- **Lectura automática de Wishlist y precios**: Obtiene la lista de deseos pública de Steam y filtra los juegos cuyo precio actual esté dentro del rango definido para el intercambio (con soporte multi-moneda: MXN, USD, EUR, ARS, CLP, COP).
- **Gestión del administrador**: Crea el intercambio, define rango de precios, fecha, abre o cierra inscripciones, confirma participantes y ejecuta el sorteo.
- **Privacidad estricta**:
  - Cada participante ve únicamente a su **amigo secreto** y los juegos elegibles de su wishlist. Nunca sabe quién le regala a él.
  - Solo el **administrador** del intercambio puede ver la tabla completa de asignaciones.

## Despliegue en Vercel

1. Crea una base de datos PostgreSQL gratuita en **Neon** o **Supabase** (o desde el Marketplace de Vercel).
2. Configura las siguientes variables de entorno en Vercel (consulta `.env.example`):
   - `DATABASE_URL`: Cadena de conexión PostgreSQL (`?sslmode=require`).
   - `SESSION_SECRET`: Cadena aleatoria de al menos 32 caracteres para firmar las cookies de sesión.
   - `NEXT_PUBLIC_APP_URL`: URL pública de tu app en Vercel (ej. `https://tu-app.vercel.app`).
   - `STEAM_API_KEY` *(recomendada)*: Llave de [Steam Web API](https://steamcommunity.com/dev/apikey).
3. Ejecuta `npx prisma db push` contra tu base de datos de producción para crear las tablas.
4. Despliega con Vercel (`npm run build` ejecuta `prisma generate && next build`).

## Desarrollo local

```bash
cp .env.example .env
# Configura DATABASE_URL y SESSION_SECRET en .env
npm install
npx prisma db push
npm run dev
```

## Pruebas

```bash
npm test
npm run lint
npm run build
```
