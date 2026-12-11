import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch, type Control } from 'react-hook-form';
import { AlertCircle, ArrowLeft, CheckCircle2, Send } from 'lucide-react';
import {
  SUPPORT_PRIORITIES,
  type SupportPriority,
} from '@/domain/entities/SupportRequest';
import {
  createSupportRequestSchema,
  type CreateSupportRequestFormValues,
} from '@/domain/validation/supportRequestSchemas';
import { AVAILABLE_AGENTS, AVAILABLE_CUSTOMERS } from '@/infrastructure/mocks/seedData';
import { PriorityBadge } from '@/presentation/components/ui/Badge';
import { Button } from '@/presentation/components/ui/Button';
import { ConfirmDialog } from '@/presentation/components/ui/ConfirmDialog';
import { PRIORITY_META } from '@/presentation/constants/supportLabels';
import { useCreateSupportRequestMutation } from '@/presentation/hooks/useSupportRequests';
import { useToastStore } from '@/presentation/state/useToastStore';
import { getUserFriendlyErrorMessage, isAppError } from '@/shared/errors/AppError';
import { cn } from '@/shared/utils/cn';

function DescriptionCharacterCounter({
  control,
}: {
  control: Control<CreateSupportRequestFormValues>;
}) {
  const description = useWatch({ control, name: 'description', defaultValue: '' });
  const length = description.length;
  return (
    <span
      className={cn(
        'text-xs font-medium',
        length > 1800 ? 'text-amber-700' : 'text-slate-500',
      )}
    >
      {length} / 2000
    </span>
  );
}

