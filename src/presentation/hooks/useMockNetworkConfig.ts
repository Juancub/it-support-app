import { useSyncExternalStore } from 'react';
import {
  getMockNetworkConfig,
  subscribeMockNetworkConfig,
  type MockNetworkConfig,
} from '@/infrastructure/mocks/mockConfig';

export function useMockNetworkConfig(): MockNetworkConfig {
  return useSyncExternalStore(subscribeMockNetworkConfig, getMockNetworkConfig);
}
