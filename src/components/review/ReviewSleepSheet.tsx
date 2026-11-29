import { useState } from 'react';
import { Pressable } from '../ui/ControlPrimitives';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ReviewDay, ReviewWeekSnapshot } from '../../lib/goal/reviewCycle.data';
import { weekdayShort } from '../../lib/goal/reviewWeekInsights';
import Sheet from '../ui/Sheet';

const avg = (nums: number[]) => (nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : null);
const avgInt = (nums: number[]) => (nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : null);

function avgTime(minutesList: number[]): string | null {
  if (!minutesList.length) return null;
  const mean = Math.round(minutesList.reduce((a, b) => a + b, 0) / minutesList.length);
  const norm = ((mean % 1440) + 1440) % 1440;
  return `${String(Math.floor(norm / 60)).padStart(2, '0')}:${String(norm % 60).padStart(2, '0')}`;
}

function deltaBadge(cur: number | null, prev: number | null, unit: string, higherIsBetter: boolean) {
  if (cur == null || prev == null) return null;
  const diff = Math.round((cur - prev) * 10) / 10;
  if (diff === 0) return <span className="text-2xs text-text-muted">bez zmian</span>;
  const good = higherIsBetter ? diff > 0 : diff < 0;
  const arrow = diff > 0 ? '↗' : '↘';
  const sign = diff > 0 ? '+' : '';
  return (
    <span className={`text-2xs font-semibold ${good ? 'text-success' : 'text-danger'}`}>
      {arrow} {sign}{diff}{unit}
    </span>
  );
}

