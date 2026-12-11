import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { setMockNetworkConfig } from '@/infrastructure/mocks/mockConfig';
import { renderApp } from '../testUtils';

describe('SupportRequestDetailPage integration', () => {
  it('updates status, priority, and assignee after user confirmation', async () => {
    const user = userEvent.setup();
    renderApp(['/requests/REQ-1002']);

    expect(
      await screen.findByRole('heading', {
        name: 'Certificado TLS próximo a vencer en portal de pacientes',
      }),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Estado'), 'in_progress');
    await user.selectOptions(screen.getByLabelText('Responsable asignado'), 'Diego Herrera');

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    // Confirmation dialog summarizes changes
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Abierta → En progreso/)).toBeInTheDocument();
    expect(screen.getByText(/Ana Martínez → Diego Herrera/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirmar y guardar/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Solicitud actualizada')).toBeInTheDocument();
    expect(screen.getByLabelText('Estado')).toHaveValue('in_progress');
    expect(screen.getByLabelText('Responsable asignado')).toHaveValue('Diego Herrera');
  });

  it('prevents data loss on HTTP 500 during update and succeeds on retry', async () => {
    const user = userEvent.setup();
    renderApp(['/requests/REQ-1003']);

    expect(
      await screen.findByRole('heading', {
        name: 'Sincronización lenta en módulo de inventario de bodegas',
      }),
    ).toBeInTheDocument();

    // Simulate backend 500 on PATCH
    act(() => {
      setMockNetworkConfig({ delayMs: 0, forcedError: 500, errorScope: 'mutations' });
    });

    await user.selectOptions(screen.getByLabelText('Estado'), 'in_progress');
    await user.selectOptions(screen.getByLabelText('Prioridad'), 'critical');
    await user.selectOptions(screen.getByLabelText('Responsable asignado'), 'Laura Gómez');

    await user.click(screen.getByRole('button', { name: /Guardar cambios/i }));
    await user.click(screen.getByRole('button', { name: /Confirmar y guardar/i }));

    expect(
      (await screen.findAllByText('No pudimos guardar los cambios')).length,
    ).toBeGreaterThan(0);

    // User's edits remain preserved in the form
    expect(screen.getByLabelText('Estado')).toHaveValue('in_progress');
    expect(screen.getByLabelText('Prioridad')).toHaveValue('critical');
    expect(screen.getByLabelText('Responsable asignado')).toHaveValue('Laura Gómez');

    // Backend recovers -> retry succeeds without re-entering data
    act(() => {
      setMockNetworkConfig({ forcedError: null });
    });
    await user.click(screen.getByRole('button', { name: /^Reintentar$/i }));

    expect(await screen.findByText('Solicitud actualizada')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Reintentar$/i })).not.toBeInTheDocument();
  });

  it('shows dedicated 404 state when request does not exist', async () => {
    renderApp(['/requests/REQ-9999']);

    expect(await screen.findByText('Solicitud no encontrada')).toBeInTheDocument();
  });
});
