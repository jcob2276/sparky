

export type SetLogLike = {
  weight?: number | null;
  reps?: number | null;
  rir?: number | null;
  set_number?: number | null;
  muscle_tags?: string[] | null;
  exercise_name?: string | null;
};

export type AcwrBand = 'undertrained' | 'optimal' | 'elevated' | 'spike_risk';

export function acwrBand(ratio: number): AcwrBand {
  if (ratio < 0.8) return 'undertrained';
  if (ratio <= 1.3) return 'optimal';
  if (ratio <= 1.5) return 'elevated';
  return 'spike_risk';
}

export interface HardSetsWeekBucket {
  weekStart: string;
  label: string;
  byTag: Record<string, number>;
  total: number;
}

export function sessionRpeRirMismatch(
  sessionRpe: number | null | undefined,
  logs: SetLogLike[],
  deltaThreshold = 2,
): {
  flagged: boolean;
  avgRir: number | null;
  impliedRir: number | null;
  delta: number | null;
  message: string;
} | null {
  if (sessionRpe == null || Number.isNaN(sessionRpe)) return null;

  const rirs: number[] = [];
  for (const log of logs) {
    if ((Number(log.reps) || 0) <= 0) continue;
    if (log.rir == null || Number.isNaN(Number(log.rir))) continue;
    rirs.push(Number(log.rir));
  }
  if (!rirs.length) return null;

  const avgRir = rirs.reduce((s, v) => s + v, 0) / rirs.length;
  const impliedRir = Math.max(0, 10 - sessionRpe);
  const delta = Math.abs(impliedRir - avgRir);
  const flagged = delta >= deltaThreshold;

  const message = flagged
    ? `RPE sesji (${sessionRpe}) vs śr. RIR z logów (${avgRir.toFixed(1)}) — rozjazd ${delta.toFixed(1)}`
    : `RPE sesji zgodne ze śr. RIR (${avgRir.toFixed(1)})`;

  return {
    flagged,
    avgRir: Math.round(avgRir * 10) / 10,
    impliedRir: Math.round(impliedRir * 10) / 10,
    delta: Math.round(delta * 10) / 10,
    message,
  };
}

export type TrendLabel = 'rising' | 'plateau' | 'falling' | 'insufficient';

export function linearTrendSlope(
  values: number[],
  minPoints = 3,
  plateauPctPerSession = 0.5,
): { slope: number; slopePct: number; label: TrendLabel } | null {
  const pts = values.filter((v) => Number.isFinite(v));
  if (pts.length < minPoints) return { slope: 0, slopePct: 0, label: 'insufficient' };

  const n = pts.length;
  const meanX = (n - 1) / 2;
  const meanY = pts.reduce((s, v) => s + v, 0) / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - meanX) * (pts[i] - meanY);
    den += (i - meanX) ** 2;
  }
  const slope = den > 0 ? num / den : 0;
  const slopePct = meanY > 0 ? (slope / meanY) * 100 : 0;

  let label: TrendLabel = 'plateau';
  if (slopePct > plateauPctPerSession) label = 'rising';
  else if (slopePct < -plateauPctPerSession) label = 'falling';

  return {
    slope: Math.round(slope * 100) / 100,
    slopePct: Math.round(slopePct * 10) / 10,
    label,
  };
}

export function rollingMax(values: number[], window: number): number | null {
  const slice = values.filter(Number.isFinite).slice(0, window);
  return slice.length ? Math.max(...slice) : null;
}
