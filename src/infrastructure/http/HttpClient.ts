import {
  AbortedError,
  AppError,
  ConflictError,
  NetworkError,
  NotFoundError,
  ServerError,
  ValidationError,
  type FieldErrors,
} from '@/shared/errors/AppError';

export interface ApiErrorBody {
  message?: string;
  fieldErrors?: FieldErrors;
}

export interface HttpRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export class HttpClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  async request<TResponse>(path: string, options: HttpRequestOptions = {}): Promise<TResponse> {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = this.buildUrl(`${this.baseUrl}${normalizedPath}`, options.query);

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options.headers,
    };

    let serializedBody: string | undefined;
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      serializedBody = JSON.stringify(options.body);
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method: options.method ?? 'GET',
        headers,
        body: serializedBody,
        signal: options.signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new AbortedError(error);
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new AbortedError(error);
      }
      throw new NetworkError(undefined, error);
    }

    if (!response.ok) {
      const errorBody = await this.safeParseJson<ApiErrorBody>(response);
      throw this.mapHttpStatusToError(response.status, errorBody);
    }

    if (response.status === 204) {
      return undefined as TResponse;
    }

    return (await response.json()) as TResponse;
  }

  private buildUrl(base: string, query?: Record<string, string | number | undefined>): string {
    if (!query) return base;
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && String(value).length > 0) {
        searchParams.set(key, String(value));
      }
    }
    const qs = searchParams.toString();
    return qs.length > 0 ? `${base}?${qs}` : base;
  }

  private async safeParseJson<T>(response: Response): Promise<T | null> {
    try {
      return (await response.json()) as T;
    } catch {
      return null;
    }
  }

  private mapHttpStatusToError(status: number, body: ApiErrorBody | null): AppError {
    const message = body?.message;
    if (status === 400 || status === 422) {
      return new ValidationError(
        message ?? 'Los datos enviados contienen errores de validación.',
        body?.fieldErrors,
      );
    }
    if (status === 404) {
      return new NotFoundError(message ?? 'La solicitud buscada no existe o fue eliminada.');
    }
    if (status === 409) {
      return new ConflictError(message ?? 'Conflicto de actualización. Recarga e intenta de nuevo.');
    }
    if (status >= 500) {
      return new ServerError(
        message ??
          'No pudimos completar la operación en este momento. Inténtalo nuevamente en unos instantes.',
        status,
      );
    }
    return new AppError({
      code: 'UNKNOWN_ERROR',
      message: message ?? 'No pudimos completar tu solicitud. Inténtalo de nuevo.',
      statusCode: status,
    });
  }
}
