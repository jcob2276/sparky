import Skeleton from '../ui/Skeleton';
import { Pressable } from '../ui/ControlPrimitives';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Dumbbell, Activity } from 'lucide-react';
import type { IMuscleStats, Muscle } from 'react-body-highlighter';
import { supabase } from '../../lib/supabase';
import { getTodayWarsaw, shiftDateStr } from '../../lib/date';
import { notify } from '../../lib/notify';
import { unwrapList } from '../../lib/supabaseUtils';
import { MUSCLE_TAGS, rirEffectiveness, stimulusForExercise, tagsForExercise } from '../../data/exercises';
import { RB_MUSCLE_TO_TAGS, applyRunningStimulus } from '../../lib/health/muscleMapData';
import { Card } from '../ui/Card';
import BodyModel from './BodyModel';
import type { StravaActivityRow } from '../desktop/shell/useDesktopData';
import { useUserId } from '../../store/useStore';
import './workout/muscleHeatmap.css';
import { isRunSport } from '../../lib/runSports';
import { errorMessage } from '../../lib/errorMessage';

const PERIODS = [
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
];

const TAG_COLORS: Record<string, string> = {
  klatka: 'var(--color-theme-hex-24b7ff)',
  plecy: 'var(--color-theme-hex-12d6c8)',
  barki: 'var(--color-theme-hex-21e7ff)',
  biceps: 'var(--color-theme-hex-7cc8ff)',
  triceps: 'var(--color-theme-hex-13cfe8)',
  brzuch: 'var(--color-theme-hex-2de0b8)',
  czworogłowe: 'var(--color-theme-hex-7ee56d)',
  'dwugłowe ud': 'var(--color-theme-hex-a8d66d)',
  pośladki: 'var(--color-theme-hex-32d99a)',
  łydki: 'var(--color-theme-hex-26d3c8)',
  przedramiona: 'var(--color-theme-hex-7ce0ff)',
};

function tagsForLog(log: { muscle_tags?: string[] | null; exercise_name?: string | null }) {
  if (Array.isArray(log.muscle_tags) && log.muscle_tags.length > 0) {
    return log.muscle_tags;
  }
  return tagsForExercise(log.exercise_name ?? '');
}

function tagColor(tag: string) {
  return TAG_COLORS[tag] ?? 'var(--color-theme-hex-22d3ee)';
}

