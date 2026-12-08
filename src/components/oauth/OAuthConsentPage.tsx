import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { decideOAuthConsent, getOAuthConsent } from '../../lib/oauthConsentApi';
import OAuthConsentView from './OAuthConsentView';

/** Supabase OAuth authorization path: the owner approves an MCP client such as claude.ai. */
export default function OAuthConsentPage() {
  const [params] = useSearchParams();
  const authorizationId = params.get('authorization_id') ?? '';
  const [deciding, setDeciding] = useState<'approve' | 'deny' | null>(null);
  const [decisionError, setDecisionError] = useState('');
  const consent = useQuery({
    queryKey: ['oauth-consent', authorizationId],
    queryFn: () => getOAuthConsent(authorizationId),
    enabled: Boolean(authorizationId),
    retry: false,
    staleTime: Infinity,
  });

  const redirectUrl = consent.data?.kind === 'redirect' ? consent.data.redirectUrl : null;
  useEffect(() => {
    if (redirectUrl) window.location.assign(redirectUrl);
  }, [redirectUrl]);

  async function decide(approve: boolean) {
    setDeciding(approve ? 'approve' : 'deny');
    setDecisionError('');
    try {
      window.location.assign(await decideOAuthConsent(authorizationId, approve));
    } catch {
      setDecisionError('Nie udało się zapisać decyzji. Rozpocznij łączenie ponownie w kliencie.');
      setDeciding(null);
    }
  }

  const error = !authorizationId
    ? 'Brak identyfikatora prośby o dostęp.'
    : consent.isError
      ? 'Ta prośba o dostęp wygasła albo jest nieprawidłowa. Rozpocznij łączenie ponownie w kliencie.'
      : decisionError;

  return (
    <OAuthConsentView
      request={consent.data?.kind === 'consent' ? consent.data : null}
      loading={consent.isPending && Boolean(authorizationId) || Boolean(redirectUrl)}
      error={error}
      deciding={deciding}
      onDecide={(approve) => { void decide(approve); }}
    />
  );
}
