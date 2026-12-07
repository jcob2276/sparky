/**
 * Central type registry for Supabase Edge Function responses.
 *
 * When a Deno edge function changes its response contract, update the
 * corresponding type here — TypeScript will flag every mismatched call site
 * on the frontend.
 *
 * Usage: `invokeEdge<'analyze-training-load'>({ userId })` returns
 * `Promise<EdgeFunctionResponses['analyze-training-load']>`.
 * Unregistered function names fall back to `Record<string, unknown>`.
 */

import type { SparkyMcpResponses } from './sparkyMcpApi';

interface AnalyzeFoodQualitySingle {
  success?: boolean; mode: 'single'; date?: string; items_scored?: number;
  day_quality_score?: number; day_quality_analysis?: string;
  items: Array<{ name: string; food_quality_score: number; quality_reason: string }>;
  protein_distribution?: Array<{ meal: string; protein_g: number; mps?: boolean; note?: string }>;
  micronutrient_gaps?: string[]; training_sync?: string | null;
  swap_suggestions?: Array<{ from: string; to: string; reason: string }>;
}

interface AnalyzeFoodQualityRange {
  success?: boolean; mode: 'range'; dateFrom?: string; dateTo?: string;
  days: Array<{ date?: string; score?: number; summary?: string; incomplete?: boolean; fasting?: boolean }>;
  avg_score?: number; pattern_analysis?: string; top_issues?: string[]; strengths?: string[];
  action_steps?: string[]; nutrition_profile?: string; trend?: 'improving' | 'stable' | 'degrading';
  trend_note?: string; chronic_gaps?: string[]; best_day?: string; worst_day?: string; training_nutrition_note?: string;
}

interface AnalyzeFoodQualityError {
  success?: boolean;
  error?: string;
}

type AnalyzeFoodQualityResponse = AnalyzeFoodQualitySingle | AnalyzeFoodQualityRange | AnalyzeFoodQualityError;

interface AnalyzeTrainingLoadResponse {
  decision?: import('@vanguard/domain').CoachDecision;
  jobId?: string;
  versionId?: string;
  status?: string;
  success?: boolean;
  stats?: {
    week_strain: number | null; base_strain: string | null;
    week_recovery: number | null; base_recovery: number | null;
    week_hrv: number | null; base_hrv: number | null;
    week_sleep: number | null; base_sleep: number | null;
    week_sets: number; base_sets_pw: number;
    week_run_km: number; base_run_km_pw: number;
    week_sauna: number; base_sauna_pw: number;
    muscle_tags: string[]; hr_max: number | null;
    z2_ceiling: number | null; today: string;
    day_of_week: number; day_of_week_label: string;
    week_progress: number; early_week: boolean;
    expected_run_km_to_date: number; expected_sets_to_date: number;
    expected_strain_to_date: number; coach_signals: Record<string, unknown>;
    km_trend: number[]; sets_trend: number[];
    strain_trend: (number | null)[]; acwr: number | null;
    acwr_band: string | null; monotony: number | null;
    acute_load: number | null; chronic_load: number | null;
  };
  load_status?: string;
  load_summary?: string | null;
  coach_decision_summary?: string | null;
  strength_note?: string | null;
  [key: string]: unknown;
}

interface RecapReflectionResponse { ok: true; mode: 'reflection'; id: string; manual: boolean; voice_count_24h: number; stream_count_24h: number; events_count: number; }
interface RecapWeeklySynthesisResponse { success: true; week: string; }
interface RecapWeeklyRecapPhase1 { phase1: { narrative: string; longterm_motif: string | null; question: string; }; }
interface RecapWeeklyRecapPhase2 { phase2: { narrative_check: string; deepening_questions: string[]; block5_material: { cialo: string; duch: string; konto: string; }; }; }

type RecapWeeklyRecapResponse = RecapWeeklyRecapPhase1 | RecapWeeklyRecapPhase2;
type RecapResponse = RecapReflectionResponse | RecapWeeklySynthesisResponse | RecapWeeklyRecapResponse;

interface AutoClassifyStreamResponse {
  success: boolean;
  classification: {
    importance_score: number; category: string; tags: string[]; temporality: string;
    fingerprint_text: string | null; is_closure: boolean;
    closed_topic_description: string | null; expiration_date: string | null;
    [key: string]: unknown;
  };
  friction_detected: boolean; event_kind: string | null;
  friction_type: string | null; extraction_quality: number | null;
}

interface AutoClassifyTodoClassifyResponse { ok: boolean; ai_bucket: string; ai_classified_at: string; due_date?: string; priority?: string; }
interface AutoClassifyTodoExtractResponse { tasks: Array<{ title: string; due_date: string | null; priority: string | null; }>; }

type AutoClassifyResponse = AutoClassifyStreamResponse | AutoClassifyTodoClassifyResponse | AutoClassifyTodoExtractResponse;

interface CalendarWriteResponse { success: boolean; eventId?: string; error?: string; }

