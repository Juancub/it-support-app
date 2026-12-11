import type { SupportRequest } from '@/domain/entities/SupportRequest';
import type {
  CreateSupportRequestInput,
  SupportRequestRepository,
} from '@/domain/ports/SupportRequestRepository';
import { createSupportRequestSchema } from '@/domain/validation/supportRequestSchemas';
import { ValidationError, type FieldErrors } from '@/shared/errors/AppError';

export class CreateSupportRequestUseCase {
  constructor(private readonly repository: SupportRequestRepository) {}

  async execute(input: CreateSupportRequestInput, signal?: AbortSignal): Promise<SupportRequest> {
    const parsed = createSupportRequestSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      throw new ValidationError(
        'Revisa los campos marcados antes de enviar la solicitud.',
        fieldErrors,
      );
    }

    return this.repository.create(parsed.data, signal);
  }
}
