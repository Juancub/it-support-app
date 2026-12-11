export const SUPPORT_PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;
export type SupportPriority = (typeof SUPPORT_PRIORITIES)[number];

export const SUPPORT_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

export interface SupportRequest {
  id: string;
  title: string;
  description: string;
  customer: string;
  priority: SupportPriority;
  status: SupportStatus;
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
}

export const PRIORITY_WEIGHT: Readonly<Record<SupportPriority, number>> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

export const PRIORITY_SLA_HOURS: Readonly<Record<SupportPriority, number>> = {
  critical: 4,
  high: 12,
  medium: 24,
  low: 72,
};

export const STATUS_TRANSITIONS: Readonly<Record<SupportStatus, readonly SupportStatus[]>> = {
  open: ['open', 'in_progress', 'resolved', 'closed'],
  in_progress: ['in_progress', 'open', 'resolved', 'closed'],
  resolved: ['resolved', 'in_progress', 'closed'],
  closed: ['closed', 'open'],
};

export function isValidStatusTransition(from: SupportStatus, to: SupportStatus): boolean {
  return STATUS_TRANSITIONS[from].includes(to);
}

export function getAllowedNextStatuses(status: SupportStatus): readonly SupportStatus[] {
  return STATUS_TRANSITIONS[status];
}

export function comparePriority(a: SupportPriority, b: SupportPriority): number {
  return PRIORITY_WEIGHT[a] - PRIORITY_WEIGHT[b];
}

export function isSupportRequestOverdue(
  request: Pick<SupportRequest, 'priority' | 'status' | 'createdAt'>,
  now: Date = new Date(),
): boolean {
  if (request.status === 'resolved' || request.status === 'closed') {
    return false;
  }

  const createdTime = new Date(request.createdAt).getTime();
  if (Number.isNaN(createdTime)) {
    return false;
  }

  const slaMs = PRIORITY_SLA_HOURS[request.priority] * 60 * 60 * 1000;
  return now.getTime() - createdTime > slaMs;
}
