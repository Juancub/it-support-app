import { describe, expect, it, vi } from 'vitest';
import { CreateSupportRequestUseCase } from '@/application/useCases/CreateSupportRequestUseCase';
import { GetSupportRequestByIdUseCase } from '@/application/useCases/GetSupportRequestByIdUseCase';
import { ListSupportRequestsUseCase } from '@/application/useCases/ListSupportRequestsUseCase';
import { UpdateSupportRequestUseCase } from '@/application/useCases/UpdateSupportRequestUseCase';
import type { SupportRequest } from '@/domain/entities/SupportRequest';
import type {
  PaginatedSupportRequests,
  SupportRequestRepository,
} from '@/domain/ports/SupportRequestRepository';
import { ValidationError } from '@/shared/errors/AppError';

function createMockRepository(): SupportRequestRepository {
  const sample: SupportRequest = {
    id: 'REQ-9001',
    title: 'Incidencia de prueba',
    description: 'Descripción suficientemente detallada para las pruebas unitarias.',
    customer: 'Cliente Demo',
    priority: 'high',
    status: 'open',
    assignedTo: 'Ana Martínez',
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  };

  const paginated: PaginatedSupportRequests = {
    items: [sample],
    total: 1,
    page: 1,
    pageSize: 8,
    totalPages: 1,
    summary: {
      total: 1,
      open: 1,
      inProgress: 0,
      resolved: 0,
      closed: 0,
      criticalOpen: 0,
    },
  };

  return {
    list: vi.fn().mockResolvedValue(paginated),
    getById: vi.fn().mockResolvedValue(sample),
    create: vi.fn().mockResolvedValue(sample),
    update: vi.fn().mockResolvedValue({ ...sample, status: 'in_progress' }),
  };
}

describe('Application Use Cases', () => {
  it('normalizes pagination bounds and trims search in ListSupportRequestsUseCase', async () => {
    const repo = createMockRepository();
    const useCase = new ListSupportRequestsUseCase(repo);
    const controller = new AbortController();

    await useCase.execute(
      {
        page: -3,
        pageSize: 120,
        search: '   pasarela   ',
        status: 'open',
        priority: 'all',
        sortBy: 'createdAt',
        sortDir: 'desc',
      },
      controller.signal,
    );

    expect(repo.list).toHaveBeenCalledWith(
      {
        page: 1,
        pageSize: 50,
        search: 'pasarela',
        status: 'open',
        priority: 'all',
        sortBy: 'createdAt',
        sortDir: 'desc',
      },
      controller.signal,
    );
  });

  it('rejects empty ID in GetSupportRequestByIdUseCase', () => {
    const repo = createMockRepository();
    const useCase = new GetSupportRequestByIdUseCase(repo);

    expect(() => useCase.execute('   ')).toThrow(ValidationError);
    expect(repo.getById).not.toHaveBeenCalled();
  });

  it('throws ValidationError with fieldErrors in CreateSupportRequestUseCase before calling repo', async () => {
    const repo = createMockRepository();
    const useCase = new CreateSupportRequestUseCase(repo);

    await expect(
      useCase.execute({
        title: 'abc',
        description: 'muy corta',
        customer: '',
        priority: 'high',
      }),
    ).rejects.toThrow(ValidationError);

    expect(repo.create).not.toHaveBeenCalled();
  });

  it('enforces status transitions and normalizes blank assignee to null in UpdateSupportRequestUseCase', async () => {
    const repo = createMockRepository();
    const useCase = new UpdateSupportRequestUseCase(repo);

    await expect(
      useCase.execute({
        id: 'REQ-9001',
        currentStatus: 'closed',
        changes: { status: 'resolved' },
      }),
    ).rejects.toThrow(ValidationError);

    await useCase.execute({
      id: 'REQ-9001',
      currentStatus: 'open',
      changes: { status: 'in_progress', assignedTo: '   ' },
    });

    expect(repo.update).toHaveBeenCalledWith(
      'REQ-9001',
      { status: 'in_progress', assignedTo: null },
      undefined,
    );
  });

  it('rejects empty update payload', async () => {
    const repo = createMockRepository();
    const useCase = new UpdateSupportRequestUseCase(repo);

    await expect(
      useCase.execute({
        id: 'REQ-9001',
        changes: {},
      }),
    ).rejects.toThrow(ValidationError);
  });
});
