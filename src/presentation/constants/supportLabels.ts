import type { SupportPriority, SupportStatus } from '@/domain/entities/SupportRequest';
import type { SortDirection, SortField } from '@/domain/ports/SupportRequestRepository';

export interface BadgeMeta {
  label: string;
  description: string;
  badgeClass: string;
  dotClass: string;
}

export const PRIORITY_META: Readonly<Record<SupportPriority, BadgeMeta>> = {
  critical: {
    label: 'Crítica',
    description: 'Interrupción total de servicio o riesgo crítico de seguridad (SLA 4h)',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-600',
  },
  high: {
    label: 'Alta',
    description: 'Funcionalidad clave degradada sin alternativa inmediata (SLA 12h)',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
    dotClass: 'bg-amber-600',
  },
  medium: {
    label: 'Media',
    description: 'Incidencia parcial con solución temporal disponible (SLA 24h)',
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-200',
    dotClass: 'bg-sky-600',
  },
  low: {
    label: 'Baja',
    description: 'Consulta, mejora menor o solicitud planificable (SLA 72h)',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-500',
  },
};

export const STATUS_META: Readonly<Record<SupportStatus, BadgeMeta>> = {
  open: {
    label: 'Abierta',
    description: 'Pendiente de diagnóstico inicial o asignación',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-600',
  },
  in_progress: {
    label: 'En progreso',
    description: 'Especialista trabajando activamente en la solución',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
    dotClass: 'bg-violet-600',
  },
  resolved: {
    label: 'Resuelta',
    description: 'Solución aplicada a la espera de validación y cierre',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  closed: {
    label: 'Cerrada',
    description: 'Solicitud finalizada y confirmada por el cliente',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    dotClass: 'bg-slate-500',
  },
};

export interface SortOption {
  value: `${SortField}:${SortDirection}`;
  label: string;
  sortBy: SortField;
  sortDir: SortDirection;
}

export const SORT_OPTIONS: readonly SortOption[] = [
  { value: 'createdAt:desc', label: 'Más recientes primero', sortBy: 'createdAt', sortDir: 'desc' },
  { value: 'createdAt:asc', label: 'Más antiguas primero', sortBy: 'createdAt', sortDir: 'asc' },
  { value: 'priority:desc', label: 'Mayor prioridad primero', sortBy: 'priority', sortDir: 'desc' },
  { value: 'priority:asc', label: 'Menor prioridad primero', sortBy: 'priority', sortDir: 'asc' },
  { value: 'updatedAt:desc', label: 'Actualizadas recientemente', sortBy: 'updatedAt', sortDir: 'desc' },
];
