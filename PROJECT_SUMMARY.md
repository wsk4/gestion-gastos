# Gastos Eventos - PWA de Registro de Gastos Operativos

## Estado Actual
✅ **Build exitoso**: `npm run build` pasa TypeScript y todas las rutas compilan.
✅ **Servidor dev**: Corriendo en `http://0.0.0.0:3000` (acceso local y LAN).
✅ **Lint**: Pasa sin errores (3 errores corregidos en effects).
✅ **PWA**: Manifest, íconos, service worker y viewport configurados.
✅ **APIs**: Todas funcionando - eventos, gastos, upload, analyze-receipt (fallback 503 cuando sin key de Gemini).
✅ **Base de datos**: PostgreSQL 16 via Docker saludable, migraciones aplicadas.
✅ **Interfaz**: Completa - home, new event sheet, event detail, expense form, image viewer.

## Comandos de Ejecución

| Propósito | Comando |
|---|---|
| Desarrollo local | `npm run dev -- -H 0.0.0.0` |
| Build de producción | `npm run build` |
| Servir producción | `npm run start -- -H 0.0.0.0` |
| Lint | `npm run lint` |

El servidor escucha en `0.0.0.0:3000`, accesible tanto en `localhost` como en la red local (`http://IP-de-la-máquina:3000`).

## Arquitectura y Decisiones Clave

### Stack
- **Next.js 16.4.6** con App Router y TypeScript
- **Tailwind CSS v4** con configuración Turbopack (`@tailwindcss/turbopack`)
- **Prisma ORM** versión 6.19.3 (cliente y CLI pinados, no actualizar a 7/8 sin migración)
- **PostgreSQL 16-alpine** via Docker
- **@google/genai** para análisis de recibos con Gemini 2.5 Flash
- **lucide-react** para iconos

### Base de Datos (Prisma Schema)
- `Event`: id (cuid), name, isMultiDay, totalDays, startDate, status (ACTIVE/COMPLETED), createdAt, expenses (cascade delete)
- `Expense`: id (cuid), eventId (cascade), category (fijos), subCategory?, amount (CLP Int), dayNumber, aiDescription, imageUrl, createdAt

### API Routes
| Ruta | Método | Descripción |
|---|---|---|
| `/api/events` | GET, POST | Listar/crear eventos |
| `/api/events/[id]` | GET, PATCH | Obtener/actualizar evento (toggle status) |
| `/api/events/[id]/export` | GET | Exportar CSV (BOM + punto y coma para Excel chileno) |
| `/api/expenses` | POST | Crear gasto con validación de categoría y subcategoría |
| `/api/expenses/[id]` | DELETE | Eliminar gasto |
| `/api/upload` | POST | Subir imagen (úsabot abstraction `src/lib/storage.ts`) |
| `/api/analyze-receipt` | POST | IA Gemini: retorna JSON con description, suggestedCategory, suggestedSubCategory, detectedAmount |

### Fallback de IA
Cuando `GEMINI_API_KEY` está vacío (como en `.env` actual), el endpoint retorna HTTP 503 con mensaje amigable en español: *"La IA no está configurada. Agrega GEMINI_API_KEY en el archivo .env y reinicia el servidor."* La app continúa funcionando permitiendo entrada manual.

### Diseño Responsivo

**Mobile-First (<768px)**:
- Una mano: barras de acción fijas en la bottom
- `env(safe-area-inset-bottom)` para espaciar evitando muescas
- Bottom-sheet forms desde abajo
- Grid 1 columna
- Tabs apilados, bottom navigation bar fija

**Tablet/Desktop (≥768px)**:
- `max-w-5xl`/`6xl` centrado
- Grillas multi-columnas (2-3 columnas)
- Modales centrados / drawers laterales
- Hover states claros
- `max-w-5xl` en detail view: aside resumen (4 columnas) + sección principal (8 columnas)

