import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import { confirmDialog } from '../../lib/notify';
import { decideMcpProposal, listMcpProposals } from '../../lib/sparkyMcpApi';
import McpProposals from './McpProposals';

vi.mock('../../lib/notify', () => ({ confirmDialog: vi.fn(), notify: vi.fn() }));
vi.mock('../../lib/sparkyMcpApi', () => ({ decideMcpProposal: vi.fn(), listMcpProposals: vi.fn() }));

it('shows the proposal and creates a task only after the owner confirms the shown title', async () => {
  const proposal = { id: 'mcp-1', title: 'Zaplanować konsultację', notes: 'Sprawdzić dostępność', due_date: '2026-12-10' };
  vi.mocked(listMcpProposals).mockResolvedValueOnce([proposal]).mockResolvedValue([]);
  vi.mocked(confirmDialog).mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  vi.mocked(decideMcpProposal).mockResolvedValue({ status: 'approved', task_id: 'task-1' });
  render(<QueryClientProvider client={new QueryClient()}><McpProposals userId="owner" /></QueryClientProvider>);
  expect(await screen.findByText(proposal.title)).toBeInTheDocument();
  expect(screen.getByText(proposal.notes)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Dodaj zadanie' }));
  await waitFor(() => expect(confirmDialog).toHaveBeenCalledWith('Dodać zadanie „Zaplanować konsultację”?'));
  expect(decideMcpProposal).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Dodaj zadanie' }));
  await waitFor(() => expect(decideMcpProposal).toHaveBeenCalledWith(proposal.id, 'approved'));
  expect(await screen.findByText('Brak propozycji oczekujących na decyzję.')).toBeInTheDocument();
});
