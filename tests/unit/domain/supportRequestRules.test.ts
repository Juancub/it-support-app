import { describe, expect, it } from 'vitest';
import {
  comparePriority,
  getAllowedNextStatuses,
  isSupportRequestOverdue,
  isValidStatusTransition,
} from '@/domain/entities/SupportRequest';

describe('SupportRequest domain rules', () => {
  it('orders priorities by severity weight', () => {
    expect(comparePriority('critical', 'high')).toBeGreaterThan(0);
    expect(comparePriority('high', 'medium')).toBeGreaterThan(0);
    expect(comparePriority('medium', 'low')).toBeGreaterThan(0);
    expect(comparePriority('low', 'critical')).toBeLessThan(0);
    expect(comparePriority('medium', 'medium')).toBe(0);
  });

  it('validates allowed status transitions', () => {
    expect(isValidStatusTransition('open', 'in_progress')).toBe(true);
    expect(isValidStatusTransition('in_progress', 'resolved')).toBe(true);
    expect(isValidStatusTransition('resolved', 'closed')).toBe(true);
    expect(isValidStatusTransition('closed', 'open')).toBe(true);

    // Closed cannot jump directly to in_progress or resolved without reopening
    expect(isValidStatusTransition('closed', 'in_progress')).toBe(false);
    expect(isValidStatusTransition('closed', 'resolved')).toBe(false);
    // Resolved cannot jump directly back to open (must go to in_progress or closed)
    expect(isValidStatusTransition('resolved', 'open')).toBe(false);
  });

  it('exposes allowed next statuses including current status', () => {
    expect(getAllowedNextStatuses('closed')).toEqual(['closed', 'open']);
    expect(getAllowedNextStatuses('resolved')).toEqual(['resolved', 'in_progress', 'closed']);
  });

  it('flags overdue tickets based on priority SLA only when active', () => {
    const now = new Date('2026-12-10T12:00:00.000Z');
    const fiveHoursAgo = new Date('2026-12-10T07:00:00.000Z').toISOString();
    const twoHoursAgo = new Date('2026-12-10T10:00:00.000Z').toISOString();

    expect(
      isSupportRequestOverdue({ priority: 'critical', status: 'open', createdAt: fiveHoursAgo }, now),
    ).toBe(true);

    expect(
      isSupportRequestOverdue({ priority: 'critical', status: 'open', createdAt: twoHoursAgo }, now),
    ).toBe(false);

    expect(
      isSupportRequestOverdue(
        { priority: 'critical', status: 'resolved', createdAt: fiveHoursAgo },
        now,
      ),
    ).toBe(false);

    expect(
      isSupportRequestOverdue(
        { priority: 'low', status: 'in_progress', createdAt: fiveHoursAgo },
        now,
      ),
    ).toBe(false);
  });
});
