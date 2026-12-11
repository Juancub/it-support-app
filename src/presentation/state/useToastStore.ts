import { create } from 'zustand';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastState {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => string;
  dismissToast: (id: string) => void;
  clearAll: () => void;
}

const activeTimers = new Map<string, ReturnType<typeof setTimeout>>();

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { ...toast, id }],
    }));

    const timeoutMs = toast.tone === 'error' ? 7000 : 4500;
    const timer = setTimeout(() => {
      activeTimers.delete(id);
      get().dismissToast(id);
    }, timeoutMs);
    activeTimers.set(id, timer);

    return id;
  },
  dismissToast: (id) => {
    const timer = activeTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      activeTimers.delete(id);
    }
    set((state) => ({
      toasts: state.toasts.filter((item) => item.id !== id),
    }));
  },
  clearAll: () => {
    for (const timer of activeTimers.values()) {
      clearTimeout(timer);
    }
    activeTimers.clear();
    set({ toasts: [] });
  },
}));
