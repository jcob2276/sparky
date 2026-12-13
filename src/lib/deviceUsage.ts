import type { Json } from './database.types';
import { supabase } from './supabase';

export type UsageDevice = 'iphone' | 'mac' | 'android';
export interface UsageApp {
  app: string;
  pkg: string;
  min: number;
}
export interface DeviceUsageRow {
  date: string;
  device: UsageDevice;
  total_minutes: number;
  apps: UsageApp[];
}

/** Kolejność = kolejność dopasowania. Słowa szukane w nazwie i identyfikatorze aplikacji. */
const GROUPS: Array<[string, string[]]> = [
  ['Praca', ['claude', 'anthropic', 'codex', 'chatgpt', 'openai', 'antigravity', 'cursor', 'terminal', 'xcode']],
  ['Komunikacja', ['whatsapp', 'messenger', 'phone', 'facetime', 'mail', 'mobilesms', 'signal', 'telegram', 'slack', 'discord']],
  ['Social', ['twitter', 'tweetie', 'instagram', 'facebook', 'tiktok', 'musically', 'reddit', 'snapchat', 'linkedin', 'threads']],
  ['Rozrywka', ['youtube', 'netflix', 'cda', 'spotify', 'twitch', 'disney', 'primevideo', 'chess', 'game']],
  ['Przeglądarka', ['chrome', 'safari', 'firefox', 'brave']],
  ['Narzędzia', ['maps', 'finder', 'systempreferences', 'preferences', 'system settings', 'settings', 'camera', 'photos', 'notes', 'calendar', 'controlcenter', 'control center', 'quicktime']],
];
const OTHER_GROUP = 'Inne';

export function appGroup({ app, pkg }: Pick<UsageApp, 'app' | 'pkg'>): string {
  const words = `${app} ${pkg}`.toLowerCase().split(/[^a-z0-9]+/);
  const text = words.join(' ');
  const match = GROUPS.find(([, keys]) => keys.some((key) => words.some((w) => w.startsWith(key)) || (key.includes(' ') && text.includes(key))));
  return match ? match[0] : OTHER_GROUP;
}

export interface UsageGroup {
  name: string;
  minutes: number;
  apps: string[];
}

/** Grupy z obu urządzeń razem, od największej; w każdej trzy najdłużej używane aplikacje. */
export function groupUsage(rows: DeviceUsageRow[]): UsageGroup[] {
  const byGroup = new Map<string, Map<string, number>>();
  for (const app of rows.flatMap((row) => row.apps)) {
    const name = appGroup(app);
    const apps = byGroup.get(name) ?? new Map<string, number>();
    apps.set(app.app, (apps.get(app.app) ?? 0) + app.min);
    byGroup.set(name, apps);
  }
  return [...byGroup]
    .map(([name, apps]) => {
      const sorted = [...apps].sort((a, b) => b[1] - a[1]);
      return { name, minutes: sorted.reduce((sum, [, min]) => sum + min, 0), apps: sorted.slice(0, 3).map(([app]) => app) };
    })
    .sort((a, b) => b.minutes - a.minutes);
}

/** Kolumna `apps` to JSON — bierzemy tylko pozycje o oczekiwanym kształcie. */
function toApps(raw: Json): UsageApp[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const { app, pkg, min } = item;
    return typeof app === 'string' && typeof min === 'number' ? [{ app, min, pkg: typeof pkg === 'string' ? pkg : '' }] : [];
  });
}

export async function fetchDeviceUsage(userId: string, since: string): Promise<DeviceUsageRow[]> {
  const { data, error } = await supabase
    .from('device_usage_daily')
    .select('date, device, total_minutes, apps')
    .eq('user_id', userId)
    .gte('date', since)
    .order('date');
  if (error) throw error;
  return (data ?? []).map((row) => ({ ...row, device: row.device as UsageDevice, apps: toApps(row.apps) }));
}
