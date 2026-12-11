import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ChevronRight, User } from 'lucide-react';
import {
  isSupportRequestOverdue,
  type SupportRequest,
} from '@/domain/entities/SupportRequest';
import {
  PriorityBadge,
  SlaOverdueBadge,
  StatusBadge,
} from '@/presentation/components/ui/Badge';
import { formatDateTime, formatRelativeTime } from '@/shared/utils/date';
import { cn } from '@/shared/utils/cn';

const SupportRequestRow = memo(function SupportRequestRow({
  request,
}: {
  request: SupportRequest;
}) {
  const overdue = isSupportRequestOverdue(request);

  return (
    <tr className="group border-b border-slate-100 transition-colors last:border-b-0 hover:bg-slate-50/90">
      <td className="py-3.5 pr-3 pl-4 align-middle">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-indigo-700">{request.id}</span>
            {overdue && <SlaOverdueBadge />}
          </div>
          <Link
            to={`/requests/${encodeURIComponent(request.id)}`}
            className="text-sm font-semibold text-slate-900 transition-colors group-hover:text-indigo-700"
          >
            {request.title}
          </Link>
          <p className="line-clamp-1 text-xs text-slate-500">{request.description}</p>
        </div>
      </td>
      <td className="px-3 py-3.5 align-middle whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-sm text-slate-700">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="max-w-[180px] truncate">{request.customer}</span>
        </div>
      </td>
      <td className="px-3 py-3.5 align-middle whitespace-nowrap">
        <PriorityBadge priority={request.priority} />
      </td>
      <td className="px-3 py-3.5 align-middle whitespace-nowrap">
        <StatusBadge status={request.status} />
      </td>
      <td className="px-3 py-3.5 align-middle whitespace-nowrap">
        {request.assignedTo ? (
          <div className="flex items-center gap-1.5 text-sm text-slate-700">
            <User className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{request.assignedTo}</span>
          </div>
        ) : (
          <span className="text-xs font-medium text-slate-400 italic">Sin asignar</span>
        )}
      </td>
      <td className="px-3 py-3.5 align-middle whitespace-nowrap">
        <time
          dateTime={request.createdAt}
          title={formatDateTime(request.createdAt)}
          className="text-xs font-medium text-slate-600"
        >
          {formatRelativeTime(request.createdAt)}
        </time>
      </td>
      <td className="py-3.5 pr-4 pl-2 text-right align-middle">
        <Link
          to={`/requests/${encodeURIComponent(request.id)}`}
          aria-label={`Ver detalle de ${request.id}: ${request.title}`}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-50"
        >
          <span>Gestionar</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </td>
    </tr>
  );
});

const SupportRequestCard = memo(function SupportRequestCard({
  request,
}: {
  request: SupportRequest;
}) {
  const overdue = isSupportRequestOverdue(request);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition-colors hover:border-indigo-300">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-indigo-700">{request.id}</span>
          {overdue && <SlaOverdueBadge />}
        </div>
        <StatusBadge status={request.status} />
      </div>

      <h3 className="mt-2 text-sm font-semibold text-slate-900">
        <Link
          to={`/requests/${encodeURIComponent(request.id)}`}
          className="hover:text-indigo-700"
        >
          {request.title}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
        {request.description}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <PriorityBadge priority={request.priority} />
        <span className="inline-flex items-center gap-1">
          <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          {request.customer}
        </span>
        <span className="inline-flex items-center gap-1">
          <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          {request.assignedTo ?? 'Sin asignar'}
        </span>
        <time dateTime={request.createdAt} className="ml-auto text-slate-500">
          {formatRelativeTime(request.createdAt)}
        </time>
      </div>
    </article>
  );
});

export function SupportRequestTableSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando solicitudes de soporte"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <div className="divide-y divide-slate-100">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-4 animate-pulse">
            <div className="flex-1 space-y-2">
              <div className="h-3 w-20 rounded bg-slate-200" />
              <div className="h-4 w-3/4 rounded bg-slate-200" />
              <div className="h-3 w-1/2 rounded bg-slate-100" />
            </div>
            <div className="hidden h-6 w-20 rounded-full bg-slate-200 md:block" />
            <div className="hidden h-6 w-24 rounded-full bg-slate-200 md:block" />
            <div className="hidden h-4 w-24 rounded bg-slate-100 lg:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface SupportRequestTableProps {
  items: SupportRequest[];
  isRefreshing: boolean;
}

export const SupportRequestTable = memo(function SupportRequestTable({
  items,
  isRefreshing,
}: SupportRequestTableProps) {
  return (
    <div className={cn('relative transition-opacity', isRefreshing && 'opacity-70')}>
      {isRefreshing && (
        <div
          aria-live="polite"
          className="mb-2 flex items-center justify-end text-xs font-medium text-indigo-700"
        >
          Actualizando listado...
        </div>
      )}

      {/* Vista de escritorio: tabla semántica accesible */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs lg:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <th scope="col" className="py-3 pr-3 pl-4">
                  Solicitud
                </th>
                <th scope="col" className="px-3 py-3">
                  Cliente
                </th>
                <th scope="col" className="px-3 py-3">
                  Prioridad
                </th>
                <th scope="col" className="px-3 py-3">
                  Estado
                </th>
                <th scope="col" className="px-3 py-3">
                  Responsable
                </th>
                <th scope="col" className="px-3 py-3">
                  Creada
                </th>
                <th scope="col" className="py-3 pr-4 pl-2 text-right">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((request) => (
                <SupportRequestRow key={request.id} request={request} />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Vista móvil y tablet: tarjetas adaptables */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:hidden">
        {items.map((request) => (
          <SupportRequestCard key={request.id} request={request} />
        ))}
      </div>
    </div>
  );
});
