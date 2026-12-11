import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetMockNetworkConfig } from '@/infrastructure/mocks/mockConfig';
import { mockDatabase } from '@/infrastructure/mocks/mockDatabase';
import { server } from '@/infrastructure/mocks/server';
import { useDraftStore } from '@/presentation/state/useDraftStore';
import { useFilterStore } from '@/presentation/state/useFilterStore';
import { useToastStore } from '@/presentation/state/useToastStore';

beforeAll(() => {
  resetMockNetworkConfig({ delayMs: 0, forcedError: null, errorScope: 'all' });
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetMockNetworkConfig({ delayMs: 0, forcedError: null, errorScope: 'all' });
  mockDatabase.reset();
  useFilterStore.getState().resetFilters();
  useToastStore.getState().clearAll();
  useDraftStore.setState({ draftsById: {} });
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterAll(() => {
  server.close();
});
