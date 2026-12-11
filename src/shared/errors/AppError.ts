export type AppErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR'
  | 'ABORTED'
  | 'UNKNOWN_ERROR';

export type FieldErrors = Record<string, string>;

export interface AppErrorOptions {
  code: AppErrorCode;
  message: string;
  statusCode?: number;
  fieldErrors?: FieldErrors;
  cause?: unknown;
}

export class AppError extends Error {
  public readonly code: AppErrorCode;
  public readonly statusCode?: number;
  public readonly fieldErrors?: FieldErrors;

  constructor(options: AppErrorOptions) {
    super(options.message, { cause: options.cause });
    this.name = 'AppError';
    this.code = options.code;
    this.statusCode = options.statusCode;
    this.fieldErrors = options.fieldErrors;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, fieldErrors?: FieldErrors, cause?: unknown) {
    super({
      code: 'VALIDATION_ERROR',
      message,
      statusCode: 400,
      fieldErrors,
      cause,
    });
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'No encontramos la información solicitada.', cause?: unknown) {
    super({
      code: 'NOT_FOUND',
      message,
      statusCode: 404,
      cause,
    });
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflicto al actualizar el recurso.', cause?: unknown) {
    super({
      code: 'CONFLICT',
      message,
      statusCode: 409,
      cause,
    });
    this.name = 'ConflictError';
  }
}

export class NetworkError extends AppError {
  constructor(
    message = 'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.',
    cause?: unknown,
  ) {
    super({
      code: 'NETWORK_ERROR',
      message,
      cause,
    });
    this.name = 'NetworkError';
  }
}

export class ServerError extends AppError {
  constructor(
    message = 'No pudimos completar tu solicitud en este momento. Inténtalo nuevamente en unos momentos.',
    statusCode = 500,
    cause?: unknown,
  ) {
    super({
      code: 'SERVER_ERROR',
      message,
      statusCode,
      cause,
    });
    this.name = 'ServerError';
  }
}

export class AbortedError extends AppError {
  constructor(cause?: unknown) {
    super({
      code: 'ABORTED',
      message: 'Solicitud cancelada.',
      cause,
    });
    this.name = 'AbortedError';
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function getUserFriendlyErrorMessage(error: unknown): string {
  if (isAppError(error)) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return 'Ocurrió un error inesperado. Por favor, inténtalo de nuevo.';
}
