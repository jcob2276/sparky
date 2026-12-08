import { useState } from 'react';
import { Plug } from 'lucide-react';
import { listSparkyMcpTools, sparkyMcpUrl } from '../../lib/sparkyMcpApi';
import { notify } from '../../lib/notify';
import Button from '../ui/Button';
import SettingsSection from './SettingsSection';

import McpAccessTokens from './McpAccessTokens';
import McpOAuthGrants from './McpOAuthGrants';
import McpProposals from './McpProposals';

export default function McpSettingsCard({ userId }: { userId: string }) {
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState('');

  async function checkConnection() {
    setChecking(true);
    setStatus('');
    try {
      const tools = await listSparkyMcpTools();
      setStatus(`Dostępne narzędzia: ${tools.join(', ')}.`);
    } catch {
      setStatus('Nie udało się połączyć z MCP przy użyciu bieżącej sesji.');
    } finally {
      setChecking(false);
    }
  }

  async function copyEndpoint() {
    try {
      await navigator.clipboard.writeText(sparkyMcpUrl);
      notify('Skopiowano adres MCP.', 'success');
    } catch {
      notify('Skopiuj adres MCP bezpośrednio z karty.', 'error');
    }
  }

  return (
    <SettingsSection icon={<Plug size={16} />} title="MCP Sparky"
      description="Połącz klienta MCP przez Streamable HTTP. claude.ai i Claude Desktop logują się przez OAuth; inni klienci używają tokenu MCP w nagłówku Authorization.">
      <code className="block break-all text-xs text-text-secondary">{sparkyMcpUrl}</code>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => { void copyEndpoint(); }}>Kopiuj adres</Button>
        <Button type="button" variant="outline" loading={checking} onClick={() => { void checkConnection(); }}>
          Sprawdź połączenie
        </Button>
      </div>
      <p role="status" className="text-sm text-text-secondary empty:hidden">{status}</p>
      <McpOAuthGrants userId={userId} />
      <McpAccessTokens userId={userId} />
      <McpProposals userId={userId} />
    </SettingsSection>
  );
}
