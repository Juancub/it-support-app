import { describe, expect, it } from 'vitest';
import type { SupportRequest } from '@/domain/entities/SupportRequest';
import {
  mockDatabase,
  normalizeUniqueRequestIds,
} from '@/infrastructure/mocks/mockDatabase';

function makeRequest(id: string, title: string): SupportRequest {
  const now = '2026-12-11T10:00:00.000Z';
  return {
    id,
    title,
    description: 'Descripción de prueba suficientemente larga.',
    customer: 'Cliente Demo',
    priority: 'medium',
    status: 'open',
    createdAt: now,
    updatedAt: now,
  };
}

describe('mockDatabase unique ID generation', () => {
  it('generates strictly unique incrementing IDs across consecutive inserts', () => {
    mockDatabase.reset([makeRequest('REQ-1001', 'Seed 1'), makeRequest('REQ-1017', 'Seed 2')]);

    const first = mockDatabase.insert({
      title: 'Nueva 1',
      description: 'Descripción suficientemente larga para prueba 1.',
      customer: 'Cliente A',
      priority: 'high',
      status: 'open',
    });

    const second = mockDatabase.insert({
      title: 'Nueva 2',
      description: 'Descripción suficientemente larga para prueba 2.',
      customer: 'Cliente B',
      priority: 'critical',
      status: 'open',
    });

    expect(first.id).toBe('REQ-1018');
    expect(second.id).toBe('REQ-1019');
    expect(new Set(mockDatabase.getAll().map((item) => item.id)).size).toBe(4);
  });

  it('repairs duplicate IDs loaded from persisted storage', () => {
    const duplicated = [
      makeRequest('REQ-1017', 'Prueba 2'),
      makeRequest('REQ-1017', 'Prueba 1'),
      makeRequest('REQ-1017', 'Prueba 0'),
      makeRequest('REQ-1016', 'Seed'),
    ];

    const { records, repaired } = normalizeUniqueRequestIds(duplicated);

    expect(repaired).toBe(true);
    expect(records.map((item) => item.id)).toEqual([
      'REQ-1017',
      'REQ-1018',
      'REQ-1019',
      'REQ-1016',
    ]);
    expect(new Set(records.map((item) => item.id)).size).toBe(records.length);
  });
});