export function CreateSupportRequestPage() {
  const navigate = useNavigate();
  const addToast = useToastStore((state) => state.addToast);
  const createMutation = useCreateSupportRequestMutation();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingValues, setPendingValues] = useState<CreateSupportRequestFormValues | null>(null);
  const isSubmittingLockRef = useRef(false);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateSupportRequestFormValues>({
    resolver: zodResolver(createSupportRequestSchema),
    defaultValues: {
      title: '',
      description: '',
      customer: '',
      priority: 'medium',
      assignedTo: '',
    },
    mode: 'onBlur',
  });

  const selectedPriority = useWatch({ control, name: 'priority', defaultValue: 'medium' });
  const isBusy = isSubmitting || createMutation.isPending;

  const handleOpenConfirm = (values: CreateSupportRequestFormValues) => {
    if (createMutation.isPending) return;
    setServerError(null);
    setPendingValues(values);
  };

  const handleConfirmCreate = useCallback(async () => {
    if (!pendingValues || createMutation.isPending || isSubmittingLockRef.current) return;
    isSubmittingLockRef.current = true;
    setServerError(null);

    try {
      const created = await createMutation.mutateAsync({
        title: pendingValues.title,
        description: pendingValues.description,
        customer: pendingValues.customer,
        priority: pendingValues.priority,
        assignedTo: pendingValues.assignedTo || undefined,
      });

      setPendingValues(null);
      addToast({
        tone: 'success',
        title: `Solicitud ${created.id} creada`,
        description: `Se registró correctamente para ${created.customer}.`,
      });

      navigate(`/requests/${encodeURIComponent(created.id)}`, { replace: true });
    } catch (error) {
      setPendingValues(null);

      if (isAppError(error) && error.fieldErrors) {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (
            field === 'title' ||
            field === 'description' ||
            field === 'customer' ||
            field === 'priority' ||
            field === 'assignedTo'
          ) {
            setError(field, { type: 'server', message });
          }
        }
      }

      const message = getUserFriendlyErrorMessage(error);
      setServerError(message);
      addToast({
        tone: 'error',
        title: 'No se pudo crear la solicitud',
        description: message,
      });
    } finally {
      isSubmittingLockRef.current = false;
    }
  }, [pendingValues, createMutation, addToast, navigate, setError]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al listado
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Nueva solicitud de soporte
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Completa los detalles de la incidencia para iniciar el seguimiento con SLA garantizado.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <div>
            <p className="font-semibold">No pudimos enviar la solicitud</p>
            <p className="mt-0.5 text-rose-800">{serverError}</p>
          </div>
        </div>
      )}

      <form
        noValidate
        onSubmit={handleSubmit(handleOpenConfirm)}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs"
      >
        <div>
          <label htmlFor="request-title" className="block text-sm font-semibold text-slate-800">
            Título de la incidencia <span className="text-rose-600">*</span>
          </label>
          <input
            id="request-title"
            type="text"
            autoComplete="off"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'request-title-error' : 'request-title-hint'}
            placeholder="Ej. Error HTTP 502 en pasarela de pagos al confirmar transferencias"
            disabled={isBusy}
            className={cn(
              'mt-1.5 h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors disabled:bg-slate-50',
              errors.title ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 hover:border-slate-400',
            )}
            {...register('title')}
          />
          {errors.title ? (
            <p id="request-title-error" role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
              {errors.title.message}
            </p>
          ) : (
            <p id="request-title-hint" className="mt-1.5 text-xs text-slate-500">
              Resume el síntoma principal y el servicio afectado (5 a 120 caracteres).
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="request-customer" className="block text-sm font-semibold text-slate-800">
              Cliente <span className="text-rose-600">*</span>
            </label>
            <input
              id="request-customer"
              type="text"
              list="known-customers-list"
              aria-invalid={Boolean(errors.customer)}
              aria-describedby={errors.customer ? 'request-customer-error' : undefined}
              placeholder="Ej. Banco Andino S.A."
              disabled={isBusy}
              className={cn(
                'mt-1.5 h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors disabled:bg-slate-50',
                errors.customer
                  ? 'border-rose-400 bg-rose-50/30'
                  : 'border-slate-300 hover:border-slate-400',
              )}
              {...register('customer')}
            />
            <datalist id="known-customers-list">
              {AVAILABLE_CUSTOMERS.map((customer) => (
                <option key={customer} value={customer} />
              ))}
            </datalist>
            {errors.customer && (
              <p
                id="request-customer-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-rose-700"
              >
                {errors.customer.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="request-assignee" className="block text-sm font-semibold text-slate-800">
              Responsable inicial <span className="font-normal text-slate-500">(opcional)</span>
            </label>
            <select
              id="request-assignee"
              disabled={isBusy}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 transition-colors hover:border-slate-400 disabled:bg-slate-50"
              {...register('assignedTo')}
            >
              <option value="">Dejar sin asignar (cola general)</option>
              {AVAILABLE_AGENTS.map((agent) => (
                <option key={agent} value={agent}>
                  {agent}
                </option>
              ))}
            </select>
            {errors.assignedTo && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
                {errors.assignedTo.message}
              </p>
            )}
          </div>
        </div>

        <fieldset>
          <legend className="block text-sm font-semibold text-slate-800">
            Prioridad <span className="text-rose-600">*</span>
          </legend>
          <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {SUPPORT_PRIORITIES.map((priority: SupportPriority) => {
              const meta = PRIORITY_META[priority];
              const isSelected = selectedPriority === priority;
              return (
                <label
                  key={priority}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-all',
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300',
                    isBusy && 'pointer-events-none opacity-60',
                  )}
                >
                  <input
                    type="radio"
                    value={priority}
                    disabled={isBusy}
                    className="mt-1 h-4 w-4 accent-indigo-600"
                    {...register('priority')}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cn('h-2 w-2 rounded-full', meta.dotClass)} aria-hidden="true" />
                      <span className="text-sm font-semibold text-slate-900">{meta.label}</span>
                      {isSelected && (
                        <CheckCircle2
                          className="ml-auto h-4 w-4 text-indigo-600"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">{meta.description}</p>
                  </div>
                </label>
              );
            })}
          </div>
          {errors.priority && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
              {errors.priority.message}
            </p>
          )}
        </fieldset>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="request-description"
              className="block text-sm font-semibold text-slate-800"
            >
              Descripción detallada <span className="text-rose-600">*</span>
            </label>
            <DescriptionCharacterCounter control={control} />
          </div>
          <textarea
            id="request-description"
            rows={5}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? 'request-description-error' : 'request-description-hint'
            }
            placeholder="Incluye pasos para reproducir, impacto en usuarios, códigos de error y hora aproximada de inicio..."
            disabled={isBusy}
            className={cn(
              'mt-1.5 w-full rounded-lg border bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors disabled:bg-slate-50',
              errors.description
                ? 'border-rose-400 bg-rose-50/30'
                : 'border-slate-300 hover:border-slate-400',
            )}
            {...register('description')}
          />
          {errors.description ? (
            <p
              id="request-description-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-rose-700"
            >
              {errors.description.message}
            </p>
          ) : (
            <p id="request-description-hint" className="mt-1.5 text-xs text-slate-500">
              Mínimo 15 caracteres para ayudar al equipo técnico a diagnosticar rápidamente.
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse items-center justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
          <Link
            to="/"
            className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:w-auto"
          >
            Cancelar
          </Link>
          <Button
            type="submit"
            variant="primary"
            isLoading={isBusy}
            loadingText="Creando solicitud..."
            leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            Crear solicitud
          </Button>
        </div>
      </form>

      <ConfirmDialog
        isOpen={pendingValues !== null}
        title="Confirmar nueva solicitud"
        description="Revisa los datos antes de registrar la solicitud en la mesa de soporte:"
        confirmLabel="Confirmar y crear"
        cancelLabel="Seguir editando"
        isLoading={createMutation.isPending}
        onCancel={() => setPendingValues(null)}
        onConfirm={() => void handleConfirmCreate()}
        details={
          pendingValues && (
            <dl className="space-y-2.5 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">Título</dt>
                <dd className="font-semibold text-slate-900">{pendingValues.title}</dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Cliente</dt>
                  <dd className="font-medium text-slate-900">{pendingValues.customer}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Prioridad</dt>
                  <dd className="mt-0.5">
                    <PriorityBadge priority={pendingValues.priority} />
                  </dd>
                </div>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Responsable inicial</dt>
                <dd className="font-medium text-slate-900">
                  {pendingValues.assignedTo?.trim() || 'Sin asignar (cola general)'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Descripción</dt>
                <dd className="mt-0.5 line-clamp-3 text-xs leading-relaxed text-slate-700">
                  {pendingValues.description}
                </dd>
              </div>
            </dl>
          )
        }
      />
    </div>
  );
}
