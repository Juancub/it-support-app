import { setupWorker } from 'msw/browser';
import { supportRequestHandlers } from '@/infrastructure/mocks/handlers';

export const worker = setupWorker(...supportRequestHandlers);
