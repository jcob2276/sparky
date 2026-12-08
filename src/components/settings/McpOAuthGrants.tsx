import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatShortDateWarsaw } from '../../lib/date';
import { confirmDialog, notify } from '../../lib/notify';
import { listOAuthGrants, revokeOAuthGrant, type OAuthGrantSummary } from '../../lib/oauthConsentApi';
import { userSettingsKeys } from '../../lib/queryKeys';
import Button from '../ui/Button';

export default function McpOAuthGrants({ userId }: { userId: string }) {
  const cache = useQueryClient();
  const key = userSettingsKeys.mcpGrants(userId);
  const grants = useQuery({ queryKey: key, queryFn: listOAuthGrants, retry: false });
  const [busy, setBusy] = useState<string | null>(null);

  async function revoke(grant: OAuthGrantSummary) {
    if (!await confirmDialog(`Odłączyć „${grant.clientName}” od Sparky?`)) return;
    setBusy(grant.clientId);
    try {
      await revokeOAuthGrant(grant.clientId);
      await cache.invalidateQueries({ queryKey: key });
    } catch {
      notify('Nie udało się odłączyć aplikacji.', 'error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-label="Połączone aplikacje" className="space-y-2 border-t border-border-custom pt-3">
      <h3 className="text-sm font-semibold">Połączone aplikacje</h3>
      <p className="text-xs text-text-secondary">
        claude.ai i Claude Desktop łączą się przez OAuth: dodaj adres MCP jako własny konektor i zatwierdź dostęp.
      </p>
      {grants.isError && <p role="status" className="text-sm text-text-muted">Nie udało się pobrać połączeń OAuth.</p>}
      {grants.data?.length === 0 && <p className="text-sm text-text-muted">Brak połączonych aplikacji.</p>}
      {grants.data?.map((grant) => (
        <div key={grant.clientId} className="flex items-center justify-between gap-2">
          <p className="min-w-0 break-words text-sm">
            {grant.clientName} · od {formatShortDateWarsaw(grant.grantedAt)}
          </p>
          <Button type="button" variant="outline" loading={busy === grant.clientId} disabled={Boolean(busy)}
            onClick={() => { void revoke(grant); }}>Odłącz</Button>
        </div>
      ))}
    </section>
  );
}
