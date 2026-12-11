import { delay, http, HttpResponse } from 'msw';
import {
  comparePriority,
  isValidStatusTransition,
  type SupportPriority,
  type SupportRequest,
  type SupportStatus,
} from '@/domain/entities/SupportRequest';
import type {
  PaginatedSupportRequests,
  SortDirection,
  SortField,
  SupportRequestsSummary,
} from '@/domain/ports/SupportRequestRepository';
import {
  createSupportRequestSchema,
  updateSupportRequestSchema,
} from '@/domain/validation/supportRequestSchemas';
import { getMockNetworkConfig } from '@/infrastructure/mocks/mockConfig';
import { mockDatabase } from '@/infrastructure/mocks/mockDatabase';

function shouldApplyForcedError(isMutation: boolean): number | null {
  const { forcedError, errorScope } = getMockNetworkConfig();
  if (!forcedError) return null;
  if (errorScope === 'all') return forcedError;
  if (errorScope === 'mutations' && isMutation) return forcedError;
  if (errorScope === 'reads' && !isMutation) return forcedError;
  return null;
}

function buildSimulatedErrorResponse(status: number) {
  if (status === 400) {
    return HttpResponse.json(
      {
        message: 'Revisa los datos ingresados e inténtalo nuevamente.',
        fieldErrors: {
          title: 'Verifica el título de la solicitud.',
        },
      },
      { status: 400 },
    );
  }
  if (status === 404) {
    return HttpResponse.json(
      {
        message: 'No encontramos la solicitud que estás buscando.',
      },
      { status: 404 },
    );
  }
  return HttpResponse.json(
    {
      message:
        'El servicio no está disponible en este momento. Por favor, inténtalo de nuevo en unos instantes.',
    },
    { status: 500 },
  );
}

function computeSummary(items: SupportRequest[]): SupportRequestsSummary {
  const summary: SupportRequestsSummary = {
    total: items.length,
    open: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0,
    criticalOpen: 0,
  };

  for (const item of items) {
    if (item.status === 'open') summary.open += 1;
    if (item.status === 'in_progress') summary.inProgress += 1;
    if (item.status === 'resolved') summary.resolved += 1;
    if (item.status === 'closed') summary.closed += 1;
    if (item.priority === 'critical' && (item.status === 'open' || item.status === 'in_progress')) {
      summary.criticalOpen += 1;
    }
  }

  return summary;
}

function sortItems(
  items: SupportRequest[],
  sortBy: SortField,
  sortDir: SortDirection,
): SupportRequest[] {
  const factor = sortDir === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    if (sortBy === 'priority') {
      const diff = comparePriority(a.priority, b.priority);
      if (diff !== 0) return diff * factor;
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * -1;
    }

    const timeA = new Date(a[sortBy]).getTime();
    const timeB = new Date(b[sortBy]).getTime();
    return (timeA - timeB) * factor;
  });
}

async function applyNetworkDelay(): Promise<void> {
  const { delayMs } = getMockNetworkConfig();
  if (delayMs > 0) {
    await delay(delayMs);
  }
}

