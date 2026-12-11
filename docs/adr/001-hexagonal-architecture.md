# ADR-001: Adopción de Arquitectura Hexagonal en el Frontend

- **Estado:** Aceptada
- **Fecha:** 2026-12-10

## Contexto
Las aplicaciones React medianas y grandes suelen degradarse cuando los componentes de UI llaman directamente a `fetch`, mezclan validaciones de negocio con estado visual y acoplan los tipos de dominio al contrato crudo del backend. Esto dificulta las pruebas unitarias, el reemplazo de fuentes de datos y la evolución ante cambios de API.

## Decisión
Separar el código fuente en cinco capas explícitas aplicando principios SOLID (especialmente Responsabilidad Única e Inversión de Dependencias):
- `src/domain/`: Entidad `SupportRequest`, reglas de SLA y transición de estados, esquemas Zod y el puerto `SupportRequestRepository`. Sin dependencias de React ni de HTTP.
- `src/application/`: Casos de uso (`ListSupportRequestsUseCase`, `GetSupportRequestByIdUseCase`, `CreateSupportRequestUseCase`, `UpdateSupportRequestUseCase`) y contenedor de inyección de dependencias (`container.ts`).
- `src/infrastructure/`: `HttpClient` (manejo de `AbortSignal` y mapeo de errores HTTP), adaptador `HttpSupportRequestRepository` (traducción DTO → Dominio) y capa de red simulada con MSW.
- `src/presentation/`: Rutas, páginas, componentes accesibles, hooks de TanStack Query y stores de Zustand.
- `src/shared/`: Jerarquía de errores tipados (`AppError`) y utilidades puras.

## Consecuencias
- **Positivas:** Reglas de negocio y casos de uso probables en milisegundos sin montar el DOM; cambiar la API mock por el backend real en AWS requiere únicamente ajustar `VITE_API_BASE_URL` y desactivar `VITE_ENABLE_MSW` (o inyectar otro adaptador en `container.ts`).
- **Compensaciones:** Introduce más archivos iniciales que una estructura plana, pero evita deuda técnica y "código espagueti" a medida que crece el producto.
