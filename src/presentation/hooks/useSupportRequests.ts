import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { appContainer } from '@/application/container';
import type { ExecuteUpdateSupportRequestParams } from '@/application/useCases/UpdateSupportRequestUseCase';
import type {
  CreateSupportRequestInput,
  ListSupportRequestsParams,
} from '@/domain/ports/SupportRequestRepository';
import { isAppError } from '@/shared/errors/AppError';

export const supportRequestKeys = {
  all: ['support-requests'] as const,
  lists: () => [...supportRequestKeys.all, 'list'] as const,
  list: (params: ListSupportRequestsParams) => [...supportRequestKeys.lists(), params] as const,
  details: () => [...supportRequestKeys.all, 'detail'] as const,
  detail: (id: string) => [...supportRequestKeys.details(), id] as const,
};

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (isAppError(error)) {
    if (
      error.code === 'NOT_FOUND' ||
      error.code === 'VALIDATION_ERROR' ||
      error.code === 'ABORTED'
    ) {
      return false;
    }
  }
  return failureCount < 1;
}

export function useSupportRequestsQuery(params: ListSupportRequestsParams) {
  return useQuery({
    queryKey: supportRequestKeys.list(params),
    queryFn: ({ signal }) => appContainer.listSupportRequests.execute(params, signal),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    retry: shouldRetryQuery,
  });
}

export function useSupportRequestQuery(id: string | undefined) {
  return useQuery({
    queryKey: supportRequestKeys.detail(id ?? ''),
    queryFn: ({ signal }) => appContainer.getSupportRequestById.execute(id ?? '', signal),
    enabled: Boolean(id && id.trim().length > 0),
    staleTime: 20_000,
    retry: shouldRetryQuery,
  });
}

export function useCreateSupportRequestMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateSupportRequestInput) =>
      appContainer.createSupportRequest.execute(input),
    onSuccess: (created) => {
      queryClient.setQueryData(supportRequestKeys.detail(created.id), created);
      void queryClient.invalidateQueries({ queryKey: supportRequestKeys.lists() });
    },
  });
}

export function useUpdateSupportRequestMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: ExecuteUpdateSupportRequestParams) =>
      appContainer.updateSupportRequest.execute(params),
    onSuccess: (updated) => {
      queryClient.setQueryData(supportRequestKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: supportRequestKeys.lists() });
    },
  });
}
