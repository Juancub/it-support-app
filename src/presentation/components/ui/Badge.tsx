import { memo } from 'react';
import { ClockAlert } from 'lucide-react';
import type { SupportPriority, SupportStatus } from '@/domain/entities/SupportRequest';
import { PRIORITY_META, STATUS_META } from '@/presentation/constants/supportLabels';
import { cn } from '@/shared/utils/cn';

interface PriorityBadgeProps {
  priority: SupportPriority;
  className?: string;
}

export const PriorityBadge = memo(function PriorityBadge({
  priority,
  className,
}: PriorityBadgeProps) {
  const meta = PRIORITY_META[priority];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        meta.badgeClass,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} aria-hidden="true" />
      {meta.label}
    </span>
  );
});

interface StatusBadgeProps {
  status: SupportStatus;
  className?: string;
}

export const StatusBadge = memo(function StatusBadge({ status, className }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        meta.badgeClass,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} aria-hidden="true" />
      {meta.label}
    </span>
  );
});

export const SlaOverdueBadge = memo(function SlaOverdueBadge({
  className,
}: {
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-900 whitespace-nowrap',
        className,
      )}
      title="Esta solicitud superó el tiempo objetivo de SLA para su prioridad"
    >
      <ClockAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
      SLA vencido
    </span>
  );
});
