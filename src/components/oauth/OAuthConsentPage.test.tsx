import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { decideOAuthConsent, getOAuthConsent } from '../../lib/oauthConsentApi';
import OAuthConsentPage from './OAuthConsentPage';

vi.mock('../../lib/oauthConsentApi', () => ({ decideOAuthConsent: vi.fn(), getOAuthConsent: vi.fn() }));

const assign = vi.fn();
vi.stubGlobal('location', { ...window.location, assign });
afterEach(() => vi.clearAllMocks());

function renderAt(search: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[`/oauth/consent${search}`]}><OAuthConsentPage /></MemoryRouter>
    </QueryClientProvider>,
  );
}

it('shows the requesting client and returns to it only after the owner approves', async () => {
  vi.mocked(getOAuthConsent).mockResolvedValue({
    kind: 'consent', authorizationId: 'auth-1', clientName: 'Claude', clientUri: null,
    redirectUri: 'https://claude.ai/api/mcp/auth_callback', scopes: ['email'], email: 'owner@example.test',
  });
  vi.mocked(decideOAuthConsent).mockResolvedValue('https://claude.ai/api/mcp/auth_callback?code=x');
  renderAt('?authorization_id=auth-1');
  expect(await screen.findByText('Claude')).toBeInTheDocument();
  expect(screen.getByText('claude.ai')).toBeInTheDocument();
  expect(assign).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Zezwól' }));
  await waitFor(() => expect(assign).toHaveBeenCalledWith('https://claude.ai/api/mcp/auth_callback?code=x'));
  expect(decideOAuthConsent).toHaveBeenCalledWith('auth-1', true);
});

it('redirects at once when the client was already approved and explains a missing request', async () => {
  vi.mocked(getOAuthConsent).mockResolvedValue({ kind: 'redirect', redirectUrl: 'https://claude.ai/cb?code=y' });
  renderAt('?authorization_id=auth-2');
  await waitFor(() => expect(assign).toHaveBeenCalledWith('https://claude.ai/cb?code=y'));
});

it('explains a missing authorization id without calling Supabase', () => {
  renderAt('');
  expect(screen.getByRole('alert')).toHaveTextContent('Brak identyfikatora prośby o dostęp.');
  expect(getOAuthConsent).not.toHaveBeenCalled();
});
