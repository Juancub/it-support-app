import { describe, expect, it } from 'vitest';
import {
  createSupportRequestSchema,
  updateSupportRequestSchema,
} from '@/domain/validation/supportRequestSchemas';

describe('supportRequestSchemas', () => {
  it('validates and trims a valid creation payload', () => {
    const parsed = createSupportRequestSchema.safeParse({
      title: '   Caída de VPN corporativa   ',
      description: '   Los usuarios remotos no logran establecer túnel IPsec desde las 09:00.   ',
      customer: '  Banco Andino S.A.  ',
      priority: 'critical',
      assignedTo: '   ',
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({
        title: 'Caída de VPN corporativa',
        description: 'Los usuarios remotos no logran establecer túnel IPsec desde las 09:00.',
        customer: 'Banco Andino S.A.',
        priority: 'critical',
        assignedTo: undefined,
      });
    }
  });

  it('rejects short title, short description, and empty customer', () => {
    const parsed = createSupportRequestSchema.safeParse({
      title: 'VPN',
      description: 'No funciona',
      customer: 'A',
      priority: 'high',
    });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const fields = parsed.error.issues.map((issue) => issue.path[0]);
      expect(fields).toContain('title');
      expect(fields).toContain('description');
      expect(fields).toContain('customer');
    }
  });

  it('rejects invalid priority or status on update schema', () => {
    const parsed = updateSupportRequestSchema.safeParse({
      status: 'archived',
      priority: 'urgent',
    });

    expect(parsed.success).toBe(false);
  });
});
