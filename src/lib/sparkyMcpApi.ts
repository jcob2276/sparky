import { getEdgeFunctionUrl, invokeEdge } from './supabase';

const endpoint = 'vanguard-mcp-server';
export const sparkyMcpUrl = getEdgeFunctionUrl(endpoint);

export interface McpAccessToken {
  id: string;
  label: string;
  expires_at: string;
}

export interface McpProposal {
  id: string;
  title: string;
  notes: string | null;
  due_date: string | null;
}

export type McpDecision = 'approved' | 'denied';

export interface SparkyMcpResponses {
  'vanguard-mcp-server': { result?: { tools?: { name: string }[] } };
  'vanguard-mcp-server/tokens': { tokens?: McpAccessToken[]; token?: string; revoked?: boolean };
  'vanguard-mcp-server/proposals': { proposals?: McpProposal[]; status?: McpDecision; task_id?: string | null };
}

export async function listSparkyMcpTools() {
  const { result } = await invokeEdge(endpoint, {
    body: { jsonrpc: '2.0', id: 1, method: 'tools/list' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!Array.isArray(result?.tools)) throw new Error('Nie udało się odczytać narzędzi MCP.');
  return result.tools.map(({ name }) => name);
}

export async function listMcpAccessTokens() {
  const response = await invokeEdge('vanguard-mcp-server/tokens', { method: 'GET' });
  return response.tokens ?? [];
}

export async function issueMcpAccessToken(label: string) {
  const response = await invokeEdge('vanguard-mcp-server/tokens', { body: { label } });
  if (!response.token) throw new Error('Nie udało się utworzyć tokenu.');
  return response.token;
}

export async function revokeMcpAccessToken(id: string) {
  await invokeEdge('vanguard-mcp-server/tokens', { method: 'DELETE', body: { id } });
}

export async function listMcpProposals() {
  const response = await invokeEdge('vanguard-mcp-server/proposals', { method: 'GET' });
  return response.proposals ?? [];
}

export async function decideMcpProposal(id: string, decision: McpDecision) {
  const response = await invokeEdge('vanguard-mcp-server/proposals', { body: { id, decision } });
  if (response.status !== decision) throw new Error('Ta propozycja została już rozpatrzona.');
  return response;
}
