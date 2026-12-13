import { getWeekStartWarsaw } from '../date';
import { upsertCloserDailyLog } from './closerApi';
import { fetchCloserDay } from './closerDayApi';

export type CountField = 'sales_calls' | 'appointments';

let queue: Promise<unknown> = Promise.resolve();

/**
 * Dodaje (lub cofa) jedną sztukę w liczbach dnia. Zapisuje tylko zmieniane pole i nie ustawia
 * `numbers_entered_at`. Kolejka pilnuje, żeby dwa szybkie dotknięcia nie nadpisały się nawzajem.
 */
export function incrementCloserDay(userId: string, date: string, field: CountField, delta: 1 | -1): Promise<void> {
  const run = queue.then(async () => {
    const existing = await fetchCloserDay(userId, date);
    const next = Math.max(0, (existing?.[field] ?? 0) + delta);
    await upsertCloserDailyLog(userId, getWeekStartWarsaw(date), { date, [field]: next });
  });
  queue = run.catch(() => undefined);
  return run;
}
