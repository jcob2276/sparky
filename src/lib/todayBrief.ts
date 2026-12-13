import { TIMEZONE } from './date';

/** Odprawa na „Dziś”: jedno–dwa zdania o tym, co teraz. Zwykłe reguły, bez AI. */
export interface BriefEvent { summary: string; start_time: string; end_time: string }
export interface BriefTask {
  id: string; title: string; status: string; is_important: boolean;
  due_date: string | null; scheduled_time: string | null;
}
export interface BriefInput {
  nowMs: number;
  today: string;
  events: BriefEvent[];
  tomorrowEvents: BriefEvent[];
  tasks: BriefTask[];
  wins: { title: string; done: boolean | null }[];
  sleep: { sleep_score: number | null; readiness_score: number | null } | null;
}

const DAY_LONG_MS = 20 * 3_600_000;

const clock = (ms: number) => new Date(ms).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit', timeZone: TIMEZONE });
const warsawHour = (ms: number) => Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: TIMEZONE }).format(ms)) % 24;
const short = (text: string, max = 42) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);
const events = (n: number) => (n === 1 ? 'wydarzenie' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'wydarzenia' : 'wydarzeń');

const timed = (list: BriefEvent[]) => list
  .map((e) => ({ name: short(e.summary || 'Wydarzenie', 36), start: Date.parse(e.start_time), end: Date.parse(e.end_time) }))
  .filter((e) => e.end - e.start < DAY_LONG_MS)
  .sort((a, b) => a.start - b.start);

/** Zaległe i dzisiejsze przed resztą, wśród nich najpierw ważne. */
function pickBriefTask<T extends BriefTask>(tasks: T[], today: string): T | null {
  const rank = (t: T) => {
    if (t.due_date && t.due_date <= today) return t.is_important ? -1 : 0;
    return t.due_date ? 2 : 3;
  };
  return tasks.filter((t) => t.status === 'open').sort((a, b) => rank(a) - rank(b))[0] ?? null;
}

export function buildTodayBrief({ nowMs, today, events: todays, tomorrowEvents, tasks, wins, sleep }: BriefInput) {
  const hour = warsawHour(nowMs);
  const list = timed(todays);
  const current = list.find((e) => e.start <= nowMs && e.end > nowMs);
  const next = list.find((e) => e.start > nowMs);
  const task = pickBriefTask(tasks, today);
  const due = Boolean(task?.due_date && task.due_date <= today);
  const name = task ? `„${short(task.title)}”` : '';
  const planned = wins.filter((w) => w.title.trim());
  const won = planned.filter((w) => w.done).length;
  const parts: string[] = [];
  let offerTask = false;

  if (current) {
    parts.push(`Trwa „${current.name}” do ${clock(current.end)}.`);
    if (task) parts.push(`Potem ${name}.`);
  } else if (next && next.start - nowMs <= 30 * 60_000) {
    parts.push(`Za ${Math.max(1, Math.round((next.start - nowMs) / 60_000))} min: „${next.name}”.`);
  } else if (hour < 5) {
    parts.push('Pora spać.');
    if (next) parts.push(`Start o ${clock(next.start)}: „${next.name}”.`);
  } else if (hour >= 20) {
    if (planned.length) parts.push(won === planned.length ? 'Dzień wygrany.' : `${won} z ${planned.length} zwycięstw.`);
    if (next) parts.push(`Jeszcze dziś ${clock(next.start)} „${next.name}”.`);
    const tomorrow = timed(tomorrowEvents);
    parts.push(tomorrow.length
      ? `Jutro start o ${clock(tomorrow[0].start)}, ${tomorrow.length} ${events(tomorrow.length)}.`
      : 'Jutro nic o konkretnej godzinie.');
    if (due) {
      parts.push(`${name} zrób dziś albo przełóż.`);
      offerTask = true;
    }
  } else {
    if (sleep && hour < 14 && ((sleep.sleep_score ?? 100) < 65 || (sleep.readiness_score ?? 100) < 70)) {
      const scores = [
        sleep.sleep_score != null && `sen ${sleep.sleep_score}`,
        sleep.readiness_score != null && `gotowość ${sleep.readiness_score}`,
      ].filter(Boolean).join(', ');
      parts.push(`Dziś lżej (${scores}).`);
    }
    if (next) {
      const hours = Math.floor((next.start - nowMs) / 3_600_000);
      parts.push(hours >= 1 ? `Do ${clock(next.start)} masz ${hours} h wolne.` : `O ${clock(next.start)} „${next.name}”.`);
    }
    if (task) {
      parts.push(task.due_date && task.due_date < today ? `Zaległe ${name}, zacznij od tego.`
        : due ? `Zacznij od ${name}.` : `Nic nie goni, możesz wziąć ${name}.`);
      offerTask = true;
    } else {
      parts.push('Zadania czyste.');
      if (won < planned.length) parts.push(`Do wygranego dnia brakuje ${planned.length - won} z ${planned.length}.`);
    }
  }

  return {
    text: parts.join(' '),
    task: offerTask ? task : null,
    // zadanie z godziną przekładamy w widoku zadania, bo sama data zostawiłaby starą godzinę
    canPostpone: offerTask && due && !task?.scheduled_time,
  };
}
