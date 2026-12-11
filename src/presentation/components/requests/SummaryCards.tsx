import { memo } from 'react';
import { AlertOctagon, Clock, FolderOpen, Layers } from 'lucide-react';
import type { SupportRequestsSummary } from '@/domain/ports/SupportRequestRepository';
import type {
  PriorityFilterValue,
  StatusFilterValue,
} from '@/presentation/state/useFilterStore';
import { cn } from '@/shared/utils/cn';

interface SummaryCardsProps {
  summary?: SupportRequestsSummary;
  activeStatus: StatusFilterValue;
  activePriority: PriorityFilterValue;
  onSelectQuickFilter: (status: StatusFilterValue, priority: PriorityFilterValue) => void;
}

export const SummaryCards = memo(function SummaryCards({
  summary,
  activeStatus,
  activePriority,
  onSelectQuickFilter,
}: SummaryCardsProps) {
  const cards = [
    {
      id: 'total',
      label: 'Total solicitudes',
      value: summary?.total ?? '—',
      icon: Layers,
      iconClass: 'bg-slate-100 text-slate-700',
      isActive: activeStatus === 'all' && activePriority === 'all',
      onClick: () => onSelectQuickFilter('all', 'all'),
    },
    {
      id: 'open',
      label: 'Abiertas',
      value: summary?.open ?? '—',
      icon: FolderOpen,
      iconClass: 'bg-indigo-50 text-indigo-700',
      isActive: activeStatus === 'open' && activePriority === 'all',
      onClick: () => onSelectQuickFilter('open', 'all'),
    },
    {
      id: 'in_progress',
      label: 'En progreso',
      value: summary?.inProgress ?? '—',
      icon: Clock,
      iconClass: 'bg-violet-50 text-violet-700',
      isActive: activeStatus === 'in_progress' && activePriority === 'all',
      onClick: () => onSelectQuickFilter('in_progress', 'all'),
    },
    {
      id: 'critical',
      label: 'Críticas activas',
      value: summary?.criticalOpen ?? '—',
      icon: AlertOctagon,
      iconClass: 'bg-rose-50 text-rose-700',
      isActive: activePriority === 'critical' && activeStatus === 'all',
      onClick: () => onSelectQuickFilter('all', 'critical'),
    },
  ];

  return (
    <section aria-label="Resumen de solicitudes" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={card.onClick}
            aria-pressed={card.isActive}
            className={cn(
              'group flex items-center justify-between rounded-2xl border bg-white p-4 text-left shadow-2xs transition-all cursor-pointer hover:border-indigo-300 hover:shadow-xs',
              card.isActive
                ? 'border-indigo-500 ring-1 ring-indigo-500/20'
                : 'border-slate-200',
            )}
          >
            <div>
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{card.value}</p>
            </div>
            <span
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-xl transition-transform group-hover:scale-105',
                card.iconClass,
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
          </button>
        );
      })}
    </section>
  );
});
