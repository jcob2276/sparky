import { pearson, spearman } from './math.ts';

export type CorrelationCategory = 'sen' | 'zywienie' | 'trening' | 'regeneracja' | 'zachowanie' | 'suplementy' | 'ekran' | 'otoczenie';
export type ConfidenceTier = 'calibrating' | 'building' | 'solid';
export type CorrelationMethod = 'pearson' | 'spearman';

export interface ScatterPoint {
  day: string;
  x: number;
  y: number;
}

export interface CorrelationResult {
  id: string;
  category: CorrelationCategory;
  label: string;
  note: string;
  x_metric: string;
  y_metric: string;
  x_label: string;
  y_label: string;
  lag_days: number;
  method?: CorrelationMethod;
  r: number;
  r_pearson: number | null;
  r_spearman: number | null;
  r_abs: number;
  n: number;
  p: number;
  significant: boolean;
  confidence: ConfidenceTier;
  has_enough_data: boolean;
  slope: number;
  intercept: number;
  interpretation: string;
  discovered?: boolean;
  cross_domain?: boolean;
  scatter: ScatterPoint[];
}

export interface CorrelationStats {
  total_pairs: number;
  computed_total?: number;
  pairs_scanned?: number;
  hidden_weak?: number;
  significant: number;
  discovered: number;
  cross_domain?: number;
  curated?: number;
  spearman_primary: number;
  metrics_tracked: number;
}

export interface BehaviorEffectResult {
  behavior_key: string;
  n_with: number;
  n_without: number;
  mean_with: number | null;
  mean_without: number | null;
  delta: number | null;
  pct_change: number | null;
  cohens_d: number | null;
  p_value: number | null;
  significant: boolean;
  confidence: ConfidenceTier;
  dose_response: {
    beta_user: number;
    beta_final: number;
    prior_used: boolean;
    n: number;
    confidence: ConfidenceTier;
    contradicts_prior: boolean;
  } | null;
  outcome_metric: string;
  lag_days: number;
}

export const CATEGORY_LABELS: Record<CorrelationCategory, string> = {
  sen: 'Sen',
  zywienie: 'Jedzenie & kofeina',
  trening: 'Trening & cardio',
  regeneracja: 'Regeneracja',
  zachowanie: 'Zachowanie',
  suplementy: 'Suplementy',
  ekran: 'Ekran & focus',
  otoczenie: 'Otoczenie & pogoda',
};

export function rColor(r: number): string {
  const a = Math.abs(r);
  if (a >= 0.5) return r > 0 ? '#059669' : '#e11d48';
  if (a >= 0.3) return r > 0 ? '#10b981' : '#f43f5e';
  if (a >= 0.1) return '#6366f1';
  return '#9ca3af';
}

// ── Backend calculation engine logic ──

export interface CorrelationCore {
  r: number;
  n: number;
  p: number;
  slope: number;
  intercept: number;
}

export type SeriesPoint = { day: string; value: number };
