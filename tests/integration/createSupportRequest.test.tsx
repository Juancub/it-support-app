import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { setMockNetworkConfig } from '@/infrastructure/mocks/mockConfig';
import { renderApp } from '../testUtils';

describe('CreateSupportRequestPage integration', () => {
  it('validates required fields and creates a new support request via MSW', async () => {
    const user = userEvent.setup();
    renderApp(['/requests/new']);

    // Submit empty form to trigger validation
    await user.click(screen.getByRole('button', { name: /Crear solicitud/i }));

    expect(
      await screen.findByText('El título debe tener al menos 5 caracteres.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Describe el problema con al menos 15 caracteres.'),
    ).toBeInTheDocument();

    // Fill valid values
    await user.type(
      screen.getByLabelText(/Título de la incidencia/i),
      'Error en sincronización de facturas electrónicas',
    );
    await user.type(screen.getByLabelText(/Cliente/i), 'Retail Nova Corp');
    await user.click(screen.getByRole('radio', { name: /Alta/i }));
    await user.type(
      screen.getByLabelText(/Descripción detallada/i),
      'El servicio de facturación devuelve timeout al enviar lotes mayores a 50 comprobantes.',
    );

    await user.click(screen.getByRole('button', { name: /Crear solicitud/i }));

    // Confirmation dialog summarizes entered data before creating
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Confirmar nueva solicitud')).toBeInTheDocument();
    expect(
      screen.getByText('Error en sincronización de facturas electrónicas'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirmar y crear/i }));

    // Navigates to the created request detail page
    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: 'Error en sincronización de facturas electrónicas',
        }),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Solicitud REQ-1017 creada/i)).toBeInTheDocument();
  });

  it('preserves user inputs when backend responds with HTTP 500', async () => {
    const user = userEvent.setup();
    setMockNetworkConfig({ delayMs: 0, forcedError: 500, errorScope: 'mutations' });

    renderApp(['/requests/new']);

    const titleInput = screen.getByLabelText(/Título de la incidencia/i);
    await user.type(titleInput, 'Fallo al conectar base de datos de reportes');
    await user.type(screen.getByLabelText(/Cliente/i), 'Fintech Pulse');
    await user.type(
      screen.getByLabelText(/Descripción detallada/i),
      'Error de conexión intermitente en réplica de lectura durante generación de reportes.',
    );

    await user.click(screen.getByRole('button', { name: /Crear solicitud/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirmar y crear/i }));

    expect(await screen.findByText('No pudimos enviar la solicitud')).toBeInTheDocument();
    expect(titleInput).toHaveValue('Fallo al conectar base de datos de reportes');
  });
});
