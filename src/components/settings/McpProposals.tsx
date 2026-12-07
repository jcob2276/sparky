import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { decideMcpProposal, listMcpProposals, type McpDecision, type McpProposal } from '../../lib/sparkyMcpApi';
import { todoKeys, userSettingsKeys } from '../../lib/queryKeys';
import { confirmDialog, notify } from '../../lib/notify';
import Button from '../ui/Button';

export default function McpProposals({ userId }: { userId: string }) {
  const cache = useQueryClient();
  const key = userSettingsKeys.mcpProposals(userId);
  const proposals = useQuery({ queryKey: key, queryFn: listMcpProposals, retry: false, refetchInterval: 30_000 });
  const decide = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: McpDecision }) => decideMcpProposal(id, decision),
    onSuccess: async (_result, { decision }) => {
      notify(decision === 'approved' ? 'Zadanie zostało dodane.' : 'Propozycja została odrzucona.', 'success');
      await Promise.all([
        cache.invalidateQueries({ queryKey: key }),
        cache.invalidateQueries({ queryKey: todoKeys.all }),
      ]);
    },
    onError: async (error) => {
      notify(error.message, 'error');
      await cache.invalidateQueries({ queryKey: key });
    },
  });

  async function approve(proposal: McpProposal) {
    if (await confirmDialog(`Dodać zadanie „${proposal.title}”?`)) {
      decide.mutate({ id: proposal.id, decision: 'approved' });
    }
  }

  return (
    <section aria-label="Propozycje MCP" className="space-y-2 border-t border-border-custom pt-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Propozycje zadań</h3>
        <Button type="button" variant="outline" loading={proposals.isFetching}
          onClick={() => { void proposals.refetch(); }}>Odśwież</Button>
      </div>
      {proposals.isError && <p role="status" className="text-sm text-text-muted">Nie udało się pobrać propozycji.</p>}
      {proposals.data?.length === 0 && <p className="text-sm text-text-muted">Brak propozycji oczekujących na decyzję.</p>}
      {proposals.data?.map((proposal) => (
        <div key={proposal.id} className="space-y-2 rounded-lg bg-surface-2 p-3">
          <p className="break-words text-sm font-medium">{proposal.title}</p>
          {proposal.due_date && <p className="text-xs text-text-secondary">Termin {proposal.due_date}</p>}
          {proposal.notes && <p className="whitespace-pre-wrap break-words text-sm text-text-secondary">{proposal.notes}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="primary" disabled={decide.isPending}
              onClick={() => { void approve(proposal); }}>Dodaj zadanie</Button>
            <Button type="button" variant="outline" disabled={decide.isPending}
              onClick={() => decide.mutate({ id: proposal.id, decision: 'denied' })}>Odrzuć</Button>
          </div>
        </div>
      ))}
    </section>
  );
}
