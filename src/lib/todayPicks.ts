import { shiftDateStr } from './date';

/** Reguły ekranu „Dziś”: co uznać za zaległe i kiedy zgasić telefon. */
interface PickTodo { id: string; title: string; status: string; due_date: string | null }
/** Zadanie wisi na tyle długo, że warto o nim zdecydować, a nie tylko je widzieć. */
const DECIDE_AFTER_DAYS = 3;
const MAX_DECISIONS = 2;

export function overdueNeedingDecision<T extends PickTodo>(todos: T[], today: string): T[] {
  const limit = shiftDateStr(today, -DECIDE_AFTER_DAYS);
  return todos
    .filter((todo) => todo.status === 'open' && todo.due_date !== null && todo.due_date < limit)
    .sort((a, b) => a.due_date!.localeCompare(b.due_date!))
    .slice(0, MAX_DECISIONS);
}

export function formatSleepHours(hours: number): string {
  const minutes = Math.round(hours * 60);
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}

/** O której zgasić telefon: 7,5 godziny snu i 1,5 godziny zapasu przed pierwszym spotkaniem, nie później niż o 23:00. */
export function bedtimeBefore(firstStart: string): string {
  const [hour, minute] = firstStart.split(':').map(Number);
  const total = hour * 60 + minute - 9 * 60;
  const latest = 23 * 60;
  const bed = total >= 0 ? latest : Math.min(latest, total + 24 * 60);
  return `${Math.floor(bed / 60)}:${String(bed % 60).padStart(2, '0')}`;
}
