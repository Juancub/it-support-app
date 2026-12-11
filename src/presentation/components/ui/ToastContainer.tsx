import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToastStore, type ToastTone } from '@/presentation/state/useToastStore';
import { cn } from '@/shared/utils/cn';

const TONE_STYLES: Readonly<Record<ToastTone, { container: string; icon: string }>> = {
  success: {
    container: 'border-emerald-200 bg-emerald-50 text-emerald-950',
    icon: 'text-emerald-600',
  },
  error: {
    container: 'border-rose-200 bg-rose-50 text-rose-950',
    icon: 'text-rose-600',
  },
  info: {
    container: 'border-indigo-200 bg-indigo-50 text-indigo-950',
    icon: 'text-indigo-600',
  },
};

function ToastIcon({ tone }: { tone: ToastTone }) {
  const className = cn('h-5 w-5 shrink-0 mt-0.5', TONE_STYLES[tone].icon);
  if (tone === 'success') return <CheckCircle2 className={className} aria-hidden="true" />;
  if (tone === 'error') return <AlertCircle className={className} aria-hidden="true" />;
  return <Info className={className} aria-hidden="true" />;
}

export function ToastContainer() {
  const toasts = useToastStore((state) => state.toasts);
  const dismissToast = useToastStore((state) => state.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label="Notificaciones"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2.5 sm:right-6 sm:bottom-6 sm:left-auto sm:w-full sm:max-w-sm"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.tone === 'error' ? 'alert' : 'status'}
          aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
          className={cn(
            'pointer-events-auto flex w-full items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-lg ring-1 ring-black/5',
            TONE_STYLES[toast.tone].container,
          )}
        >
          <ToastIcon tone={toast.tone} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-snug">{toast.title}</p>
            {toast.description && (
              <p className="mt-1 text-xs leading-relaxed opacity-90">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Cerrar notificación"
            className="-mr-1 shrink-0 rounded-lg p-1.5 opacity-70 transition-opacity hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
