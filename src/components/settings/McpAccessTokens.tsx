import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatShortDateWarsaw } from '../../lib/date';
import { confirmDialog, notify } from '../../lib/notify';
import { userSettingsKeys } from '../../lib/queryKeys';
import { issueMcpAccessToken, listMcpAccessTokens, revokeMcpAccessToken, type McpAccessToken } from '../../lib/sparkyMcpApi';
import Button from '../ui/Button';
import { ControlInput } from '../ui/ControlPrimitives';

export default function McpAccessTokens({ userId }: { userId: string }) {
  const cache = useQueryClient();
  const key = userSettingsKeys.mcpTokens(userId);
  const tokens = useQuery({ queryKey: key, queryFn: listMcpAccessTokens, retry: false });
  const [label, setLabel] = useState('');
  const [issued, setIssued] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function create() {
    setBusy('create');
    setIssued(null);
    try {
      setIssued(await issueMcpAccessToken(label.trim()));
      setLabel('');
      await cache.invalidateQueries({ queryKey: key });
    } catch {
      notify('Nie udało się utworzyć tokenu MCP.', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function revoke(token: McpAccessToken) {
    if (!await confirmDialog(`Unieważnić token MCP „${token.label}”?`)) return;
    setBusy(token.id);
    try {
      await revokeMcpAccessToken(token.id);
      setIssued(null);
      await cache.invalidateQueries({ queryKey: key });
    } catch {
      notify('Nie udało się unieważnić tokenu.', 'error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-label="Tokeny MCP" className="space-y-2 border-t border-border-custom pt-3">
      <h3 className="text-sm font-semibold">Tokeny MCP</h3>
      <form className="flex flex-wrap gap-2" onSubmit={(event) => {
        event.preventDefault();
        if (label.trim() && !busy) void create();
      }}>
        <ControlInput aria-label="Nazwa tokenu" placeholder="Nazwa klienta" value={label}
          maxLength={80} onChange={(event) => setLabel(event.target.value)} />
        <Button type="submit" variant="outline" loading={busy === 'create'} disabled={!label.trim() || Boolean(busy)}>
          Utwórz token
        </Button>
      </form>
      {issued && (
        <div className="space-y-1">
          <p className="text-sm">Skopiuj token teraz. Zobaczysz go tylko raz. Wygasa po 30 dniach.</p>
          <code className="block select-all break-all text-xs">{issued}</code>
          <Button type="button" variant="outline" onClick={() => setIssued(null)}>Ukryj token</Button>
        </div>
      )}
      {tokens.isError && <p role="status" className="text-sm text-text-muted">Nie udało się pobrać tokenów.</p>}
      {tokens.data?.map((token) => (
        <div key={token.id} className="flex items-center justify-between gap-2">
          <p className="min-w-0 break-words text-sm">{token.label} · wygasa {formatShortDateWarsaw(token.expires_at)}</p>
          <Button type="button" variant="outline" loading={busy === token.id} disabled={Boolean(busy)}
            onClick={() => { void revoke(token); }}>Unieważnij</Button>
        </div>
      ))}
    </section>
  );
}
