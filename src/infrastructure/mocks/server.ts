import { setupServer } from 'msw/node';
import { supportRequestHandlers } from '@/infrastructure/mocks/handlers';

export const server = setupServer(...supportRequestHandlers);
