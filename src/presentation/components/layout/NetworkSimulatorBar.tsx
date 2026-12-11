import { useQueryClient } from '@tanstack/react-query';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  resetMockNetworkConfig,
  setMockNetworkConfig,
  type SimulatedErrorScope,
  type SimulatedErrorStatus,
} from '@/infrastructure/mocks/mockConfig';
import { mockDatabase } from '@/infrastructure/mocks/mockDatabase';
import { useMockNetworkConfig } from '@/presentation/hooks/useMockNetworkConfig';
import { supportRequestKeys } from '@/presentation/hooks/useSupportRequests';
import { useToastStore } from '@/presentation/state/useToastStore';
import { Button } from '@/presentation/components/ui/Button';

export function NetworkSimulatorBar() {
  const config = useMockNetworkConfig();
  const queryClient = useQueryClient();
  const addToast = useToastStore((state) => state.addToast);

  const handleResetData = () => {
    mockDatabase.reset();
    resetMockNetworkConfig();
    void queryClient.invalidateQueries({ queryKey: supportRequestKeys.all });
    addToast({
      tone: 'info',
      title: 'Datos de prueba restaurados',
      description: 'Se reinició la base simulada de MSW y la configuración de red.',
    });
  };

  return (
    <section
      aria-label="Simulador de red Mock Service Worker"
      className="border-b border-indigo-200 bg-indigo-50/80"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-950">
          <SlidersHorizontal className="h-4 w-4 text-indigo-700" aria-hidden="true" />
          <span>Simulador MSW (red)</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 text-slate-700">
            <span className="font-medium">Latencia:</span>
            <select
              aria-label="Latencia simulada"
              value={config.delayMs}
              onChange={(event) => setMockNetworkConfig({ delayMs: Number(event.target.value) })}
              className="rounded-md border border-indigo-200 bg-white px-2 py-1 text-xs font-medium text-slate-800"
            >
              <option value={0}>0 ms (instantáneo)</option>
              <option value={350}>350 ms (normal)</option>
              <option value={1200}>1200 ms (lento)</option>
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-slate-700">
            <span className="font-medium">Forzar error HTTP:</span>
            <select
              aria-label="Forzar error HTTP"
              value={config.forcedError ?? ''}
              onChange={(event) => {
                const raw = event.target.value;
                const forcedError: SimulatedErrorStatus =
                  raw === '' ? null : (Number(raw) as 400 | 404 | 500);
                setMockNetworkConfig({ forcedError });
              }}
              className="rounded-md border border-indigo-200 bg-white px-2 py-1 text-xs font-medium text-slate-800"
            >
              <option value="">Sin error (200/201)</option>
              <option value="400">400 Bad Request</option>
              <option value="404">404 Not Found</option>
              <option value="500">500 Server Error</option>
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-slate-700">
            <span className="font-medium">Alcance:</span>
            <select
              aria-label="Alcance del error simulado"
              value={config.errorScope}
              disabled={config.forcedError === null}
              onChange={(event) =>
                setMockNetworkConfig({ errorScope: event.target.value as SimulatedErrorScope })
              }
              className="rounded-md border border-indigo-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 disabled:opacity-50"
            >
              <option value="all">Todas las peticiones</option>
              <option value="reads">Solo lecturas (GET)</option>
              <option value="mutations">Solo escrituras (POST/PATCH)</option>
            </select>
          </label>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleResetData}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Reiniciar datos
          </Button>
        </div>
      </div>
    </section>
  );
}