### Touch & Accesibilidad
- Altura mínima de botones: `min-h-[48px]`
- Estados `:active` con `active:scale-95` / `active:scale-97` en móvil
- Estados `:hover` en desktop
- `aria-label` en todos los elementos interactivos importantes
- `inputMode="numeric"` en campos de monto CLP
- `capture="environment"` en inputs de tipo file para cámara trasera en celular
- `viewport-fit=cover` en meta tags

### Formulario de Gasto (Bottom Sheet / Modal)

1. **Foto + IA**: Cámara directa o upload, compresión a max 1280px ancho / JPEG quality 0.8. IA en paralelo muestra "Analizando...". Autocompleta categoría, subcategoría (Bencina/Petróleo si combustible), monto detectado y descripción.

2. **Categoría**: Grilla de botones visuales. Al seleccionar "Combustible" aparecen obligatoriamente [Bencina] / [Petróleo].

3. **Día**: Pills `[Día 1]`, `[Día 2]`, etc. solo si evento es multi-día.

4. **Monto**: `inputMode="numeric"` con formato CLP `$15.000` mientras se escribe (puntos de miles automáticos).

5. **Guardar**: Valida categoría+subcategoría y monto > 0, guarda en PostgreSQL, actualiza totales al instante con `router.refresh()`.

### PWA
- **Manifest**: name "Gastos Eventos", display "standalone", theme-color `#080a0e`, lang "es-CL"
- **Íconos**: 192x192, 512x512, maskable-512, apple-touch-icon 180x180
- **Service Worker**: Network-first con fallback offline (`/offline.html`), cachea navegación y assets estáticos
- **Viewport**: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`
- **Registro**: Always registered via `RegisterServiceWorker` componente raíz

### Tema Oscuro Alto Contraste
- Paleta: `bg:#080a0e`, `surface:#10141b`, `line:#232b38`, `ink:#f2f5fa`, `muted:#93a1b5`
- Brand: `#8b7cff` (purple), `money:#34d399` (verde), `cyan:#22d3ee`
- Sombras: `shadow-xl`, `shadow-lg`, `shadow-2xl`
- Animations: `animate-fade-in`, `animate-sheet-up`, `animate-modal-in`, `animate-pop-in`
- `prefers-reduced-motion: reduce` desactiva animations

### CSV Export
- BOM + separador punto y coma (`\uFEFF;`), formato chileno para Excel
- Descarga desde `/api/events/[id]/export` con atributo `download`

### Características Adicionales
- **Fechas** con `timeZone: "America/Santiago"` para consistencia hidratación
- **Sheet component** responsivo: móvil = bottom sheet, desktop = modal centrado con `md:max-w-2xl`
- **Image viewer** con zoom (`w-[200%]` en móvil, `scale-1.75` desktop), cierre con ESC, navegación por clic fuera
- **Status toasts** fijos en bottom con `env(safe-area-inset-bottom)`, animación `pop-in`
- **`.gitignore`**: `/public/uploads/*` excepto `/public/uploads/.gitkeep`

## Datos de Prueba en la Base de Datos

Eventos actuales:
| Nombre | Status | Gastos | Total |
|---|---|---|---|
| Matrimonio Peñaflor | ACTIVE | 7 | $97.640 |
| Evento Corporativo Tech | COMPLETED | 2 | $109.990 |
| Prueba E2E Aniversario | ACTIVE | 0 | $0 |

## Próximos Pasos Recomendados
1. (Opcional) Agregar `GEMINI_API_KEY` al `.env` para habilitar análisis automático de fotos
2. Verificar que las screenshots de Playwright sean consistentes (contexto móvil ya configurado con `viewport: { width: 390, height: 844 }`)
3. Revisar el flujo de delete en móvil - confirmar que el `active:scale-95` no cause problemas de clic
4. Considerar migración de `localStorage` a S3/R2 cuando esté listo para producción