import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import type { EdgeFunctionResponses } from './edgeTypes';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export function getEdgeFunctionUrl(functionName: string): string {
  return `${String(supabaseUrl ?? '').replace(/\/$/, '')}/functions/v1/${functionName}`;
}

const resilientFetch: typeof fetch = async (input, init) => {
  try {
    return await fetch(input, init);
  } catch (err) {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : (input as Request)?.url ?? '';
    // Gracefully handle unhandled network fetch failures on auth token refresh (offline, wake-from-sleep, adblockers)
    if (urlStr.includes('/auth/v1/token') && (err instanceof TypeError || (typeof navigator !== 'undefined' && !navigator.onLine))) {
      return new Response(
        JSON.stringify({ error: 'network_unavailable', message: 'Network request failed or device is offline' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }
    throw err;
  }
};

export const supabase = createClient<Database>(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      // Custom lock prevents navigator.locks deadlock on Chrome during Vite HMR / reload
      lock: async (_name, _acquireTimeout, fn) => await fn(),
    },
    global: {
      fetch: resilientFetch,
    },
  }
);

/**
 * Invoke a Supabase Edge Function with type-safe responses.
 *
 * Register the function name in `EdgeFunctionResponses` (src/lib/edgeTypes.ts)
 * to get compile-time response checking. Unregistered names return
 * `Record<string, unknown>` — add the name to the registry instead of using `<any>`.
 */
type EdgeBody = string | Record<string, unknown> | File | Blob | ArrayBuffer | FormData | ReadableStream<Uint8Array> | undefined;

export async function invokeEdge<K extends keyof EdgeFunctionResponses>(
  functionName: K,
  options?: {
    body?: EdgeBody;
    method?: 'POST' | 'GET' | 'PUT' | 'DELETE';
    headers?: Record<string, string>;
    signal?: AbortSignal;
    query?: Record<string, string>;
  }
): Promise<EdgeFunctionResponses[K]>;
export async function invokeEdge(
  functionName: string,
  options?: {
    body?: EdgeBody;
    method?: 'POST' | 'GET' | 'PUT' | 'DELETE';
    headers?: Record<string, string>;
    signal?: AbortSignal;
    query?: Record<string, string>;
  }
): Promise<Record<string, unknown>>;
export async function invokeEdge(
  functionName: string,
  options?: {
    body?: EdgeBody;
    method?: 'POST' | 'GET' | 'PUT' | 'DELETE';
    headers?: Record<string, string>;
    signal?: AbortSignal;
    query?: Record<string, string>;
  }
): Promise<Record<string, unknown>> {
  const queryString = options?.query ? new URLSearchParams(options.query).toString() : '';
  const targetName = queryString ? `${functionName}?${queryString}` : functionName;
  const { data, error } = await supabase.functions.invoke(targetName, {
    body: options?.body,
    method: options?.method || 'POST',
    headers: options?.headers,
    signal: options?.signal,
  });

  if (error) {
    let detail = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') {
        const errJson = await ctx.json();
        if (errJson && typeof errJson === 'object') {
          detail = (errJson as { error?: string; message?: string }).error || (errJson as { error?: string; message?: string }).message || detail;
        }
      } else if (ctx && typeof ctx.text === 'function') {
        const errText = await ctx.text();
        if (errText) detail = errText;
      }
    } catch {
      /* fallback to default error.message */
    }
    throw new Error(detail || `Edge function ${functionName} failed`);
  }
  return data as Record<string, unknown>;
}
