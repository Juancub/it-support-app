import type { SupportRequest } from '@/domain/entities/SupportRequest';
import type { SupportRequestRepository } from '@/domain/ports/SupportRequestRepository';
import { ValidationError } from '@/shared/errors/AppError';

export class GetSupportRequestByIdUseCase {
  constructor(private readonly repository: SupportRequestRepository) {}

  execute(id: string, signal?: AbortSignal): Promise<SupportRequest> {
    const trimmedId = id.trim();
    if (trimmedId.length === 0) {
      throw new ValidationError('El identificador de la solicitud es obligatorio.', {
        id: 'El identificador no puede estar vacío.',
      });
    }

    return this.repository.getById(trimmedId, signal);
  }
}
