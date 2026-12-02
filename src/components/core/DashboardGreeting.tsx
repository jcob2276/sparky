import { TIMEZONE } from '../../lib/date';

function warsawHour(now: Date): number {
  const h = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: TIMEZONE }).format(now);
  return Number(h) % 24;
}

function greetingFor(now: Date): string {
  const h = warsawHour(now);
  if (h >= 5 && h < 12) return 'Dzień dobry, Jakub';
  if (h >= 12 && h < 18) return 'Miłego popołudnia';
  if (h >= 18 && h < 23) return 'Dobry wieczór, Jakub';
  return 'Spokojnej nocy';
}

/** Powitanie nad stosem „Dziś” — jedyny duży tekst ekranu, reszta ma niższą hierarchię. */
export function DashboardGreeting() {
  const now = new Date();
  return (
    <div className="px-1 pt-1 pb-1">
      <h2 className="font-display text-2xl font-black tracking-tight text-text-primary md:text-4xl">
        {greetingFor(now)}
      </h2>
    </div>
  );
}
