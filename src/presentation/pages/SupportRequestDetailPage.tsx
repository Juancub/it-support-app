import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  User,
} from 'lucide-react';
import {
  getAllowedNextStatuses,
  isSupportRequestOverdue,
  PRIORITY_SLA_HOURS,
  SUPPORT_PRIORITIES,
  type SupportPriority,
  type SupportRequest,
  type SupportStatus,
} from '@/domain/entities/SupportRequest';
import {
  updateSupportRequestSchema,
  type UpdateSupportRequestFormValues,
} from '@/domain/validation/supportRequestSchemas';
import { AVAILABLE_AGENTS } from '@/infrastructure/mocks/seedData';
import {
  PriorityBadge,
  SlaOverdueBadge,
  StatusBadge,
} from '@/presentation/components/ui/Badge';
import { Button } from '@/presentation/components/ui/Button';
import { ConfirmDialog } from '@/presentation/components/ui/ConfirmDialog';
import { ErrorState } from '@/presentation/components/ui/StateFeedback';
import { PRIORITY_META, STATUS_META } from '@/presentation/constants/supportLabels';
import {
  useSupportRequestQuery,
  useUpdateSupportRequestMutation,
} from '@/presentation/hooks/useSupportRequests';
import { useDraftStore } from '@/presentation/state/useDraftStore';
import { useToastStore } from '@/presentation/state/useToastStore';
import { getUserFriendlyErrorMessage, isAppError } from '@/shared/errors/AppError';
import { formatDateTime, formatRelativeTime } from '@/shared/utils/date';

interface DetailManagementPanelProps {
  request: SupportRequest;
}

