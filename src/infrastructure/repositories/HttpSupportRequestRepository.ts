import type {
  SupportPriority,
  SupportRequest,
  SupportStatus,
} from '@/domain/entities/SupportRequest';
import type {
  CreateSupportRequestInput,
  ListSupportRequestsParams,
  PaginatedSupportRequests,
  SupportRequestRepository,
  SupportRequestsSummary,
  UpdateSupportRequestInput,
} from '@/domain/ports/SupportRequestRepository';
import type { HttpClient } from '@/infrastructure/http/HttpClient';

interface SupportRequestDto {
  id: string;
  title: string;
  description: string;
  customer: string;
  priority: SupportPriority;
  status: SupportStatus;
  assignedTo?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface PaginatedSupportRequestsDto {
  items: SupportRequestDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: SupportRequestsSummary;
}

function mapDtoToDomain(dto: SupportRequestDto): SupportRequest {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description,
    customer: dto.customer,
    priority: dto.priority,
    status: dto.status,
    assignedTo: dto.assignedTo ?? undefined,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

export class HttpSupportRequestRepository implements SupportRequestRepository {
  constructor(private readonly httpClient: HttpClient) {}

  async list(
    params: ListSupportRequestsParams,
    signal?: AbortSignal,
  ): Promise<PaginatedSupportRequests> {
    const dto = await this.httpClient.request<PaginatedSupportRequestsDto>('/support-requests', {
      method: 'GET',
      signal,
      query: {
        page: params.page,
        pageSize: params.pageSize,
        search: params.search,
        status: params.status && params.status !== 'all' ? params.status : undefined,
        priority: params.priority && params.priority !== 'all' ? params.priority : undefined,
        sortBy: params.sortBy,
        sortDir: params.sortDir,
      },
    });

    return {
      ...dto,
      items: dto.items.map(mapDtoToDomain),
    };
  }

  async getById(id: string, signal?: AbortSignal): Promise<SupportRequest> {
    const dto = await this.httpClient.request<SupportRequestDto>(
      `/support-requests/${encodeURIComponent(id)}`,
      {
        method: 'GET',
        signal,
      },
    );
    return mapDtoToDomain(dto);
  }

  async create(input: CreateSupportRequestInput, signal?: AbortSignal): Promise<SupportRequest> {
    const dto = await this.httpClient.request<SupportRequestDto>('/support-requests', {
      method: 'POST',
      body: input,
      signal,
    });
    return mapDtoToDomain(dto);
  }

  async update(
    id: string,
    input: UpdateSupportRequestInput,
    signal?: AbortSignal,
  ): Promise<SupportRequest> {
    const dto = await this.httpClient.request<SupportRequestDto>(
      `/support-requests/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: input,
        signal,
      },
    );
    return mapDtoToDomain(dto);
  }
}
