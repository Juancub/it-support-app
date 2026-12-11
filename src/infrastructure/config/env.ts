export interface AppEnv {
  apiBaseUrl: string;
  enableMsw: boolean;
  defaultMswDelayMs: number;
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return value.toLowerCase() === 'true';
}

function parseNumber(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export const env: AppEnv = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api',
  enableMsw: parseBoolean(import.meta.env.VITE_ENABLE_MSW as string | undefined, true),
  defaultMswDelayMs: parseNumber(
    import.meta.env.VITE_MSW_DEFAULT_DELAY_MS as string | undefined,
    350,
  ),
};
