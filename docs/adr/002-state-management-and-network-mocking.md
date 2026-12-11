# ADR-002: Separación de Estado (TanStack Query, Zustand, RHF + Zod) y Mock a Nivel de Red con MSW

- **Estado:** Aceptada
- **Fecha:** 2026-12-10

## Contexto
Un error frecuente en frontends React es volcar datos del servidor, filtros de UI y borradores de formularios dentro de un único store global, generando re-renders en cascada, caché inconsistente y cancelación deficiente de peticiones. Además, simular APIs reemplazando servicios en memoria omite la capa HTTP real (serialización JSON, query strings, códigos 4xx/5xx y `AbortSignal`).

## Decisión
1. **TanStack Query** gestiona exclusivamente el *server state* (caché, deduplicación, `keepPreviousData`, invalidación inteligente y propagación automática de `AbortSignal` hacia `fetch`).
2. **Zustand** gestiona únicamente *client state* separado en stores atómicos con selectores granulares:
   - `useFilterStore` (persistido en `localStorage` para conservar filtros/ordenamiento).
   - `useDraftStore` (persistido en `sessionStorage` para proteger cambios no guardados ante errores 5xx/red).
   - `useToastStore` (aislado para que las notificaciones no re-rendericen tablas ni formularios).
3. **React Hook Form + Zod** gestionan formularios no controlados, reduciendo re-renders por pulsación de tecla y compartiendo el mismo esquema de validación con la capa de dominio.
4. **Mock Service Worker (MSW)** intercepta las peticiones reales a nivel de red (`msw/browser` en desarrollo/demo y `msw/node` en Vitest), garantizando que el mismo `HttpClient` y `HttpSupportRequestRepository` sean ejercitados de extremo a extremo.

## Consecuencias
- **Positivas:** Rendimiento predecible (mínimos re-renders), cancelación real de peticiones obsoletas, prevención de pérdida de datos ante caídas de red y fidelidad total entre entorno simulado y producción.
- **Compensaciones:** Requiere inicializar el archivo `public/mockServiceWorker.js` para el entorno de navegador.
