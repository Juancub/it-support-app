import { useEffect, useRef } from 'react';
import { ArrowUpDown, RotateCcw, Search, X } from 'lucide-react';
import {
  SUPPORT_PRIORITIES,
  SUPPORT_STATUSES,
  type SupportPriority,
  type SupportStatus,
} from '@/domain/entities/SupportRequest';
import type { SortDirection, SortField } from '@/domain/ports/SupportRequestRepository';
import {
  PRIORITY_META,
  SORT_OPTIONS,
  STATUS_META,
} from '@/presentation/constants/supportLabels';
import {
  useFilterStore,
  type PriorityFilterValue,
  type StatusFilterValue,
} from '@/presentation/state/useFilterStore';

export function FilterToolbar() {
  const search = useFilterStore((state) => state.search);
  const status = useFilterStore((state) => state.status);
  const priority = useFilterStore((state) => state.priority);
  const sortBy = useFilterStore((state) => state.sortBy);
  const sortDir = useFilterStore((state) => state.sortDir);
  const setSearch = useFilterStore((state) => state.setSearch);
  const setStatus = useFilterStore((state) => state.setStatus);
  const setPriority = useFilterStore((state) => state.setPriority);
  const setSort = useFilterStore((state) => state.setSort);
  const resetFilters = useFilterStore((state) => state.resetFilters);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const hasActiveFilters =
    search.trim().length > 0 ||
    status !== 'all' ||
    priority !== 'all' ||
    sortBy !== 'createdAt' ||
    sortDir !== 'desc';

  const currentSortValue = `${sortBy}:${sortDir}`;

  return (
    <section
      aria-label="Búsqueda y filtros de solicitudes"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <label htmlFor="support-search" className="sr-only">
            Buscar por título, descripción, cliente o código
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            id="support-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por título, descripción, cliente o ID... (tecla /)"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-indigo-500"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="filter-status" className="sr-only">
            Filtrar por estado
          </label>
          <select
            id="filter-status"
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilterValue)}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 transition-colors hover:border-slate-400"
          >
            <option value="all">Todos los estados</option>
            {SUPPORT_STATUSES.map((item: SupportStatus) => (
              <option key={item} value={item}>
                {STATUS_META[item].label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="filter-priority" className="sr-only">
            Filtrar por prioridad
          </label>
          <select
            id="filter-priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value as PriorityFilterValue)}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 transition-colors hover:border-slate-400"
          >
            <option value="all">Todas las prioridades</option>
            {SUPPORT_PRIORITIES.map((item: SupportPriority) => (
              <option key={item} value={item}>
                {PRIORITY_META[item].label}
              </option>
            ))}
          </select>
        </div>

        <div className="relative md:col-span-3">
          <label htmlFor="sort-requests" className="sr-only">
            Ordenar solicitudes
          </label>
          <ArrowUpDown
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <select
            id="sort-requests"
            value={currentSortValue}
            onChange={(event) => {
              const [field, direction] = event.target.value.split(':') as [
                SortField,
                SortDirection,
              ];
              setSort(field, direction);
            }}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-800 transition-colors hover:border-slate-400"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-xs font-medium text-slate-500">Filtros activos:</span>

          {search.trim().length > 0 && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              <span>Búsqueda: &ldquo;{search.trim()}&rdquo;</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}

          {status !== 'all' && (
            <button
              type="button"
              onClick={() => setStatus('all')}
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800 hover:bg-indigo-100 cursor-pointer"
            >
              <span>Estado: {STATUS_META[status].label}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}

          {priority !== 'all' && (
            <button
              type="button"
              onClick={() => setPriority('all')}
              className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              <span>Prioridad: {PRIORITY_META[priority].label}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Limpiar todo
          </button>
        </div>
      )}
    </section>
  );
}
