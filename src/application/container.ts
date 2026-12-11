import { CreateSupportRequestUseCase } from '@/application/useCases/CreateSupportRequestUseCase';
import { GetSupportRequestByIdUseCase } from '@/application/useCases/GetSupportRequestByIdUseCase';
import { ListSupportRequestsUseCase } from '@/application/useCases/ListSupportRequestsUseCase';
import { UpdateSupportRequestUseCase } from '@/application/useCases/UpdateSupportRequestUseCase';
import type { SupportRequestRepository } from '@/domain/ports/SupportRequestRepository';
import { env } from '@/infrastructure/config/env';
import { HttpClient } from '@/infrastructure/http/HttpClient';
import { HttpSupportRequestRepository } from '@/infrastructure/repositories/HttpSupportRequestRepository';

export interface AppContainer {
  listSupportRequests: ListSupportRequestsUseCase;
  getSupportRequestById: GetSupportRequestByIdUseCase;
  createSupportRequest: CreateSupportRequestUseCase;
  updateSupportRequest: UpdateSupportRequestUseCase;
}

export function createAppContainer(repository: SupportRequestRepository): AppContainer {
  return {
    listSupportRequests: new ListSupportRequestsUseCase(repository),
    getSupportRequestById: new GetSupportRequestByIdUseCase(repository),
    createSupportRequest: new CreateSupportRequestUseCase(repository),
    updateSupportRequest: new UpdateSupportRequestUseCase(repository),
  };
}

const defaultHttpClient = new HttpClient(env.apiBaseUrl);
const defaultRepository = new HttpSupportRequestRepository(defaultHttpClient);

export const appContainer: AppContainer = createAppContainer(defaultRepository);