export interface KeepTriageResponse {
  suggestions: Array<{ id: string; action: 'keep' | 'archive' | 'todo'; category: string; takeaways: string[]; reasoning: string; }>;
  totalStale: number;
}

export interface MealPhotoResponse {
  parserVersion: 'meal-photo-v1';
  /** Set by parse-food-nl when it received and used the user's `hint`. */
  hintApplied?: boolean;
  estimate: { calories: number; minKcal: number; maxKcal: number };
  questions: Array<{
    id: string; itemId: string; prompt: string; impactKcal: number;
    options: Array<{
      id: string; label: string; grams?: number; calories?: number;
      protein?: number; carbs?: number; fat?: number; fiber?: number; sugar?: number;
    }>;
  }>;
  items: Array<{
    id: string; name: string; grams: number; calories: number; protein: number; carbs: number; fat: number;
    fiber?: number; sugar?: number; confidence: 'high' | 'medium' | 'low'; source: 'llm' | 'database' | 'library';
    assumptions?: string[]; portionRange: { minGrams: number; maxGrams: number };
    questionCandidates: MealPhotoResponse['questions'];
    parseMeta?: {
      macroSource: 'library' | 'generic' | 'reference_pl' | 'usda' | 'off' | 'llm_estimate' | 'user_correction';
      parserVersion: string; matchScore?: number; matchedName?: string; dataSource?: string;
      quantity?: number; unit?: string; explicitGrams?: boolean; warnings?: string[];
      validationStatus?: 'accepted' | 'review';
      [key: string]: unknown;
    };
  }>;
}

interface ParseFoodNLResponse {
  items?: Array<{
    name: string; grams: number; calories: number; protein: number; carbs: number; fat: number;
    fiber?: number; sugar?: number; saturatedFat?: number; barcode?: string | null; brand?: string | null;
    confidence: 'high' | 'medium' | 'low'; source: 'llm' | 'database' | 'library'; assumptions?: string[];
    parseMeta?: { macroSource: string; matchScore?: number; matchedName?: string; parserVersion: string; };
  }>;
  label?: {
    barcode: null; name: string; brand: string | null;
    calories: number; protein: number; carbs: number; fat: number;
    fiber: number | null; sugar: number | null; saturated_fat: number | null; salt?: number | null; defaultGrams: number;
    source: 'label_ocr'; confidence: 'high' | 'medium' | 'low';
  };
  meal?: MealPhotoResponse;
  menuAnalysis?: import('@vanguard/domain').RestaurantMenuAnalysis;
  fridgeAnalysis?: import('@vanguard/domain').FridgeIngredientsAnalysis;
}

interface CaptureVaultResponse { ok?: boolean; success?: boolean; chunks: number; message: string; }
interface CaptureLinkResponse { ok: boolean; type: 'link'; data: Record<string, unknown>; }
interface CaptureStreamResponse { ok: boolean; type: 'stream'; data: Record<string, unknown>; }
interface CaptureTranscriptionResponse { ok: boolean; type: 'transcription'; transcript: string; }
interface CaptureOcrResponse { ok: boolean; type: 'ocr'; text: string; }

type CaptureResponse = CaptureVaultResponse | CaptureLinkResponse | CaptureStreamResponse | CaptureTranscriptionResponse | CaptureOcrResponse;

interface NightlyResponse {
  success: boolean; run_id: string;
  freshness: { oura_fresh: boolean; nutrition_fresh: boolean; warnings: string[]; };
  [key: string]: unknown;
}

interface NutritionCoachResponse {
  image?: {mimeType:string;data:string};
  photoUrl?: string;
  attribution?: string;
  sourceUrl?: string | null;
  license?: string | null;
  preps?: { id: string; prepMinutes: number; steps: string[] }[];
  success: boolean; date?: string;
  state?: import('@vanguard/domain').MealPlanState | null;
  errors?: string[];
  signals?: {
    today: { target_kcal: number; deficit_kcal: number; protein_floor_g: number; remaining_kcal: number; remaining_protein: number; intake_so_far?: number; };
    energy: { est_maintenance: number; underlog_gap_kcal: number; };
    body: { weight_trend_kg_per_week: number; };
    forecast: { days_to_goal_est: number | null; adaptive_correction_kcal: number | null; [key: string]: unknown; };
    [key: string]: unknown;
  };
  verdict?: {
    summary: string; trajectory: 'on_track' | 'behind' | 'ahead'; trajectory_note: string;
    forecast_note: string; today_focus: string; flags: string[]; protein_note: string; food_suggestions: string[];
  } | null;
  verdictError?: string | null; notified?: boolean; persistError?: string | null;
}

