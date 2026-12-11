# Mesa de Soporte TI — Gestión de Solicitudes Tecnológicas

Aplicación web SPA desarrollada en **React + TypeScript** con **Arquitectura Hexagonal**, foco en **experiencia de usuario (UX)**, accesibilidad (WCAG AA) y **simulación de red con Mock Service Worker (MSW)**. Incluye el modelado relacional y consultas analíticas en **PostgreSQL**, además de la **arquitectura de despliegue en AWS** y sus registros de decisiones arquitectónicas (**ADRs**).

---

## Funcionalidades implementadas

- **Listado operativo (`/`)**:
  - Consulta REST interceptada a nivel de red por MSW (`GET /api/support-requests`).
  - Búsqueda con *debounce* (título, descripción, cliente, responsable e ID) y atajo de teclado `/`.
  - Filtros combinables por estado y prioridad, tarjetas KPI interactivas, chips de filtros activos y ordenamiento por fecha de creación, actualización o prioridad.
  - Paginación con tamaño de página configurable y **persistencia automática de filtros** en `localStorage`.
  - Cancelación automática de peticiones obsoletas (`AbortSignal`) vía TanStack Query.
  - Diseño adaptable: tabla semántica en escritorio y tarjetas accesibles en móvil/tablet.
- **Detalle y gestión (`/requests/:id`)**:
  - Visualización completa de la incidencia, metadatos temporales e indicador de **SLA vencido** según prioridad.
  - Cambio de estado (respetando transiciones válidas de dominio), prioridad y responsable.
  - **Modal de confirmación accesible** (trampa de foco, `Escape`, resumen antes → después).
  - **Protección contra pérdida de datos ante fallos de red**: ante un error HTTP 500 o desconexión, los cambios del usuario se respaldan localmente (`sessionStorage` + estado del formulario) con botón de reintento inmediato.
  - Manejo dedicado para recursos inexistentes (**HTTP 404**).
- **Creación de solicitudes (`/requests/new`)**:
  - Formulario gestionado con **React Hook Form + Zod** con validaciones claras en español, selector visual de prioridad con SLA y contador aislado de caracteres.
  - Prevención de doble envío (`isSubmitting` + `isPending`).
  - Manejo de errores HTTP 4xx (incluyendo mapeo de `fieldErrors` por campo) y 5xx sin perder lo escrito.
- **Simulador de red MSW integrado en la UI**:
  - Botón **«Simulador MSW»** en la barra superior que permite ajustar latencia (`0 ms`, `350 ms`, `1200 ms`), inyectar errores **400 / 404 / 500** por alcance (`todas`, `solo lecturas`, `solo escrituras`) y reiniciar el conjunto de datos inicial en cualquier momento.

---

## Requisitos previos

- **Node.js** `>= 20.17.0`
- **npm** `>= 10.x`

---

## Instalación

```bash
cd it-support-app
npm install
```

Si necesitas regenerar el Service Worker de MSW:

```bash
npm run msw:init
```

---

## Variables de entorno

Copia `.env.example` a `.env` (no contiene secretos reales; cualquier credencial sensible vive únicamente en backend / AWS Secrets Manager):

```env
# URL base de la API REST (interceptada por MSW cuando VITE_ENABLE_MSW=true)
VITE_API_BASE_URL=/api

# Habilitar Mock Service Worker en el navegador (true | false)
VITE_ENABLE_MSW=true

# Latencia simulada por defecto en milisegundos para MSW
VITE_MSW_DEFAULT_DELAY_MS=350
```

> Para conectar un backend real (por ejemplo Amazon API Gateway + Lambda), basta con configurar `VITE_ENABLE_MSW=false` y apuntar `VITE_API_BASE_URL` al endpoint real sin modificar ningún componente de React ni caso de uso.

---

## Comandos disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo Vite con MSW activo a nivel de red |
| `npm run build` | Compila TypeScript (`tsc -b`) y genera el bundle de producción en `dist/` |
| `npm run preview` | Sirve localmente el build de producción |
| `npm run typecheck` | Verifica tipado estricto (`tsc --noEmit`) |
| `npm run lint` | Ejecuta ESLint con reglas estrictas (prohibido `any` y código sin uso) |
| `npm test` | Ejecuta todas las pruebas unitarias e integración (Vitest + RTL + `msw/node`) |
| `npm run test:watch` | Ejecuta las pruebas en modo interactivo |
| `npm run test:coverage` | Genera reporte de cobertura de pruebas |

---

## Arquitectura y decisiones técnicas

