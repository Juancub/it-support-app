import type {
  SupportPriority,
  SupportRequest,
  SupportStatus,
} from '@/domain/entities/SupportRequest';

export type SortField = 'createdAt' | 'updatedAt' | 'priority';
export type SortDirection = 'asc' | 'desc';

export interface ListSupportRequestsParams {
  page: number;
  pageSize: number;
  search?: string;
  status?: SupportStatus | 'all';
  priority?: SupportPriority | 'all';
  sortBy: SortField;
  sortDir: SortDirection;
}

export interface SupportRequestsSummary {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  criticalOpen: number;
}

export interface PaginatedSupportRequests {
  items: SupportRequest[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: SupportRequestsSummary;
}

export interface CreateSupportRequestInput {
  title: string;
  description: string;
  customer: string;
  priority: SupportPriority;
  assignedTo?: string;
}

export interface UpdateSupportRequestInput {
  status?: SupportStatus;
  priority?: SupportPriority;
  assignedTo?: string | null;
}

export interface SupportRequestRepository {
  list(params: ListSupportRequestsParams, signal?: AbortSignal): Promise<PaginatedSupportRequests>;
  getById(id: string, signal?: AbortSignal): Promise<SupportRequest>;
  create(input: CreateSupportRequestInput, signal?: AbortSignal): Promise<SupportRequest>;
  update(
    id: string,
    input: UpdateSupportRequestInput,
    signal?: AbortSignal,
  ): Promise<SupportRequest>;
}