/** Szuflada snu: Przyczyna (nocny ekran) → Regeneracja (HRV/RHR/Readiness WoW) → Dryf zaśnięcia. Fazy snu zwinięte na dole. */
export default function ReviewSleepSheet({
  open,
  onOpenChange,
  days,
  wow,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  days: ReviewDay[];
  wow?: { current: ReviewWeekSnapshot; previous: ReviewWeekSnapshot };
}) {
  const [phasesOpen, setPhasesOpen] = useState(false);

  // 1. Cena nocnego ekranu: nocny ekran > 15 min vs <= 15 min
  const withLate = days.filter((d) => d.lateNightMinutes != null);
  const lateNights = withLate.filter((d) => (d.lateNightMinutes ?? 0) > 15);
  const cleanNights = withLate.filter((d) => (d.lateNightMinutes ?? 0) <= 15);

  const summarizeGroup = (group: ReviewDay[]) => ({
    count: group.length,
    bed: avgTime(group.flatMap((d) => (d.bedtimeMinutes != null ? [d.bedtimeMinutes] : []))),
    sleep: avg(group.flatMap((d) => (d.sleepHours != null ? [d.sleepHours] : []))),
    score: avg(group.flatMap((d) => (d.score != null ? [d.score] : []))),
  });
  const lateStats = summarizeGroup(lateNights);
  const cleanStats = summarizeGroup(cleanNights);

  // 2. Regeneracja (HRV, RHR, Readiness)
  const cur = wow?.current;
  const prev = wow?.previous;
  const hrv = cur?.hrvAvg ?? avgInt(days.flatMap((d) => (d.hrvAvg != null ? [d.hrvAvg] : [])));
  const rhr = cur?.rhrAvg ?? avgInt(days.flatMap((d) => (d.rhrAvg != null ? [d.rhrAvg] : [])));
  const readiness = cur?.readinessAvg ?? avgInt(days.flatMap((d) => (d.readinessScore != null ? [d.readinessScore] : [])));

  // 3. Dryf zaśnięcia (po północy vs przed 23:00)
  const withBed = days.filter((d) => d.bedtimeMinutes != null);
  const afterMidnight = withBed.filter((d) => (d.bedtimeMinutes ?? 0) >= 24 * 60).length;
  const avgBed = avgTime(withBed.map((d) => d.bedtimeMinutes!));

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Sen: przyczyna i regeneracja" side="bottom" compact aboveFullscreen>
      <div className="space-y-4 pb-2">
        {/* Blok 1: Cena nocnego ekranu */}
        {lateNights.length > 0 && (
          <div className="space-y-2 rounded-xl border border-border-custom/60 bg-surface-2/40 p-3">
            <span className="block text-2xs font-bold text-text-primary">Cena nocnego ekranu (&gt;15 min w nocy)</span>
            <div className="grid grid-cols-2 gap-2 text-2xs">
              <div className="rounded-lg bg-danger/10 p-2">
                <span className="block font-bold text-danger">Z ekranem ({lateStats.count} dni)</span>
                <span className="mt-1 block text-text-primary">Zaśn.: <strong>{lateStats.bed ?? '—'}</strong></span>
                <span className="block text-text-primary">Sen: <strong>{lateStats.sleep != null ? `${lateStats.sleep} h` : '—'}</strong></span>
                <span className="block text-text-primary">Ocena dnia: <strong>{lateStats.score ?? '—'}</strong></span>
              </div>
              <div className="rounded-lg bg-success/10 p-2">
                <span className="block font-bold text-success">Bez ekranu ({cleanStats.count} dni)</span>
                <span className="mt-1 block text-text-primary">Zaśn.: <strong>{cleanStats.bed ?? '—'}</strong></span>
                <span className="block text-text-primary">Sen: <strong>{cleanStats.sleep != null ? `${cleanStats.sleep} h` : '—'}</strong></span>
                <span className="block text-text-primary">Ocena dnia: <strong>{cleanStats.score ?? '—'}</strong></span>
              </div>
            </div>
          </div>
        )}

        {/* Blok 2: Stan układu nerwowego (WoW) */}
        <div className="space-y-1.5">
          <span className="block text-2xs font-bold text-text-muted">Regeneracja układu nerwowego (vs zeszły tydz.)</span>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg bg-surface-2/60 p-2.5">
              <span className="block text-2xs text-text-muted">HRV</span>
              <span className="block text-sm font-bold tabular-nums text-text-primary">{hrv != null ? `${hrv} ms` : '—'}</span>
              {deltaBadge(hrv, prev?.hrvAvg ?? null, ' ms', true)}
            </div>
            <div className="rounded-lg bg-surface-2/60 p-2.5">
              <span className="block text-2xs text-text-muted">Tętno (RHR)</span>
              <span className="block text-sm font-bold tabular-nums text-text-primary">{rhr != null ? `${rhr} bpm` : '—'}</span>
              {deltaBadge(rhr, prev?.rhrAvg ?? null, ' bpm', false)}
            </div>
            <div className="rounded-lg bg-surface-2/60 p-2.5">
              <span className="block text-2xs text-text-muted">Readiness</span>
              <span className="block text-sm font-bold tabular-nums text-text-primary">{readiness ?? '—'}</span>
              {deltaBadge(readiness, prev?.readinessAvg ?? null, '', true)}
            </div>
          </div>
        </div>

        {/* Blok 3: Dryf godziny zaśnięcia */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-2xs">
            <span className="font-bold text-text-muted">Dryf zaśnięcia (cel 23:00)</span>
            <span className="font-semibold text-text-secondary">
              {afterMidnight}/{withBed.length} po 00:00 · śr. {avgBed ?? '—'}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const late = (d.bedtimeMinutes ?? 0) >= 24 * 60;
              const good = d.bedtimeMinutes != null && d.bedtimeMinutes <= 23 * 60;
              return (
                <div key={d.date} className="rounded-lg bg-surface-2/50 py-1.5 text-center text-2xs">
                  <span className="block text-text-muted">{weekdayShort(d.date)}</span>
                  <span className={`block font-bold tabular-nums ${late ? 'text-danger' : good ? 'text-success' : 'text-text-primary'}`}>
                    {d.bedtime ?? '—'}
                  </span>
                  <span className="block text-text-muted">{d.sleepHours != null ? `${d.sleepHours}h` : '—'}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Szczegóły faz snu zwinięte na dole */}
        <div className="border-t border-border-custom/40 pt-2">
          <Pressable
            type="button"
            onClick={() => setPhasesOpen((v) => !v)}
            className="flex w-full items-center justify-between text-2xs font-bold text-text-muted hover:text-text-primary"
          >
            <span>Szczegóły faz (REM / Głęboki / Płytki)</span>
            {phasesOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </Pressable>
          {phasesOpen && (
            <div className="mt-2 space-y-1.5">
              {days.map((d) => {
                const total = d.sleepHours ?? 0;
                const deep = d.deepHours ?? 0;
                const rem = d.remHours ?? 0;
                const light = d.lightHours ?? Math.max(0, total - deep - rem);
                return (
                  <div key={d.date} className="flex items-center justify-between gap-2 rounded bg-surface-2/40 px-2.5 py-1.5 text-2xs">
                    <span className="w-12 font-bold text-text-primary">{weekdayShort(d.date)}</span>
                    <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                      {total > 0 && (
                        <>
                          {deep > 0 && <div className="bg-primary" style={{ width: `${(deep / total) * 100}%` }} />}
                          {rem > 0 && <div className="bg-sky-400" style={{ width: `${(rem / total) * 100}%` }} />}
                          {light > 0 && <div className="bg-text-muted/35" style={{ width: `${(light / total) * 100}%` }} />}
                        </>
                      )}
                    </div>
                    <span className="shrink-0 tabular-nums text-text-secondary">
                      Gł {d.deepHours ?? '—'} · REM {d.remHours ?? '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Sheet>
  );
}
