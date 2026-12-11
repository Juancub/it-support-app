import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RotateCcw } from 'lucide-react';
import { FilterToolbar } from '@/presentation/components/requests/FilterToolbar';
import { Pagination } from '@/presentation/components/requests/Pagination';
import { SummaryCards } from '@/presentation/components/requests/SummaryCards';
import {
  SupportRequestTable,
  SupportRequestTableSkeleton,
} from '@/presentation/components/requests/SupportRequestTable';
import { Button } from '@/presentation/components/ui/Button';
import { EmptyState, ErrorState } from '@/presentation/components/ui/StateFeedback';
import { useDebouncedValue } from '@/presentation/hooks/useDebouncedValue';
import { useSupportRequestsQuery } from '@/presentation/hooks/useSupportRequests';
import {
  useFilterStore,
  type PriorityFilterValue,
  type StatusFilterValue,
} from '@/presentation/state/useFilterStore';
import { getUserFriendlyErrorMessage } from '@/shared/errors/AppError';

export function SupportRequestListPage() {
  const search = useFilterStore((state) => state.search);
  const status = useFilterStore((state) => state.status);
  const priority = useFilterStore((state) => state.priority);
  const sortBy = useFilterStore((state) => state.sortBy);
  const sortDir = useFilterStore((state) => state.sortDir);
  const page = useFilterStore((state) => state.page);
  const pageSize = useFilterStore((state) => state.pageSize);
  const setStatus = useFilterStore((state) => state.setStatus);
  const setPriority = useFilterStore((state) => state.setPriority);
  const setPage = useFilterStore((state) => state.setPage);
  const setPageSize = useFilterStore((state) => state.setPageSize);
  const resetFilters = useFilterStore((state) => state.resetFilters);

  const debouncedSearch = useDebouncedValue(search, 250);

  const queryParams = useMemo(
    () => ({
      page,
      pageSize,
      search: debouncedSearch,
      status,
      priority,
      sortBy,
      sortDir,
    }),
    [page, pageSize, debouncedSearch, status, priority, sortBy, sortDir],
  );

  const { data, isPending, isFetching, isError, error, refetch } =
    useSupportRequestsQuery(queryParams);

  const handleQuickFilter = useCallback(
    (nextStatus: StatusFilterValue, nextPriority: PriorityFilterValue) => {
      setStatus(nextStatus);
      setPriority(nextPriority);
    },
    [setStatus, setPriority],
  );

  const hasFiltersApplied =
    search.trim().length > 0 || status !== 'all' || priority !== 'all';

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Solicitudes de soporte
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitorea, prioriza y gestiona incidencias tecnológicas de clientes en tiempo real.
          </p>
        </div>
        <div aria-live="polite" className="text-xs font-medium text-slate-500">
          {data && !isPending && (
            <span>
              {data.total} {data.total === 1 ? 'resultado encontrado' : 'resultados encontrados'}
            </span>
          )}
        </div>
      </div>

      <SummaryCards
        summary={data?.summary}
        activeStatus={status}
        activePriority={priority}
        onSelectQuickFilter={handleQuickFilter}
      />

      <FilterToolbar />

      {isPending ? (
        <SupportRequestTableSkeleton />
      ) : isError ? (
        <ErrorState
          title="Error al consultar las solicitudes"
          message={getUserFriendlyErrorMessage(error)}
          onRetry={() => void refetch()}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title={
            hasFiltersApplied
              ? 'No encontramos solicitudes con esos criterios'
              : 'Aún no hay solicitudes registradas'
          }
          description={
            hasFiltersApplied
              ? 'Prueba ajustando la búsqueda o limpiando los filtros de estado y prioridad.'
              : 'Crea la primera solicitud de soporte para iniciar el seguimiento.'
          }
          action={
            hasFiltersApplied ? (
              <Button
                variant="secondary"
                onClick={resetFilters}
                leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              >
                Limpiar filtros
              </Button>
            ) : (
              <Link
                to="/requests/new"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Crear solicitud
              </Link>
            )
          }
        />
      ) : (
        <>
          <SupportRequestTable items={data.items} isRefreshing={isFetching && !isPending} />
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            totalPages={data.totalPages}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </>
      )}
    </div>
  );
}
