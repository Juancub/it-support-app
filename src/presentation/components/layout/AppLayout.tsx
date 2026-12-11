import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Headset, Plus, SlidersHorizontal } from 'lucide-react';
import { env } from '@/infrastructure/config/env';
import { NetworkSimulatorBar } from '@/presentation/components/layout/NetworkSimulatorBar';
import { ToastContainer } from '@/presentation/components/ui/ToastContainer';
import { useMockNetworkConfig } from '@/presentation/hooks/useMockNetworkConfig';
import { cn } from '@/shared/utils/cn';

export function AppLayout() {
  const [showSimulator, setShowSimulator] = useState(false);
  const mockConfig = useMockNetworkConfig();
  const hasForcedError = mockConfig.forcedError !== null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Saltar al contenido principal
      </a>

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4 md:gap-6">
            <Link
              to="/"
              className="flex min-w-0 items-center gap-2.5 rounded-lg text-slate-900 transition-opacity hover:opacity-90"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                <Headset className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                  Mesa de Soporte TI
                </span>
                <span className="hidden text-[11px] font-medium text-slate-500 sm:inline">
                  Gestión operativa de incidencias
                </span>
              </span>
            </Link>

            <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )
                }
              >
                Solicitudes
              </NavLink>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {env.enableMsw && (
              <button
                type="button"
                onClick={() => setShowSimulator((prev) => !prev)}
                aria-expanded={showSimulator}
                aria-label="Simulador de red MSW"
                className={cn(
                  'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer sm:px-3',
                  hasForcedError
                    ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                    : showSimulator
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Simulador MSW</span>
                {hasForcedError && (
                  <span className="rounded-full bg-rose-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                    {mockConfig.forcedError}
                  </span>
                )}
              </button>
            )}

            <Link
              to="/requests/new"
              aria-label="Nueva solicitud"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-sm font-medium whitespace-nowrap text-white shadow-xs transition-colors hover:bg-indigo-700 sm:px-3.5"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Nueva<span className="hidden sm:inline"> solicitud</span>
              </span>
            </Link>
          </div>
        </div>
      </header>

      {env.enableMsw && showSimulator && <NetworkSimulatorBar />}

      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <ToastContainer />
    </div>
  );
}
