import { env } from '@/infrastructure/config/env';

export type SimulatedErrorStatus = null | 400 | 404 | 500;
export type SimulatedErrorScope = 'all' | 'reads' | 'mutations';

export interface MockNetworkConfig {
  delayMs: number;
  forcedError: SimulatedErrorStatus;
  errorScope: SimulatedErrorScope;
}

type Listener = () => void;

const DEFAULT_CONFIG: MockNetworkConfig = {
  delayMs: env.defaultMswDelayMs,
  forcedError: null,
  errorScope: 'all',
};

let currentConfig: MockNetworkConfig = { ...DEFAULT_CONFIG };
const listeners = new Set<Listener>();

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function getMockNetworkConfig(): MockNetworkConfig {
  return currentConfig;
}

export function setMockNetworkConfig(partial: Partial<MockNetworkConfig>): void {
  currentConfig = { ...currentConfig, ...partial };
  emitChange();
}

export function resetMockNetworkConfig(overrides?: Partial<MockNetworkConfig>): void {
  currentConfig = { ...DEFAULT_CONFIG, ...overrides };
  emitChange();
}

export function subscribeMockNetworkConfig(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