export const supportRequestHandlers = [
  http.get('*/support-requests', async ({ request }) => {
    await applyNetworkDelay();

    const forced = shouldApplyForcedError(false);
    if (forced) return buildSimulatedErrorResponse(forced);

    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const status = url.searchParams.get('status') as SupportStatus | null;
    const priority = url.searchParams.get('priority') as SupportPriority | null;
    const sortBy = (url.searchParams.get('sortBy') as SortField | null) ?? 'createdAt';
    const sortDir = (url.searchParams.get('sortDir') as SortDirection | null) ?? 'desc';
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, Number(url.searchParams.get('pageSize') ?? '8') || 8),
    );

    const allRecords = mockDatabase.getAll();
    const summary = computeSummary(allRecords);

    const filtered = allRecords.filter((item) => {
      if (status && item.status !== status) return false;
      if (priority && item.priority !== priority) return false;
      if (search.length > 0) {
        const matchesSearch =
          item.id.toLowerCase().includes(search) ||
          item.title.toLowerCase().includes(search) ||
          item.description.toLowerCase().includes(search) ||
          item.customer.toLowerCase().includes(search) ||
          (item.assignedTo?.toLowerCase().includes(search) ?? false);
        if (!matchesSearch) return false;
      }
      return true;
    });

    const sorted = sortItems(filtered, sortBy, sortDir);
    const total = sorted.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const startIndex = (safePage - 1) * pageSize;
    const items = sorted.slice(startIndex, startIndex + pageSize);

    const response: PaginatedSupportRequests = {
      items,
      total,
      page: safePage,
      pageSize,
      totalPages,
      summary,
    };

    return HttpResponse.json(response, { status: 200 });
  }),

  http.get('*/support-requests/:id', async ({ params }) => {
    await applyNetworkDelay();

    const forced = shouldApplyForcedError(false);
    if (forced) return buildSimulatedErrorResponse(forced);

    const id = String(params.id ?? '');
    const record = mockDatabase.findById(id);
    if (!record) {
      return HttpResponse.json(
        { message: `No se encontró la solicitud con identificador "${id}".` },
        { status: 404 },
      );
    }

    return HttpResponse.json(record, { status: 200 });
  }),

  http.post('*/support-requests', async ({ request }) => {
    await applyNetworkDelay();

    const forced = shouldApplyForcedError(true);
    if (forced) return buildSimulatedErrorResponse(forced);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return HttpResponse.json(
        { message: 'El cuerpo de la solicitud no es un JSON válido.' },
        { status: 400 },
      );
    }

    const parsed = createSupportRequestSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? 'form');
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      }
      return HttpResponse.json(
        {
          message: 'Error de validación en los datos de la solicitud.',
          fieldErrors,
        },
        { status: 400 },
      );
    }

    const created = mockDatabase.insert({
      title: parsed.data.title,
      description: parsed.data.description,
      customer: parsed.data.customer,
      priority: parsed.data.priority,
      status: 'open',
      assignedTo: parsed.data.assignedTo,
    });

    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch('*/support-requests/:id', async ({ params, request }) => {
    await applyNetworkDelay();

    const forced = shouldApplyForcedError(true);
    if (forced) return buildSimulatedErrorResponse(forced);

    const id = String(params.id ?? '');
    const existing = mockDatabase.findById(id);
    if (!existing) {
      return HttpResponse.json(
        { message: `No se encontró la solicitud "${id}" para actualizar.` },
        { status: 404 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return HttpResponse.json(
        { message: 'El cuerpo de la actualización no es un JSON válido.' },
        { status: 400 },
      );
    }

    const rawPatch = body as {
      status?: SupportStatus;
      priority?: SupportPriority;
      assignedTo?: string | null;
    };

    const parsed = updateSupportRequestSchema.partial().safeParse({
      status: rawPatch.status,
      priority: rawPatch.priority,
      assignedTo: rawPatch.assignedTo === null ? '' : rawPatch.assignedTo,
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? 'form');
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      }
      return HttpResponse.json(
        {
          message: 'Los datos de actualización no son válidos.',
          fieldErrors,
        },
        { status: 400 },
      );
    }

    if (rawPatch.status && !isValidStatusTransition(existing.status, rawPatch.status)) {
      return HttpResponse.json(
        {
          message: `Transición de estado no permitida: de "${existing.status}" a "${rawPatch.status}".`,
          fieldErrors: { status: 'Transición de estado no permitida.' },
        },
        { status: 400 },
      );
    }

    const updated = mockDatabase.update(id, {
      status: rawPatch.status,
      priority: rawPatch.priority,
      assignedTo: rawPatch.assignedTo,
    });

    return HttpResponse.json(updated, { status: 200 });
  }),
];
