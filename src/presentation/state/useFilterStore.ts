import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { SupportPriority, SupportStatus } from '@/domain/entities/SupportRequest';
import type { SortDirection, SortField } from '@/domain/ports/SupportRequestRepository';

export type StatusFilterValue = SupportStatus | 'all';
export type PriorityFilterValue = SupportPriority | 'all';

export interface FilterState {
  search: string;
  status: StatusFilterValue;
  priority: PriorityFilterValue;
  sortBy: SortField;
  sortDir: SortDirection;
  page: number;
  pageSize: number;
  setSearch: (search: string) => void;
  setStatus: (status: StatusFilterValue) => void;
  setPriority: (priority: PriorityFilterValue) => void;
  setSort: (sortBy: SortField, sortDir: SortDirection) => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  resetFilters: () => void;
}

const INITIAL_FILTERS = {
  search: '',
  status: 'all' as StatusFilterValue,
  priority: 'all' as PriorityFilterValue,
  sortBy: 'createdAt' as SortField,
  sortDir: 'desc' as SortDirection,
  page: 1,
  pageSize: 8,
};

export const useFilterStore = create<FilterState>()(
  persist(
    (set) => ({
      ...INITIAL_FILTERS,
      setSearch: (search) => set({ search, page: 1 }),
      setStatus: (status) => set({ status, page: 1 }),
      setPriority: (priority) => set({ priority, page: 1 }),
      setSort: (sortBy, sortDir) => set({ sortBy, sortDir, page: 1 }),
      setPage: (page) => set({ page: Math.max(1, page) }),
      setPageSize: (pageSize) => set({ pageSize, page: 1 }),
      resetFilters: () => set({ ...INITIAL_FILTERS }),
    }),
    {
      name: 'it-support-filters-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        search: state.search,
        status: state.status,
        priority: state.priority,
        sortBy: state.sortBy,
        sortDir: state.sortDir,
        pageSize: state.pageSize,
      }),
    },
  ),
);
