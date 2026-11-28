# Gastos Eventos

PWA para registro rápido de gastos operativos de producción de eventos. Mobile-first (una mano, bottom sheets) y optimizada para tablet/desktop (grillas, modales).

## Stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- PostgreSQL 16 (Docker) + Prisma 6.19.3
- `@google/genai` con Gemini (`gemini-3.8-flash`) para analizar boletas
- `lucide-react`, almacenamiento local en `public/uploads/` (abstraído en `src/lib/storage.ts`)

## Configuración inicial

1. Copiar `.env.example` a `.env` y completar `GEMINI_API_KEY` (opcional).
2. Levantar la base de datos:

```bash
docker compose up -d
```

3. Aplicar migraciones:

```bash
npx prisma migrate dev --name init
```

## Ejecución

```bash
# Desarrollo (accesible desde celular en la misma red)
npm run dev -- -H 0.0.0.0

# Producción
npm run build
npm run start -- -H 0.0.0.0
```

Luego abrir `http://localhost:3000` o `http://IP-de-la-máquina:3000`.

## Variables de entorno

| Variable | Descripción |
|---|---|
| `DATABASE_URL` | Cadena de conexión PostgreSQL (obligatoria) |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Credenciales del contenedor |
| `GEMINI_API_KEY` | Clave de Google AI Studio. Sin ella la app funciona, pero la IA no analiza fotos. **Nunca subir al repositorio** (`.env` está en `.gitignore`). |

## Funcionalidades

- Eventos de 1 o varios días, con totales y exportación CSV (compatible con Excel chileno).
- Gastos con foto, categoría visual, subcategoría obligatoria para combustible, día y monto CLP.
- Análisis de boletas con Gemini: describe, sugiere categoría y detecta el monto.
- Filtro por día con subtotales, desglose por categoría, eliminación con "Deshacer".
- PWA instalable con service worker y página offline.