### 1. Arquitectura Hexagonal y principios SOLID
```text
src/
├── domain/          # Entidad SupportRequest, reglas de SLA/transiciones, Zod schemas y puerto SupportRequestRepository
├── application/     # Casos de uso (List, GetById, Create, Update) y contenedor DI (container.ts)
├── infrastructure/  # HttpClient (AbortSignal + mapeo de errores), HttpSupportRequestRepository y MSW (browser/node)
├── presentation/    # Rutas (React Router), páginas, componentes accesibles, hooks TanStack Query y stores Zustand
└── shared/          # Jerarquía de errores tipados (AppError) y utilidades puras (fechas, cn)
```
- **Inversión de Dependencias (DIP):** la capa `presentation/` y `application/` jamás importan `fetch` ni detalles de `infrastructure/`; operan a través de `appContainer` y el puerto `SupportRequestRepository`.
- **Responsabilidad Única (SRP):** cada caso de uso, store y componente cumple una función acotada, evitando archivos monolíticos o código espagueti.

### 2. Control estricto de estado y prevención de re-renders
- **TanStack Query** maneja exclusivamente el *server state* (`keepPreviousData`, invalidación selectiva y cancelación con `AbortSignal`).
- **Zustand** se divide en 3 stores atómicos (`useFilterStore`, `useDraftStore`, `useToastStore`) consumidos mediante selectores primitivos granulares, de modo que mostrar un toast o cambiar de página no re-renderiza componentes no relacionados.
- **React Hook Form + Zod** mantiene inputs no controlados; contadores reactivos como `DescriptionCharacterCounter` están aislados con `useWatch` para no re-renderizar el formulario completo al teclear.
- Componentes de lista (`SupportRequestRow`, `SupportRequestCard`, `SummaryCards`, `Pagination`, `PriorityBadge`, `StatusBadge`) utilizan `React.memo` con callbacks estables (`useCallback`).

### 3. Accesibilidad y UX
- Enlace *«Saltar al contenido principal»*, landmarks semánticos (`<header>`, `<nav>`, `<main>`, `<aside>`, `<table>`), `aria-live` para anuncios dinámicos y foco visible (`focus-visible`).
- Diálogo de confirmación con trampa de foco por teclado (`Tab` / `Shift+Tab`), cierre con `Escape` y retorno del foco al disparador.
- Contraste AA+ y badges con indicador textual + punto de color (el color nunca es el único portador de significado).

---

## Entregables complementarios

- **PostgreSQL:**
  - [database/schema.sql](./database/schema.sql): tablas normalizadas (`customers`, `users`, `support_requests`, `support_request_history`), restricciones `CHECK`, índices compuestos/parciales/GIN y triggers de auditoría automática.
  - [database/queries.sql](./database/queries.sql): las 5 consultas analíticas/operativas requeridas con manejo correcto de zonas horarias (`TIMESTAMPTZ` + `AT TIME ZONE`).
- **Arquitectura AWS y ADRs:**
  - [docs/architecture.md](./docs/architecture.md): diseño detallado de despliegue, seguridad, escalabilidad, alta disponibilidad, costos, ambientes y CI/CD.
  - [docs/architecture-diagram.svg](./docs/architecture-diagram.svg): diagrama vectorial de la arquitectura AWS.
  - [docs/adr/001-hexagonal-architecture.md](./docs/adr/001-hexagonal-architecture.md)
  - [docs/adr/002-state-management-and-network-mocking.md](./docs/adr/002-state-management-and-network-mocking.md)
  - [docs/adr/003-aws-serverless-deployment.md](./docs/adr/003-aws-serverless-deployment.md)

---

## Limitaciones actuales y mejoras futuras

### Limitaciones
- Los datos creados o modificados viven en la memoria/sesión de MSW (`sessionStorage`), por lo que no se comparten entre navegadores distintos hasta conectar el backend real en AWS.
- La autenticación/autorización (Amazon Cognito + RBAC) está diseñada a nivel de arquitectura y pendiente de integración cuando se conecte el backend productivo.

### Mejoras futuras
- Integrar historial visual de auditoría en la vista de detalle consumiendo `support_request_history` desde PostgreSQL.
- Añadir pruebas E2E con Playwright + auditoría automatizada de accesibilidad (`axe-core`) en el pipeline de CI.
- Incorporar actualizaciones optimistas con rollback automático y soporte de comentarios/adjuntos vía URLs prefirmadas de Amazon S3.
- Sincronización bidireccional de filtros con query params de la URL para compartir vistas filtradas por enlace.
