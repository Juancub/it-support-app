import type {
  ListSupportRequestsParams,
  PaginatedSupportRequests,
  SupportRequestRepository,
} from '@/domain/ports/SupportRequestRepository';

const MIN_PAGE = 1;
const MIN_PAGE_SIZE = 1;
const MAX_PAGE_SIZE = 50;

export class ListSupportRequestsUseCase {
  constructor(private readonly repository: SupportRequestRepository) {}

  execute(
    params: ListSupportRequestsParams,
    signal?: AbortSignal,
  ): Promise<PaginatedSupportRequests> {
    const normalizedParams: ListSupportRequestsParams = {
      ...params,
      page: Math.max(MIN_PAGE, Math.floor(params.page)),
      pageSize: Math.min(MAX_PAGE_SIZE, Math.max(MIN_PAGE_SIZE, Math.floor(params.pageSize))),
      search: params.search?.trim() || undefined,
    };

    return this.repository.list(normalizedParams, signal);
  }
}
