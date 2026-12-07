import { useState } from 'react';
import { Plug } from 'lucide-react';
import { invokeEdge } from '../../lib/supabase';
import { notify } from '../../lib/notify';
import Button from '../ui/Button';
import SettingsSection from './SettingsSection';

const functionName = 'vanguard-mcp-server';
const endpoint = `${String(import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/$/, '')}/functions/v1/${functionName}`;

export default function McpSettingsCard() {
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState('');

  async function checkConnection() {
    setChecking(true);
    setStatus('');
    try {
      const response = await invokeEdge(functionName, {
        body: { jsonrpc: '2.0', id: 1, method: 'tools/list' },
        signal: AbortSignal.timeout(10_000),
      });
      const result = response.result as { tools?: { name: string }[] } | undefined;
      if (!Array.isArray(result?.tools)) throw new Error('Nie udało się odczytać narzędzi MCP.');
      setStatus(`Dostępne narzędzia: ${result.tools.map(({ name }) => name).join(', ')}.`);
    } catch {
      setStatus('Nie udało się połączyć z MCP przy użyciu bieżącej sesji.');
    } finally {
      setChecking(false);
    }
  }

  async function copyEndpoint() {
    try {
      await navigator.clipboard.writeText(endpoint);
      notify('Skopiowano adres MCP.', 'success');
    } catch {
      notify('Skopiuj adres MCP bezpośrednio z karty.', 'error');
    }
  }

  return (
    <SettingsSection icon={<Plug size={16} />} title="MCP Sparky"
      description="Połącz klienta MCP przez Streamable HTTP. Klient zewnętrzny używa tokenu MCP w nagłówku Authorization.">
      <code className="block break-all text-xs text-text-secondary">{endpoint}</code>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => { void copyEndpoint(); }}>Kopiuj adres</Button>
        <Button type="button" variant="outline" loading={checking} onClick={() => { void checkConnection(); }}>
          Sprawdź połączenie
        </Button>
      </div>
      <p role="status" className="text-sm text-text-secondary empty:hidden">{status}</p>
    </SettingsSection>
  );
}
