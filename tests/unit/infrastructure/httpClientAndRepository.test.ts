import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { HttpClient } from '@/infrastructure/http/HttpClient';
import { server } from '@/infrastructure/mocks/server';
import { HttpSupportRequestRepository } from '@/infrastructure/repositories/HttpSupportRequestRepository';
import {
  AbortedError,
  NotFoundError,
  ServerError,
  ValidationError,
} from '@/shared/errors/AppError';

describe('HttpClient and HttpSupportRequestRepository', () => {
  const client = new HttpClient('/api');
  const repository = new HttpSupportRequestRepository(client);

  it('maps HTTP 400 with fieldErrors to ValidationError', async () => {
    server.use(
      http.post('/api/support-requests', () =>
        HttpResponse.json(
          { message: 'Datos inválidos', fieldErrors: { title: 'Título duplicado' } },
          { status: 400 },
        ),
      ),
    );

    try {
      await repository.create({
        title: 'Prueba válida',
        description: 'Descripción suficientemente larga para pasar esquema',
        customer: 'Cliente Test',
        priority: 'medium',
      });
      expect.unreachable('Expected ValidationError');
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).fieldErrors).toEqual({ title: 'Título duplicado' });
    }
  });

  it('maps HTTP 404 to NotFoundError and HTTP 500 to ServerError', async () => {
    await expect(repository.getById('REQ-INEXISTENTE')).rejects.toThrow(NotFoundError);

    server.use(
      http.get('/api/support-requests/REQ-1001', () =>
        HttpResponse.json({ message: 'Fallo interno' }, { status: 500 }),
      ),
    );
    await expect(repository.getById('REQ-1001')).rejects.toThrow(ServerError);
  });

  it('maps cancelled requests to AbortedError', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(repository.getById('REQ-1001', controller.signal)).rejects.toThrow(AbortedError);
  });

  it('transforms null assignedTo from API DTO to undefined in domain entity', async () => {
    server.use(
      http.get('/api/support-requests/REQ-NULL', () =>
        HttpResponse.json({
          id: 'REQ-NULL',
          title: 'Sin asignar',
          description: 'Descripción del caso de prueba para transformación DTO.',
          customer: 'Cliente DTO',
          priority: 'low',
          status: 'open',
          assignedTo: null,
          createdAt: '2026-12-10T10:00:00.000Z',
          updatedAt: '2026-12-10T10:00:00.000Z',
        }),
      ),
    );

    const entity = await repository.getById('REQ-NULL');
    expect(entity.assignedTo).toBeUndefined();
  });
});
