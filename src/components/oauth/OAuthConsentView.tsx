import { Plug } from 'lucide-react';
import type { OAuthConsentRequest } from '../../lib/oauthConsentApi';
import Button from '../ui/Button';
import { Card } from '../ui/Card';
import Spinner from '../ui/Spinner';

interface Props {
  request: OAuthConsentRequest | null;
  loading: boolean;
  error: string;
  deciding: 'approve' | 'deny' | null;
  onDecide: (approve: boolean) => void;
}

const ACCESS = [
  'Odczyt: sen i regeneracja, treningi, pomiary, suplementy, odżywianie, notatki, nawyki, cele, przeglądy, dziennik, kalendarz i finanse.',
  'Zapis: zadania, notatki, wpisy do dziennika, posiłki, nawyki, suplementy i pomiary ciała.',
];

function hostOf(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export default function OAuthConsentView({ request, loading, error, deciding, onDecide }: Props) {
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center px-4 py-8">
      <Card variant="surface" padding="p-5" className="space-y-4">
        <div className="flex items-center gap-2">
          <Plug size={18} aria-hidden />
          <h1 className="text-lg font-semibold">Połączenie z Sparky</h1>
        </div>
        {loading && <div className="flex justify-center py-6"><Spinner /></div>}
        {!loading && error && <p role="alert" className="text-sm text-text-secondary">{error}</p>}
        {!loading && request && (
          <>
            <p className="text-sm">
              <strong>{request.clientName}</strong> prosi o dostęp do Sparky przez MCP
              na koncie <strong>{request.email}</strong>.
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-text-secondary">
              {ACCESS.map((line) => <li key={line}>{line}</li>)}
            </ul>
            <p className="text-xs text-text-secondary">
              Po zgodzie wrócisz do <span className="font-mono">{hostOf(request.redirectUri)}</span>.
              Dostęp cofniesz w Ustawienia → MCP.
            </p>
            <div className="flex gap-2">
              <Button type="button" loading={deciding === 'approve'} disabled={Boolean(deciding)}
                onClick={() => onDecide(true)}>
                Zezwól
              </Button>
              <Button type="button" variant="outline" loading={deciding === 'deny'} disabled={Boolean(deciding)}
                onClick={() => onDecide(false)}>
                Odmów
              </Button>
            </div>
          </>
        )}
      </Card>
    </main>
  );
}
