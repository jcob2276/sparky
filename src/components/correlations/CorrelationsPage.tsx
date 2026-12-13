import CorrelationCard from './CorrelationCard';
import CorrelationsHeader from './CorrelationsHeader';
import DailyContextLog from './DailyContextLog';
import { useCorrelationsData } from './hooks/useCorrelationsData';
import { Card } from '../ui/Card';
import Skeleton from '../ui/Skeleton';
import { Sparkles } from 'lucide-react';
import { buildLevers, type Lever } from '../../lib/correlationLevers';

function LeverCard({ lever }: { lever: Lever }) {
  return (
    <Card variant="surface" padding="1.25rem" className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-lg font-semibold text-text-primary">{lever.title}</h3>
        <span className="shrink-0 text-xs text-text-muted">{lever.certain ? 'pewne' : 'prawdopodobne'} · {lever.days} dni</span>
      </div>
      <ul className="space-y-1.5">
        {lever.effects.map((effect) => (
          <li key={effect.id} className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-text-secondary">{effect.label}{effect.nextDay ? ' następnego dnia' : ''}</span>
            <span className="shrink-0 font-semibold text-success ui-num">{effect.change}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="rounded-lg border border-border-custom bg-surface/40 px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold text-text-secondary">{title}</summary>
      <div className="space-y-6 pt-4">{children}</div>
    </details>
  );
}

export default function CorrelationsPage() {
  const {
    userId,
    strongSignals,
    hypotheses,
    sparseMetrics,
    daysOfData,
    loading,
    error,
    load,
    windowDays,
    setWindowDays,
  } = useCorrelationsData();

  if (!userId) return null;

  const { levers, odd } = buildLevers(strongSignals);

  return (
    <div className="min-h-screen w-full bg-background text-text-primary flex flex-col">
      <CorrelationsHeader
        loading={loading}
        onRefresh={load}
        daysOfData={daysOfData}
        windowDays={windowDays}
        onWindowChange={setWindowDays}
      />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-8 pb-20 ui-stagger">
        {loading && (
          <div className="space-y-3" aria-live="polite">
            <p className="text-sm text-text-muted">Analizuję Twoje wzorce…</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton variant="card" lines={3} />
              <Skeleton variant="card" lines={3} />
            </div>
          </div>
        )}

        {error && !loading && (
          <Card variant="outline" padding="1.5rem" className="border-danger/20 bg-danger/5">
            <p className="text-sm font-bold text-danger">Nie udało się załadować analizy</p>
            <p className="text-xs text-text-muted mt-1">{error}</p>
          </Card>
        )}

        {!loading && !error && (
          <>
            <section className="space-y-3">
              <div>
                <h2 className="text-lg font-semibold text-text-primary">Co warto zmienić</h2>
                <p className="text-sm text-text-muted mt-0.5">Z Twoich danych. To obserwacje, nie dowód — sprawdź na sobie.</p>
              </div>
              {levers.length === 0 ? (
                <Card variant="outline" padding="2rem" className="text-center border-dashed">
                  <p className="text-sm text-text-muted">Jeszcze nic, czemu warto ufać. Loguj posiłki, kawę i sen przez kilka tygodni.</p>
                </Card>
              ) : (
                levers.map((lever) => <LeverCard key={lever.key} lever={lever} />)
              )}
            </section>

            {odd.length > 0 && (
              <Fold title={`Dziwne wyniki (${odd.length})`}>
                <p className="text-sm text-text-muted">Wychodzą odwrotnie, niż powinny. Pewnie przypadek albo coś trzeciego — nie traktuj jako rady.</p>
                <ul className="space-y-1 text-sm text-text-secondary">{odd.map((line) => <li key={line}>{line}</li>)}</ul>
              </Fold>
            )}

            <Fold title={`Wszystkie zależności (${strongSignals.length + hypotheses.length})`}>
            {strongSignals.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {strongSignals.map(f => (
                  <CorrelationCard
                    key={f.id}
                    item={f}
                    showChart={f.evidence_level === 'confirmed' || f.evidence_level === 'probable'}
                  />
                ))}
              </div>
            )}

            {/* ── SECTION 2: Weak signals / hypotheses ── */}
            {hypotheses.length > 0 && (
              <section className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">
                    Sygnały do obserwacji
                  </h2>
                  <p className="text-sm text-text-muted mt-0.5">
                    Trend istnieje, ale za mało danych żeby być pewnym — zbieraj dalej
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {hypotheses.map(f => (
                    <CorrelationCard key={f.id} item={f} showChart={false} />
                  ))}
                </div>
              </section>
            )}

            {/* ── SECTION 3: Sparse data / what to log ── */}
            {sparseMetrics.length > 0 && (
              <section className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-text-primary">
                    Czego jeszcze nie wiemy
                  </h2>
                  <p className="text-sm text-text-muted mt-0.5">
                    Te czynniki są logowane za rzadko — poniżej co robić
                  </p>
                </div>
                <div className="space-y-2">
                  {sparseMetrics.map(m => (
                    <div
                      key={m.key}
                      className="flex items-start gap-3 rounded-lg border border-border-custom/60 bg-surface-solid/30 px-4 py-3"
                    >
                      {/* Progress bar as left indicator */}
                      <div className="mt-1 shrink-0">
                        <div className="h-8 w-1.5 rounded-full bg-border-custom/40 overflow-hidden">
                          <div
                            className="w-full rounded-full bg-primary/50 transition-all duration-500"
                            style={{ height: `${m.pct}%`, marginTop: `${100 - m.pct}%` }}
                          />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-text-primary">{m.label}</p>
                        <p className="text-xs text-text-muted mt-0.5">{m.action}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold text-text-secondary ui-num">{m.n}<span className="text-text-muted font-normal">/{25}</span></p>
                        <p className="text-xs text-text-muted">dni</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            </Fold>

            {/* ── Empty state: nothing at all ── */}
            {strongSignals.length === 0 && hypotheses.length === 0 && sparseMetrics.length === 0 && (
              <Card variant="outline" padding="2.5rem" className="text-center border-dashed">
                <Sparkles size={24} className="mx-auto mb-3 text-text-muted" aria-hidden="true" />
                <p className="text-base font-semibold text-text-secondary">Brak danych do analizy</p>
                <p className="text-sm text-text-muted mt-2 max-w-sm mx-auto leading-relaxed">
                  Loguj posiłki, treningi i uzupełniaj nawyki przez kilka tygodni — system sam zacznie znajdować wzorce.
                </p>
              </Card>
            )}
          </>
        )}

        <Fold title="Dopisz dzień: alkohol, choroba, podróż, stres">
          <DailyContextLog />
        </Fold>
      </main>
    </div>
  );
}
