import type { SupportRequest } from '@/domain/entities/SupportRequest';
import { createSeedSupportRequests } from '@/infrastructure/mocks/seedData';

const STORAGE_KEY = 'it-support-msw-db-v1';
const BASE_SEQUENCE = 1000;

function extractSequenceNumber(id: string): number {
  const match = /^REQ-(\d+)$/.exec(id);
  if (!match || !match[1]) return BASE_SEQUENCE;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : BASE_SEQUENCE;
}

function computeNextSequence(items: SupportRequest[]): number {
  let maxSeq = BASE_SEQUENCE;
  for (const item of items) {
    const seq = extractSequenceNumber(item.id);
    if (seq > maxSeq) {
      maxSeq = seq;
    }
  }
  return maxSeq + 1;
}

export function normalizeUniqueRequestIds(items: SupportRequest[]): {
  records: SupportRequest[];
  repaired: boolean;
} {
  const seenIds = new Set<string>();
  let nextSeq = computeNextSequence(items);
  let repaired = false;

  const normalized = items.map((item) => {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      return item;
    }

    repaired = true;
    let candidate = `REQ-${nextSeq++}`;
    while (seenIds.has(candidate)) {
      candidate = `REQ-${nextSeq++}`;
    }
    seenIds.add(candidate);
    return { ...item, id: candidate };
  });

  return { records: normalized, repaired };
}

function persistRecords(items: SupportRequest[]): void {
  if (typeof window === 'undefined' || typeof window.sessionStorage === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

function loadInitialRecords(): SupportRequest[] {
  if (typeof window === 'undefined' || typeof window.sessionStorage === 'undefined') {
    return createSeedSupportRequests();
  }

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedSupportRequests();
      persistRecords(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as SupportRequest[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      const { records: uniqueRecords, repaired } = normalizeUniqueRequestIds(parsed);
      if (repaired) {
        persistRecords(uniqueRecords);
      }
      return uniqueRecords;
    }
  } catch {
    // Fallback to clean seed if storage is corrupted or restricted
  }

  const seeded = createSeedSupportRequests();
  persistRecords(seeded);
  return seeded;
}

let records: SupportRequest[] = loadInitialRecords();
let nextSequence: number = computeNextSequence(records);

export const mockDatabase = {
  getAll(): SupportRequest[] {
    return records;
  },

  findById(id: string): SupportRequest | undefined {
    return records.find((item) => item.id === id);
  },

  insert(item: Omit<SupportRequest, 'id' | 'createdAt' | 'updatedAt'>): SupportRequest {
    const now = new Date().toISOString();
    const safeSeq = Math.max(nextSequence, computeNextSequence(records));
    nextSequence = safeSeq + 1;

    const created: SupportRequest = {
      ...item,
      id: `REQ-${safeSeq}`,
      createdAt: now,
      updatedAt: now,
    };
    records = [created, ...records];
    persistRecords(records);
    return created;
  },

  update(
    id: string,
    patch: Partial<Pick<SupportRequest, 'status' | 'priority'>> & {
      assignedTo?: string | null;
    },
  ): SupportRequest | undefined {
    const index = records.findIndex((item) => item.id === id);
    if (index === -1) return undefined;

    const existing = records[index];
    if (!existing) return undefined;

    const updated: SupportRequest = {
      ...existing,
      status: patch.status ?? existing.status,
      priority: patch.priority ?? existing.priority,
      assignedTo:
        patch.assignedTo === undefined
          ? existing.assignedTo
          : patch.assignedTo === null || patch.assignedTo.trim().length === 0
            ? undefined
            : patch.assignedTo.trim(),
      updatedAt: new Date().toISOString(),
    };

    records = [...records.slice(0, index), updated, ...records.slice(index + 1)];
    persistRecords(records);
    return updated;
  },

  reset(customSeed?: SupportRequest[]): void {
    const base = customSeed ? [...customSeed] : createSeedSupportRequests();
    const { records: uniqueRecords } = normalizeUniqueRequestIds(base);
    records = uniqueRecords;
    nextSequence = computeNextSequence(records);
    persistRecords(records);
  },
};
