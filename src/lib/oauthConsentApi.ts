import { supabase } from './supabase';

export interface OAuthConsentRequest {
  kind: 'consent';
  authorizationId: string;
  clientName: string;
  clientUri: string | null;
  redirectUri: string;
  scopes: string[];
  email: string;
}

export type OAuthConsentState = OAuthConsentRequest | { kind: 'redirect'; redirectUrl: string };

/** Reads a pending Supabase OAuth authorization (e.g. claude.ai connecting Sparky MCP). */
export async function getOAuthConsent(authorizationId: string): Promise<OAuthConsentState> {
  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
  if (error || !data) throw new Error(error?.message ?? 'Nie znaleziono prośby o dostęp.');
  if (!('authorization_id' in data)) return { kind: 'redirect', redirectUrl: data.redirect_url };
  return {
    kind: 'consent',
    authorizationId: data.authorization_id,
    clientName: data.client.name || 'Nieznana aplikacja',
    clientUri: data.client.uri || null,
    redirectUri: data.redirect_uri,
    scopes: data.scope.split(' ').filter(Boolean),
    email: data.user.email,
  };
}

/** Approves or denies the request and returns the URL that hands the answer back to the client. */
export async function decideOAuthConsent(authorizationId: string, approve: boolean): Promise<string> {
  const options = { skipBrowserRedirect: true };
  const { data, error } = approve
    ? await supabase.auth.oauth.approveAuthorization(authorizationId, options)
    : await supabase.auth.oauth.denyAuthorization(authorizationId, options);
  if (error || !data) throw new Error(error?.message ?? 'Nie udało się zapisać decyzji.');
  return data.redirect_url;
}

export interface OAuthGrantSummary {
  clientId: string;
  clientName: string;
  grantedAt: string;
}

/** Apps the owner has connected through OAuth (claude.ai, Claude Desktop). */
export async function listOAuthGrants(): Promise<OAuthGrantSummary[]> {
  const { data, error } = await supabase.auth.oauth.listGrants();
  if (error) throw new Error(error.message);
  return (data ?? []).map((grant) => ({
    clientId: grant.client.id,
    clientName: grant.client.name || 'Nieznana aplikacja',
    grantedAt: grant.granted_at,
  }));
}

export async function revokeOAuthGrant(clientId: string): Promise<void> {
  const { error } = await supabase.auth.oauth.revokeGrant({ clientId });
  if (error) throw new Error(error.message);
}