interface SyncOuraResponse { success: true; total_upserted: number; batches: number; warnings?: string[]; }
interface SyncStravaResponse { ok: true; synced: number; primary: number; oura_duplicates: number; paired: number; rate_limited: boolean; }
interface SyncCalendarResponse { success: true; calendarCount?: number; }
interface SyncQuotesResponse {
  ok: boolean;
  rates?: { usdPln: number; eurPln: number; date: string };
  quotes?: Record<string, {
    ticker: string;
    symbol: string;
    price: number;
    prevClose: number;
    changePct: number;
    currency: string;
    pricePln: number;
  }>;
  timestamp?: string;
  error?: string;
}

type SyncResponse = SyncOuraResponse | SyncStravaResponse | SyncCalendarResponse | SyncQuotesResponse
  | { ok: boolean; skipped: true; reason: string };

interface LookupFoodResponse {
  results: Array<{
    barcode: string | null; name: string; brand: string | null;
    calories: number | null; protein: number | null; carbs: number | null; fat: number | null;
    fiber: number | null; sugar: number | null; saturated_fat: number | null; salt?: number | null; defaultGrams: number | null;
    source?: 'generic' | 'reference_pl' | 'off';
    incomplete?: boolean;
  }>;
  status: 'ok' | 'unavailable' | 'rate_limited';
  incompleteCount: number;
}

export interface PeriodCompareResponse {
  comparison: {
    summary: string;
    improved: Array<{ title: string; evidence: string }>;
    worsened: Array<{ title: string; evidence: string }>;
    changes: Array<{ title: string; why: string; how: string }>;
    journal: Array<{ title: string; evidence: string }>;
  };
  generatedAt: string;
  basedOn: { scoredDays: [number, number]; journalEntries: [number, number] };
}

export interface ParseLabResultsResponse {
  resultDate: string | null;
  provider: string | null;
  results: Array<{
    marker_name: string;
    value: number;
    unit: string;
    ref_low: number | null;
    ref_high: number | null;
    category: string | null;
  }>;
}

interface TelegramDaySummaryResponse {
  /** Punkty podsumowania; null, gdy tego dnia nie było wiadomości z Telegrama. */
  bullets: string[] | null;
  messageCount: number;
  voiceSeconds: number;
}

export interface WeekAiInsightResponse {
  insight: {
    summary: string;
    changes: Array<{ title: string; why: string; how: string }>;
    patterns: Array<{ theme: string; evidence: string }>;
  };
  generatedAt: string;
  basedOn: { days: number; journalEntries: number };
}

export interface ParseTodoBraindumpResponse {
  tasks: Array<{
    title: string;
    priority: 'urgent' | 'high' | 'normal' | 'low';
    is_important: boolean;
    due_date: string | null;
    scheduled_time: string | null;
    section_id: string | null;
    notes: string | null;
  }>;
}

interface ParseWorkoutNLResponse {
  workout_name?: string;
  exercises: Array<{
    name: string;
    tags?: string[];
    sets: Array<{
      kg: number;
      reps: number;
      rir?: number | null;
      count?: number;
    }>;
    confidence: 'high' | 'medium' | 'low';
    assumptions?: string[];
  }>;
  activities: Array<{
    name: string;
    minutes: number;
    note?: string;
  }>;
}

export interface DailyPlanInterviewResponse {
  reply: string;
  is_ready: boolean;
  slots: Array<{
    slot: number;
    category: 'cialo' | 'duch' | 'konto' | 'general';
    title: string;
  }>;
  [key: string]: unknown;
}

interface VanguardOracleResponse {
  analytics?: import('@vanguard/domain').AnalyticsResult;
  answer?: string;
  subtasks?: string[];
  reply?: string;
  is_ready?: boolean;
  slots?: Array<{
    slot: number;
    category: 'cialo' | 'duch' | 'konto' | 'general';
    title: string;
  }>;
  [key: string]: unknown;
}

interface FoodIntegrityAuditResponse {
  users: number;
  results: Array<Record<string, number>>;
}

// ── Registry ─────────────────────────────────────────────────────────

export type EdgeFunctionResponses = SparkyMcpResponses & {
  'analyze-food-quality': AnalyzeFoodQualityResponse;
  'analyze-training-load': AnalyzeTrainingLoadResponse;
  'recap': RecapResponse;
  'vanguard-auto-classify': AutoClassifyResponse;
  'calendar-write': CalendarWriteResponse;
  'vanguard-keep-triage': KeepTriageResponse;
  'parse-food-nl': ParseFoodNLResponse;
  'parse-workout-nl': ParseWorkoutNLResponse;
  'parse-todo-braindump': ParseTodoBraindumpResponse;
  'week-insight': WeekAiInsightResponse;
  'telegram-day-summary': TelegramDaySummaryResponse;
  'period-compare': PeriodCompareResponse;
  'parse-lab-results': ParseLabResultsResponse;
  'vanguard-capture': CaptureResponse;
  'vanguard-nightly': NightlyResponse;
  'vanguard-nutrition-coach': NutritionCoachResponse;
  'sync': SyncResponse;
  'lookup-food': LookupFoodResponse;
  'food-integrity-audit': FoodIntegrityAuditResponse;
  'vanguard-oracle': VanguardOracleResponse;
}
