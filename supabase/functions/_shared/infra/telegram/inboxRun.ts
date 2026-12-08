/**
 * @file infra/telegram/inboxRun.ts
 * @role Kontekst przebiegu jednego rekordu inboxu: stałe klucze kroków, dzięki którym ponowienie nie dubluje zapisów.
 * @layer infra
 */
import { AsyncLocalStorage } from "node:async_hooks";

type InboxRun = { id: string; attempt: number };
const runs = new AsyncLocalStorage<InboxRun>();

export function withInboxRun<T>(run: InboxRun, fn: () => Promise<T>): Promise<T> {
  return runs.run(run, fn);
}

export function isInboxRetry(): boolean {
  return (runs.getStore()?.attempt ?? 1) > 1;
}

/** `tg:<inbox_id>:<krok>` albo null poza przebiegiem inboxu. */
export function inboxStepKey(step: string): string | null {
  const run = runs.getStore();
  return run ? `tg:${run.id}:${step}` : null;
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

/** Klucz wyliczony z treści: identyczna odpowiedź ponowiona w tym samym rekordzie wyjdzie raz. */
export async function inboxContentKey(content: unknown): Promise<string | null> {
  if (!runs.getStore()) return null;
  return inboxStepKey(toHex((await sha256(JSON.stringify(content))).slice(0, 8)));
}

/** UUID wiersza: stały dla kroku rekordu inboxu (ponowienie trafia w ten sam wiersz), losowy poza przebiegiem. */
export async function inboxStepId(step: string): Promise<string> {
  const key = inboxStepKey(step);
  if (!key) return crypto.randomUUID();
  const bytes = (await sha256(key)).slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return toHex(bytes).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