function DetailManagementPanel({ request }: DetailManagementPanelProps) {
  const savedDraft = useDraftStore((state) => state.draftsById[request.id]);
  const saveDraft = useDraftStore((state) => state.saveDraft);
  const clearDraft = useDraftStore((state) => state.clearDraft);
  const addToast = useToastStore((state) => state.addToast);
  const updateMutation = useUpdateSupportRequestMutation();

  const [pendingValues, setPendingValues] = useState<UpdateSupportRequestFormValues | null>(null);
  const [networkErrorMessage, setNetworkErrorMessage] = useState<string | null>(null);

  const initialValues: UpdateSupportRequestFormValues = {
    status: savedDraft?.status ?? request.status,
    priority: savedDraft?.priority ?? request.priority,
    assignedTo: savedDraft?.assignedTo ?? request.assignedTo ?? '',
  };

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<UpdateSupportRequestFormValues>({
    resolver: zodResolver(updateSupportRequestSchema),
    defaultValues: initialValues,
  });

  useEffect(() => {
    if (!savedDraft) {
      reset({
        status: request.status,
        priority: request.priority,
        assignedTo: request.assignedTo ?? '',
      });
    }
  }, [request.id, request.status, request.priority, request.assignedTo, savedDraft, reset]);

  const watchedStatus = watch('status');
  const watchedPriority = watch('priority');
  const watchedAssignedTo = watch('assignedTo') ?? '';

  const currentAssignedTo = request.assignedTo ?? '';
  const hasChanges =
    watchedStatus !== request.status ||
    watchedPriority !== request.priority ||
    watchedAssignedTo.trim() !== currentAssignedTo;

  const allowedStatuses = getAllowedNextStatuses(request.status);
  const agentOptions =
    request.assignedTo &&
    !AVAILABLE_AGENTS.includes(request.assignedTo as (typeof AVAILABLE_AGENTS)[number])
      ? [request.assignedTo, ...AVAILABLE_AGENTS]
      : [...AVAILABLE_AGENTS];

  const handleOpenConfirm = (values: UpdateSupportRequestFormValues) => {
    setNetworkErrorMessage(null);
    setPendingValues(values);
  };

  const executeUpdate = useCallback(
    async (values: UpdateSupportRequestFormValues) => {
      const changes: {
        status?: SupportStatus;
        priority?: SupportPriority;
        assignedTo?: string | null;
      } = {};

      if (values.status !== request.status) changes.status = values.status;
      if (values.priority !== request.priority) changes.priority = values.priority;
      if ((values.assignedTo ?? '').trim() !== (request.assignedTo ?? '')) {
        const trimmed = (values.assignedTo ?? '').trim();
        changes.assignedTo = trimmed.length > 0 ? trimmed : null;
      }

      if (Object.keys(changes).length === 0) {
        setPendingValues(null);
        return;
      }

      try {
        const updated = await updateMutation.mutateAsync({
          id: request.id,
          currentStatus: request.status,
          changes,
        });

        clearDraft(request.id);
        setPendingValues(null);
        setNetworkErrorMessage(null);
        reset({
          status: updated.status,
          priority: updated.priority,
          assignedTo: updated.assignedTo ?? '',
        });

        addToast({
          tone: 'success',
          title: 'Solicitud actualizada',
          description: `Se guardaron los cambios en ${updated.id}.`,
        });
      } catch (error) {
        saveDraft(request.id, {
          status: values.status,
          priority: values.priority,
          assignedTo: values.assignedTo ?? '',
        });
        setPendingValues(null);

        const message = getUserFriendlyErrorMessage(error);
        setNetworkErrorMessage(message);
        addToast({
          tone: 'error',
          title: 'No pudimos guardar los cambios',
          description: message,
        });
      }
    },
    [request, updateMutation, clearDraft, reset, addToast, saveDraft],
  );

  const handleDiscardChanges = () => {
    clearDraft(request.id);
    setNetworkErrorMessage(null);
    reset({
      status: request.status,
      priority: request.priority,
      assignedTo: request.assignedTo ?? '',
    });
  };

  return (
    <>
      <aside
        aria-label="Panel de gestión de la solicitud"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">Gestión de solicitud</h2>
          {hasChanges && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              Cambios sin guardar
            </span>
          )}
        </div>

        {networkErrorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-950"
          >
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <div className="space-y-2">
                <p className="font-semibold">No pudimos guardar los cambios</p>
                <p className="text-rose-800">{networkErrorMessage}</p>
                <Button
                  size="sm"
                  variant="primary"
                  isLoading={updateMutation.isPending}
                  loadingText="Reintentando..."
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() =>
                    void executeUpdate({
                      status: watchedStatus,
                      priority: watchedPriority,
                      assignedTo: watchedAssignedTo,
                    })
                  }
                >
                  Reintentar
                </Button>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(handleOpenConfirm)} className="mt-4 space-y-4">
          <div>
            <label htmlFor="detail-status" className="block text-xs font-semibold text-slate-700">
              Estado
            </label>
            <select
              id="detail-status"
              disabled={updateMutation.isPending}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-colors hover:border-slate-400"
              {...register('status')}
            >
              {allowedStatuses.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {STATUS_META[statusOption].label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">
              {STATUS_META[watchedStatus].description}
            </p>
            {errors.status && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                {errors.status.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="detail-priority" className="block text-xs font-semibold text-slate-700">
              Prioridad
            </label>
            <select
              id="detail-priority"
              disabled={updateMutation.isPending}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-colors hover:border-slate-400"
              {...register('priority')}
            >
              {SUPPORT_PRIORITIES.map((priorityOption) => (
                <option key={priorityOption} value={priorityOption}>
                  {PRIORITY_META[priorityOption].label} (SLA {PRIORITY_SLA_HOURS[priorityOption]}h)
                </option>
              ))}
            </select>
            {errors.priority && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                {errors.priority.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="detail-assignee" className="block text-xs font-semibold text-slate-700">
              Responsable asignado
            </label>
            <select
              id="detail-assignee"
              disabled={updateMutation.isPending}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 transition-colors hover:border-slate-400"
              {...register('assignedTo')}
            >
              <option value="">Sin asignar</option>
              {agentOptions.map((agent) => (
                <option key={agent} value={agent}>
                  {agent}
                </option>
              ))}
            </select>
            {errors.assignedTo && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                {errors.assignedTo.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 border-t border-slate-100 pt-4">
            <Button
              type="submit"
              variant="primary"
              disabled={!hasChanges}
              isLoading={updateMutation.isPending}
              loadingText="Guardando..."
              leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
              className="w-full"
            >
              Guardar cambios
            </Button>

            {hasChanges && (
              <Button
                type="button"
                variant="ghost"
                disabled={updateMutation.isPending}
                onClick={handleDiscardChanges}
                leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                className="w-full"
              >
                Descartar modificaciones
              </Button>
            )}
          </div>
        </form>
      </aside>

      <ConfirmDialog
        isOpen={pendingValues !== null}
        title="Confirmar actualización"
        description={`Se aplicarán los siguientes cambios en la solicitud ${request.id}:`}
        confirmLabel="Confirmar y guardar"
        isLoading={updateMutation.isPending}
        onCancel={() => setPendingValues(null)}
        onConfirm={() => {
          if (pendingValues) {
            void executeUpdate(pendingValues);
          }
        }}
        details={
          pendingValues && (
            <ul className="space-y-2">
              {pendingValues.status !== request.status && (
                <li className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-600">Estado:</span>
                  <span className="font-semibold text-slate-900">
                    {STATUS_META[request.status].label} → {STATUS_META[pendingValues.status].label}
                  </span>
                </li>
              )}
              {pendingValues.priority !== request.priority && (
                <li className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-600">Prioridad:</span>
                  <span className="font-semibold text-slate-900">
                    {PRIORITY_META[request.priority].label} →{' '}
                    {PRIORITY_META[pendingValues.priority].label}
                  </span>
                </li>
              )}
              {(pendingValues.assignedTo ?? '').trim() !== (request.assignedTo ?? '') && (
                <li className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-600">Responsable:</span>
                  <span className="font-semibold text-slate-900">
                    {request.assignedTo ?? 'Sin asignar'} →{' '}
                    {(pendingValues.assignedTo ?? '').trim() || 'Sin asignar'}
                  </span>
                </li>
              )}
            </ul>
          )
        }
      />
    </>
  );
}

export function SupportRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: request, isPending, isError, error, refetch } = useSupportRequestQuery(id);

  if (isPending) {
    return (
      <div
        role="status"
        aria-label="Cargando detalle de solicitud"
        className="space-y-5 animate-pulse"
      >
        <div className="h-5 w-32 rounded bg-slate-200" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">
            <div className="h-6 w-28 rounded bg-slate-200" />
            <div className="h-7 w-3/4 rounded bg-slate-200" />
            <div className="h-24 w-full rounded bg-slate-100" />
          </div>
          <div className="h-80 rounded-2xl border border-slate-200 bg-white p-6" />
        </div>
      </div>
    );
  }

  if (isError || !request) {
    const isNotFound = isAppError(error) && error.code === 'NOT_FOUND';
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al listado
        </Link>
        <ErrorState
          title={isNotFound ? 'Solicitud no encontrada' : 'No pudimos cargar la solicitud'}
          message={getUserFriendlyErrorMessage(error)}
          onRetry={isNotFound ? undefined : () => void refetch()}
          action={
            <Link
              to="/"
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Ir a todas las solicitudes
            </Link>
          }
        />
      </div>
    );
  }

  const overdue = isSupportRequestOverdue(request);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al listado
        </Link>

        <span className="font-mono text-xs font-semibold text-slate-500">
          Código: {request.id}
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-2">
          <header className="space-y-3 border-b border-slate-100 pb-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
                {request.id}
              </span>
              <PriorityBadge priority={request.priority} />
              <StatusBadge status={request.status} />
              {overdue && <SlaOverdueBadge />}
            </div>

            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {request.title}
            </h1>
          </header>

          <section aria-labelledby="description-heading">
            <h2
              id="description-heading"
              className="text-xs font-semibold tracking-wide text-slate-500 uppercase"
            >
              Descripción de la incidencia
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed whitespace-pre-wrap text-slate-700">
              {request.description}
            </p>
          </section>

          <section
            aria-labelledby="metadata-heading"
            className="grid grid-cols-1 gap-4 rounded-xl border border-slate-100 bg-slate-50/80 p-4 sm:grid-cols-2"
          >
            <h2 id="metadata-heading" className="sr-only">
              Metadatos de la solicitud
            </h2>

            <div className="flex items-start gap-2.5">
              <Building2 className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-slate-500">Cliente</p>
                <p className="text-sm font-semibold text-slate-900">{request.customer}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <User className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-slate-500">Responsable actual</p>
                <p className="text-sm font-semibold text-slate-900">
                  {request.assignedTo ?? 'Sin asignar'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-slate-500">Fecha de creación</p>
                <p className="text-sm font-medium text-slate-800">
                  {formatDateTime(request.createdAt)}
                </p>
                <p className="text-xs text-slate-500">{formatRelativeTime(request.createdAt)}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-slate-500">Última actualización</p>
                <p className="text-sm font-medium text-slate-800">
                  {formatDateTime(request.updatedAt)}
                </p>
                <p className="text-xs text-slate-500">{formatRelativeTime(request.updatedAt)}</p>
              </div>
            </div>
          </section>

          {overdue && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <p>
                <strong>Atención SLA:</strong> Esta solicitud supera el objetivo de{' '}
                {PRIORITY_SLA_HOURS[request.priority]} horas para prioridad{' '}
                {PRIORITY_META[request.priority].label.toLowerCase()}. Prioriza su asignación o
                escalamiento.
              </p>
            </div>
          )}
        </article>

        <DetailManagementPanel key={request.id} request={request} />
      </div>
    </div>
  );
}
