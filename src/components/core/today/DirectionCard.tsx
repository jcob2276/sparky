import { useState } from 'react';
import { Shield, Wallet, Zap } from 'lucide-react';
import { useUserId } from '../../../store/useStore';
import { getSprintInfo } from '../../../lib/growth/sprintUtils';
import { getDailyFuelQuote } from '../../../lib/dailyFuelQuotes';
import { livedDays } from '../visionHero/visionHeroData';
import { useSprintGoal } from '../visionHero/useSprintGoal';
import { ThreeSpheresGoalsCard } from '../ThreeSpheresGoalsCard';
import { buildNorthStarSpheres } from '../../../lib/projects/pillars';
import { useLifeTargets } from '../../../lib/lifeTargetsApi';

const SPHERES = {
  Ciało: { icon: Shield, tone: 'day-green' },
  Duch: { icon: Zap, tone: 'day-blue' },
  Konto: { icon: Wallet, tone: 'day-orange' },
};

/** Cel sprintu „Ciało: … · Duch: … · Konto: …” rozbity na wiersze; inny kształt zostaje jednym akapitem. */
function commitments(goal: string) {
  return goal.split(' · ').map((part) => {
    const match = /^(Ciało|Duch|Konto):\s*(.*)$/s.exec(part.trim());
    return match ? { sphere: match[1] as keyof typeof SPHERES, text: match[2] } : { sphere: null, text: part.trim() };
  });
}

/** Który to dzień, gdzie jestem w sprincie, dokąd idę i po co. */
export default function DirectionCard() {
  const userId = useUserId();
  const [open, setOpen] = useState(false);
  const lived = livedDays();
  const sprint = getSprintInfo();
  const fuel = getDailyFuelQuote(lived);
  const goal = useSprintGoal(userId, sprint.personalYear, sprint.sprintNumber);
  const percent = Math.min(100, Math.max(0, sprint.pct));
  const north = buildNorthStarSpheres(useLifeTargets(userId ?? ''));

  return (
    <section className="day-card space-y-3" aria-label="Kierunek">
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <p className="day-stat ui-num whitespace-nowrap">Dzień {lived.toLocaleString('pl-PL')}</p>
          <p className="day-meta ui-num text-right font-semibold">S{sprint.sprintNumber} · tydz. {sprint.weekInSprint}/12 · {percent}%</p>
        </div>
        <div className="day-track day-track--ink" role="progressbar" aria-label="Postęp sprintu" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <div style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[north.cialo, north.duch, north.konto].map((item) => {
          const sphere = SPHERES[item.title as keyof typeof SPHERES];
          return (
            <div key={item.pillar} className="flex min-w-0 flex-col items-center gap-1 text-center">
              <span className={`day-sphere ${sphere.tone}`}><sphere.icon size={18} aria-hidden="true" /></span>
              <span className={`day-sphere-label ${sphere.tone}`}>{item.title}</span>
              <span className="day-meta">{item.short}</span>
            </div>
          );
        })}
      </div>

      <p className="day-meta italic">„{fuel.text}”{fuel.author && ` — ${fuel.author}`}</p>

      <details className="day-more" onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary>Cele sprintu i zdjęcia</summary>
        {open && (
          <div>
            {goal && (
              <ul>
                {commitments(goal).map((item) => {
                  const sphere = item.sphere ? SPHERES[item.sphere] : null;
                  return (
                    <li key={item.text} className="day-row !items-start !gap-3 !py-2">
                      {sphere && <span className={`day-sphere ${sphere.tone}`} aria-label={item.sphere!}><sphere.icon size={18} aria-hidden="true" /></span>}
                      <p className="day-body min-w-0 flex-1">{item.text}</p>
                    </li>
                  );
                })}
              </ul>
            )}
            <ThreeSpheresGoalsCard />
          </div>
        )}
      </details>
    </section>
  );
}