export default function MuscleHeatmap({
  userId: propUserId,
  strava,
}: {
  userId?: string;
  strava?: StravaActivityRow[];
} = {}) {
  const [period, setPeriod] = useState(7);
  const [includeRunning, setIncludeRunning] = useState(true);
  const [setsByTag, setSetsByTag] = useState<Record<string, number>>({});
  const [directByTag, setDirectByTag] = useState<Record<string, number>>({});
  const [indirectByTag, setIndirectByTag] = useState<Record<string, number>>({});
  const [loadByTag, setLoadByTag] = useState<Record<string, number>>({});
  const [exercisesByTag, setExercisesByTag] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const storeUserId = useUserId();
  const userId = propUserId ?? storeUserId;

  const runKmPeriod = useMemo(() => {
    if (!strava?.length) return 0;
    const dateLimit = shiftDateStr(getTodayWarsaw(), -period);
    return strava
      .filter((a) => isRunSport(a.sport_type) && (a.start_date || '') >= dateLimit)
      .reduce((sum, a) => sum + (Number(a.distance) || 0) / 1000, 0);
  }, [strava, period]);

  useEffect(() => {
    if (!userId) return;
    const dateLimit = shiftDateStr(getTodayWarsaw(), -period);

    const fetchLogs = async () => {
      setLoading(true);
      try {
        const exerciseLogs = unwrapList(await supabase
          .from('exercise_logs')
          .select('*, workout_sessions!inner(date)')
          .eq('user_id', userId)
          .gte('workout_sessions.date', dateLimit));

        const directSets: Record<string, number> = {};
        const indirectSets: Record<string, number> = {};
        const effectiveSets: Record<string, number> = {};
        const exerciseSets: Record<string, Set<string>> = {};
        MUSCLE_TAGS.forEach((t) => {
          directSets[t] = 0;
          indirectSets[t] = 0;
          effectiveSets[t] = 0;
          exerciseSets[t] = new Set();
        });

        exerciseLogs.forEach((log) => {
          const tags = tagsForLog(log);
          const stimulus = stimulusForExercise(log.exercise_name, tags);
          const exerciseName = (log.exercise_name || 'Ćwiczenie').trim();
          const effectiveness = rirEffectiveness(log.rir);

          Object.entries(stimulus as Record<string, { direct?: number; indirect?: number }>).forEach(([tag, value]) => {
            if (effectiveSets[tag] === undefined) return;
            const direct = Number(value.direct || 0) * effectiveness;
            const indirect = Number(value.indirect || 0) * effectiveness;
            if (direct + indirect <= 0) return;
            directSets[tag] += direct;
            indirectSets[tag] += indirect;
            effectiveSets[tag] += direct + indirect;
            exerciseSets[tag].add(exerciseName);
          });
        });

        // Factor in running volume into legs and core
        if (includeRunning && strava?.length) {
          const runActivities = strava.filter((a) => {
            const isRun = isRunSport(a.sport_type);
            return isRun && (a.start_date || '') >= dateLimit;
          });
          const totalRunKm = runActivities.reduce((sum, a) => sum + (Number(a.distance) || 0) / 1000, 0);
          applyRunningStimulus(totalRunKm, directSets, indirectSets, effectiveSets, exerciseSets);
        }

        setSetsByTag(effectiveSets);
        setDirectByTag(directSets);
        setIndirectByTag(indirectSets);
        setLoadByTag(effectiveSets);
        setExercisesByTag(
          Object.fromEntries(
            Object.entries(exerciseSets).map(([tag, names]) => [tag, [...names].sort()]),
          ),
        );
      } catch (err: unknown) {
        console.error('[Action Error]', err);
        notify(errorMessage(err, 'Wystąpił błąd'), 'error');
      } finally {
        setLoading(false);
      }
    };

    void fetchLogs();
  }, [userId, period, strava, includeRunning]);

  const ranked = Object.entries(loadByTag)
    .sort((a, b) => b[1] - a[1])
    .filter(([, n]) => n > 0);

  const maxLoad = ranked[0]?.[1] ?? 1;
  const trainedTags = new Set(Object.entries(setsByTag).filter(([, n]) => n > 0).map(([tag]) => tag));
  const neglected = MUSCLE_TAGS.filter((tag) => !trainedTags.has(tag)).slice(0, 4);
  const topTag = ranked[0]?.[0] ?? null;
  const formatSetCount = (count: number) => (Number.isInteger(count) ? count : count.toFixed(1));

  const handleMuscleClick = useCallback(({ muscle, data }: IMuscleStats) => {
    const tags = RB_MUSCLE_TO_TAGS[muscle as Muscle] ?? [];
    const load = tags.reduce((sum: number, tag: string) => sum + (loadByTag[tag] ?? 0), 0);
    const names = [...new Set(tags.flatMap((tag: string) => exercisesByTag[tag] ?? []))];

    if (load <= 0 && data.frequency <= 0) {
      notify('Brak bodźca w tym okresie.', 'info');
      return;
    }

    const tagLabel = tags.length ? tags.join(' / ') : muscle;
    const exerciseLine = names.length ? names.slice(0, 4).join(' · ') : '—';
    notify(`${tagLabel}: ${load.toFixed(1)} eff · ${exerciseLine}`, 'info');
  }, [exercisesByTag, loadByTag]);

  return (
    <Card variant="glass" className="border border-border-custom w-full min-w-0 overflow-hidden" padding="0">
      <div className="px-3.5 sm:px-5 pt-4 sm:pt-5 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-2xs font-bold tracking-normal text-text-muted font-display">Mapa mięśni</p>
            <h2 className="mt-0.5 font-display text-lg font-semibold tracking-tight text-text-primary">Co trenowałeś</h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {runKmPeriod > 0 && (
              <Pressable
                onClick={() => setIncludeRunning((v) => !v)}
                className={`h-9 flex items-center gap-1.5 px-3 rounded-lg border text-2xs font-bold ui-interactive cursor-pointer ${
                  includeRunning
                    ? 'border-warning/40 bg-warning/15 text-warning shadow-sm'
                    : 'border-border-custom bg-surface text-text-muted hover:text-text-primary'
                }`}
                title={includeRunning ? 'Bieganie wliczone w bodziec mięśniowy nóg i core. Kliknij, aby wyłączyć.' : 'Kliknij, aby doliczyć bieganie.'}
              >
                <Activity size={13} />
                <span>{includeRunning ? `Bieg: +${Math.round(runKmPeriod)} km` : '+ Dolicz bieg'}</span>
              </Pressable>
            )}
            <div className="flex gap-1">
              {PERIODS.map((p) => (
                <Pressable
                  key={p.days}
                  onClick={() => setPeriod(p.days)}
                  className={`h-9 min-w-10 sm:min-w-12 rounded-lg border px-2.5 sm:px-3 text-xs font-semibold tracking-normal ui-interactive cursor-pointer ${
                    period === p.days
                      ? 'border-info/40 bg-info/15 text-info dark:text-info shadow-[var(--ds-shadow-0-0-12px-rgba-56-189-248-0-1)]'
                      : 'border-border-custom bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-solid'
                  }`}
                >
                  {p.label.toUpperCase()}
                </Pressable>
              ))}
            </div>
          </div>
        </div>

        {!loading && (
          <div className="mt-3 sm:mt-4 flex flex-wrap gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-border-custom bg-surface px-3 py-1.5 sm:py-2 shadow-sm">
              <span
                className="h-2 w-2 rounded-full shadow-[var(--ds-shadow-0-0-10px-currentcolor)]"
                style={{ color: topTag ? tagColor(topTag) : 'var(--text-muted)', backgroundColor: 'currentColor' }}
              />
              <span className="text-xs font-semibold tracking-normal text-text-muted">Top</span>
              <span className="text-xs font-semibold capitalize text-text-primary">{topTag ?? 'brak'}</span>
            </div>
            {neglected.length > 0 && (
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border-custom bg-surface px-3 py-1.5 sm:py-2 shadow-sm">
                <span className="text-xs font-semibold tracking-normal text-text-muted shrink-0">Zaniedbane</span>
                <span className="truncate text-xs font-bold capitalize text-text-secondary">{neglected.join(', ')}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <Skeleton variant="block" className="mx-3.5 sm:mx-5 mb-4 h-56" />
      ) : (
        <>
          <div className="mx-3.5 sm:mx-5 mb-4 rounded-xl border border-border-custom/50 bg-surface-2/30 p-2 sm:p-3 overflow-hidden">
            <div className="grid grid-cols-2 gap-1 sm:gap-4 justify-items-center">
              {([
                { label: 'Przód', view: 'anterior' as const },
                { label: 'Tył', view: 'posterior' as const },
              ]).map(({ label, view }) => (
                <div key={view} className="relative flex flex-col items-center w-full max-w-[125px] sm:max-w-[168px]">
                  <span className="text-2xs font-semibold tracking-normal text-text-muted mb-0.5">{label}</span>
                  <div className="muscle-map-model w-full flex justify-center">
                    <BodyModel view={view} loadByTag={loadByTag} onMuscleClick={handleMuscleClick} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {ranked.length > 0 ? (
            <div className="space-y-3 border-t border-border-custom bg-text-primary/[0.01] px-5 py-4">
              {ranked.map(([tag, count]) => (
                <div key={tag} className="grid grid-cols-[var(--ds-arbitrary-90px-1fr-72px)] items-center gap-3">
                  <span className="flex min-w-0 items-center gap-2 text-xs font-semibold capitalize text-text-secondary">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: tagColor(tag), boxShadow: `0 0 8px ${tagColor(tag)}` }}
                    />
                    <span className="truncate">{tag}</span>
                  </span>
                  <div className="h-1.5 overflow-hidden rounded-full bg-text-primary/10">
                    <div
                      className="h-full rounded-full ui-interactive duration-[var(--motion-deliberate)]"
                      style={{
                        width: `${(count / maxLoad) * 100}%`,
                        background: `linear-gradient(90deg, ${tagColor(tag)}, var(--color-theme-hex-ba255255255082))`,
                        boxShadow: count / maxLoad > 0.5 ? `0 0 8px color-mix(in srgb, ${tagColor(tag)} 50%, transparent)` : 'none',
                      }}
                    />
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold tabular-nums text-text-secondary">
                      {formatSetCount(setsByTag[tag] ?? 0)} eff
                    </div>
                    <div className="text-2xs font-bold tabular-nums text-text-muted/70">
                      {formatSetCount(directByTag[tag] ?? 0)}b · {formatSetCount(indirectByTag[tag] ?? 0)}p
                    </div>
                  </div>
                </div>
              ))}
              {neglected.length > 0 && (
                <div className="flex flex-wrap gap-1.5 border-t border-border-custom pt-3">
                  <span className="mr-1 text-2xs font-semibold tracking-normal text-text-muted">Bez bodźca</span>
                  {neglected.map((tag) => (
                    <span key={tag} className="rounded-lg border border-border-custom bg-surface px-2 py-1 text-xs font-bold capitalize text-text-secondary">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="border-t border-border-custom px-5 py-8 text-center flex flex-col items-center justify-center gap-2">
              <Dumbbell size={24} className="text-text-muted/40 animate-pulse" />
              <p className="text-xs font-bold text-text-muted">Brak zarejestrowanych serii w tym okresie</p>
              <p className="text-2xs text-text-muted/65">Zaloguj ćwiczenia z tagami partii mięśniowych, aby zobaczyć mapę zaangażowania.</p>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
