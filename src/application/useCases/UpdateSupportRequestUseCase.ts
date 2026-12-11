import {
  isValidStatusTransition,
  type SupportRequest,
  type SupportStatus,
} from '@/domain/entities/SupportRequest';
import type {
  SupportRequestRepository,
  UpdateSupportRequestInput,
} from '@/domain/ports/SupportRequestRepository';
import { updateSupportRequestSchema } from '@/domain/validation/supportRequestSchemas';
import { ValidationError, type FieldErrors } from '@/shared/errors/AppError';

export interface ExecuteUpdateSupportRequestParams {
  id: string;
  currentStatus?: SupportStatus;
  changes: UpdateSupportRequestInput;
}

export class UpdateSupportRequestUseCase {
  constructor(private readonly repository: SupportRequestRepository) {}

  async execute(
    params: ExecuteUpdateSupportRequestParams,
    signal?: AbortSignal,
  ): Promise<SupportRequest> {
    const trimmedId = params.id.trim();
    if (trimmedId.length === 0) {
      throw new ValidationError('El identificador de la solicitud es obligatorio.');
    }

    const { changes, currentStatus } = params;
    const partialSchema = updateSupportRequestSchema.partial();
    const parsed = partialSchema.safeParse({
      status: changes.status,
      priority: changes.priority,
      assignedTo: changes.assignedTo === null ? '' : changes.assignedTo,
    });

    if (!parsed.success) {
      const fieldErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      throw new ValidationError('Los cambios enviados no son válidos.', fieldErrors);
    }

    if (currentStatus && changes.status && !isValidStatusTransition(currentStatus, changes.status)) {
      throw new ValidationError(
        `No se permite cambiar el estado de "${currentStatus}" a "${changes.status}".`,
        { status: 'Transición de estado no permitida.' },
      );
    }

    const payload: UpdateSupportRequestInput = {};
    if (changes.status !== undefined) payload.status = changes.status;
    if (changes.priority !== undefined) payload.priority = changes.priority;
    if (changes.assignedTo !== undefined) {
      const trimmedAssignee = changes.assignedTo?.trim() ?? '';
      payload.assignedTo = trimmedAssignee.length > 0 ? trimmedAssignee : null;
    }

    if (Object.keys(payload).length === 0) {
      throw new ValidationError('No hay cambios pendientes por guardar.');
    }

    return this.repository.update(trimmedId, payload, signal);
  }
}
