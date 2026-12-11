import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { SupportPriority, SupportStatus } from '@/domain/entities/SupportRequest';

export interface SupportRequestDraft {
  status: SupportStatus;
  priority: SupportPriority;
  assignedTo: string;
  savedAt: string;
}

interface DraftState {
  draftsById: Record<string, SupportRequestDraft>;
  saveDraft: (id: string, draft: Omit<SupportRequestDraft, 'savedAt'>) => void;
  clearDraft: (id: string) => void;
}

export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      draftsById: {},
      saveDraft: (id, draft) =>
        set((state) => ({
          draftsById: {
            ...state.draftsById,
            [id]: {
              ...draft,
              savedAt: new Date().toISOString(),
            },
          },
        })),
      clearDraft: (id) =>
        set((state) => {
          if (!(id in state.draftsById)) return state;
          const next = { ...state.draftsById };
          delete next[id];
          return { draftsById: next };
        }),
    }),
    {
      name: 'it-support-drafts-v1',
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);
