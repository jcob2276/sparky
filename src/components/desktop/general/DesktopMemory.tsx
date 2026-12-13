import type { ReactNode } from 'react';
import { getTodayWarsaw, daysBetweenDateStr } from '../../../lib/date';
import { notify } from '../../../lib/notify';
import { decideRecommendation } from '../../../lib/recommendationsApi';
import Button from '../../ui/Button';
import { OverviewCard } from '../overview/OverviewCard';
import { useGeneralViewData } from './hooks/useGeneralViewData';

/** Pamięć po ludzku: co zrobić i co się powtarza. Reszta (źródła, macierz, archiwum) pod spodem, zwinięta. */
export default function DesktopMemory({ userId, children }: { userId: string; children: ReactNode }) {
  const { patterns, recommendations, loading, isError, refetch } = useGeneralViewData({ userId });
  const decide = async (id: string, decision: 'accepted' | 'rejected') => {
    try {
      await decideRecommendation(id, decision);
      await refetch();
    } catch {
      notify('Nie udało się zapisać odpowiedzi.', 'error');
    }
  };
  const today = getTodayWarsaw();
  const seen = new Set<string>();
  const open = recommendations.filter((rec) => {
    const key = rec.recommendation_text.toLowerCase().trim();
    if (rec.status !== 'pending' || rec.decision_status === 'rejected' || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 3);

  return (
    <div className="space-y-4">
      {isError && <p role="alert" className="text-sm text-text-muted">Nie udało się pobrać pamięci Sparky.</p>}
      {open.length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {open.map((rec) => {
            const day = Math.max(0, daysBetweenDateStr(rec.created_at.slice(0, 10), today));
            const left = rec.evaluation_window_days - day;
            return (
              <OverviewCard key={rec.id} title={rec.decision_status === 'accepted' ? 'Robisz to' : 'Propozycja'} hint={left > 0 ? `zostało ${left} dni` : 'do oceny'}>
                <p className="text-sm leading-relaxed text-text-primary">{rec.recommendation_text}</p>
                {rec.decision_status === 'accepted' ? (
                  <progress className="usage-bar" value={Math.min(day, rec.evaluation_window_days)} max={rec.evaluation_window_days} aria-label="Upływ czasu" />
                ) : (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => void decide(rec.id, 'accepted')}>Biorę to</Button>
                    <Button size="sm" variant="secondary" onClick={() => void decide(rec.id, 'rejected')}>Odpuść</Button>
                  </div>
                )}
              </OverviewCard>
            );
          })}
        </div>
      )}
      <OverviewCard title="Powtarzające się wzorce" hint="z Twoich danych">
        {patterns.length === 0 ? <p className="text-sm text-text-muted">{loading ? 'Wczytuję…' : 'Jeszcze nic się nie powtarza.'}</p> : (
          <ul className="divide-y divide-border-custom">
            {patterns.slice(0, 5).map((pattern) => (
              <li key={pattern.title} className="flex items-start justify-between gap-4 py-2 text-sm">
                <span className="min-w-0 text-text-primary">{pattern.title}</span>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-text-muted">{pattern.occurrence_count} razy</span>
              </li>
            ))}
          </ul>
        )}
      </OverviewCard>
      <details className="rounded-xl border border-border-custom p-3">
        <summary className="cursor-pointer text-sm font-semibold text-text-muted">Cała pamięć, źródła i macierz</summary>
        <div className="mt-4 space-y-5">{children}</div>
      </details>
    </div>
  );
}
