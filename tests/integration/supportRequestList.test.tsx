import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { setMockNetworkConfig } from '@/infrastructure/mocks/mockConfig';
import { renderApp } from '../testUtils';

describe('SupportRequestListPage integration', () => {
  it('loads seeded requests from MSW and filters by priority and search', async () => {
    const user = userEvent.setup();
    renderApp(['/']);

    const table = await screen.findByRole('table');
    expect(
      within(table).getByText('Caída intermitente en pasarela de pagos API v2'),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filtrar por prioridad'), 'critical');

    await waitFor(() => {
      const currentTable = screen.getByRole('table');
      expect(within(currentTable).getByText('REQ-1001')).toBeInTheDocument();
      expect(
        within(currentTable).queryByText(/Fallo al exportar reportes mensuales/),
      ).not.toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText('Buscar por título, descripción, cliente o código');
    await user.type(searchInput, 'Clínica');

    await waitFor(() => {
      const currentTable = screen.getByRole('table');
      expect(
        within(currentTable).getByText('Certificado TLS próximo a vencer en portal de pacientes'),
      ).toBeInTheDocument();
      expect(
        within(currentTable).queryByText('Caída intermitente en pasarela de pagos API v2'),
      ).not.toBeInTheDocument();
    });
  });

  it('shows empty state when no results match and restores list on reset', async () => {
    const user = userEvent.setup();
    renderApp(['/']);

    await screen.findByRole('table');

    const searchInput = screen.getByLabelText('Buscar por título, descripción, cliente o código');
    await user.type(searchInput, 'zzz-no-match');

    expect(
      await screen.findByText('No encontramos solicitudes con esos criterios'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Limpiar filtros/i }));

    const restoredTable = await screen.findByRole('table');
    expect(
      within(restoredTable).getByText('Caída intermitente en pasarela de pagos API v2'),
    ).toBeInTheDocument();
  });

  it('displays error state on HTTP 500 and recovers on retry', async () => {
    const user = userEvent.setup();
    setMockNetworkConfig({ delayMs: 0, forcedError: 500, errorScope: 'reads' });

    renderApp(['/']);

    expect(await screen.findByText('Error al consultar las solicitudes')).toBeInTheDocument();

    act(() => {
      setMockNetworkConfig({ forcedError: null });
    });
    await user.click(screen.getByRole('button', { name: /Reintentar/i }));

    const table = await screen.findByRole('table');
    expect(
      within(table).getByText('Caída intermitente en pasarela de pagos API v2'),
    ).toBeInTheDocument();
  });
});
