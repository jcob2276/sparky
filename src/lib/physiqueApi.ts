import { invokeEdge } from './supabase';
import { TIMEOUTS } from './constants';
import { updateProgressPhotoAnalysis } from './photosApi';

export type MuscleGroupAnalysis = {
  name: string;
  score: number; // 0-100
  status: 'strong' | 'balanced' | 'lagging';
  notes: string;
};

export type PhysiqueAnalysisResult = {
  overall_score: number; // 0-100
  body_fat_estimate: string; // e.g. "14.5% (13–16%)"
  body_fat_num: number; // e.g. 14.5
  symmetry_score: number; // 0-100
  conditioning_score: number; // 0-100
  proportion_score: number; // 0-100
  coaching_summary: string;
  priorities: string[];
  muscle_groups: MuscleGroupAnalysis[];
  analyzed_at: string;
};

const score = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

function parseMuscleGroup(value: unknown): MuscleGroupAnalysis | null {
  if (!value || typeof value !== 'object') return null;
  const group = value as Record<string, unknown>;
  const status = group.status;
  const groupScore = score(group.score);
  if (typeof group.name !== 'string' || groupScore === null) return null;
  if (status !== 'strong' && status !== 'balanced' && status !== 'lagging') return null;
  return { name: group.name, score: groupScore, status, notes: text(group.notes) };
}

/** Analiza z bazy lub Edge: null, gdy brakuje wyników liczbowych (stary lub uszkodzony zapis). */
export function parsePhysiqueAnalysis(value: unknown): PhysiqueAnalysisResult | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const overall = score(raw.overall_score);
  const symmetry = score(raw.symmetry_score);
  const conditioning = score(raw.conditioning_score);
  if (overall === null || symmetry === null || conditioning === null) return null;
  return {
    overall_score: overall,
    body_fat_estimate: text(raw.body_fat_estimate),
    body_fat_num: score(raw.body_fat_num) ?? 0,
    symmetry_score: symmetry,
    conditioning_score: conditioning,
    proportion_score: score(raw.proportion_score) ?? 0,
    coaching_summary: text(raw.coaching_summary),
    priorities: Array.isArray(raw.priorities) ? raw.priorities.filter((p): p is string => typeof p === 'string') : [],
    muscle_groups: Array.isArray(raw.muscle_groups)
      ? raw.muscle_groups.map(parseMuscleGroup).filter((g): g is MuscleGroupAnalysis => g !== null)
      : [],
    analyzed_at: text(raw.analyzed_at),
  };
}

export async function requestPhysiqueAnalysis(
  photoId: string,
  imageUrl: string,
  userId: string
): Promise<PhysiqueAnalysisResult> {
  const response = await invokeEdge('analyze-physique', {
    body: {
      photoId,
      imageUrl,
      userId,
    },
    signal: AbortSignal.timeout(TIMEOUTS.llmHeavy || 45000),
  });

  const analysis = parsePhysiqueAnalysis(response?.analysis);
  if (!analysis) throw new Error('Brak poprawnego wyniku analizy sylwetki z Edge Function.');

  // Persist into Supabase progress_photos
  await updateProgressPhotoAnalysis(userId, photoId, analysis);

  return analysis;
}
