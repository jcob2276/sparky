export type SynthesisDomain =
  | 'recovery'
  | 'training'
  | 'nutrition'
  | 'execution'
  | 'medical'
  | 'calendar'
  | 'knowledge'
  | 'finance'
  | 'growth';

export type DomainTrajectory =
  | 'improving'
  | 'stable'
  | 'declining'
  | 'volatile'
  | 'insufficient_data';

export type CandidateSource =
  | 'todo'
  | 'obligation'
  | 'system_proposal'
  | 'oracle_recommendation'
  | 'medical_prevention'
  | 'healthspan'
  | 'training'
  | 'calendar';

export interface SynthesisFactor {
  id: string;
  domain: SynthesisDomain;
  title: string;
  direction: 'positive' | 'negative';
  impact: number;
  urgency: number;
  confidence: number;
  effort: number;
  freshness: number;
  evidence: string;
  score?: number;
}

export interface DecisionCandidate {
  id: string;
  source: CandidateSource;
  sourceId: string;
  domain: SynthesisDomain;
  title: string;
  detail?: string;
  impact: number;
  urgency: number;
  confidence: number;
  effort: number;
  freshness: number;
  dueDate?: string | null;
  status: 'candidate' | 'accepted' | 'completed' | 'dismissed';
  conflictsWith: string[];
  score?: number;
}

export interface SynthesisConflict {
  id: string;
  type: 'training_recovery' | 'capacity_overload' | 'already_completed' | 'candidate_collision';
  title: string;
  explanation: string;
  recommendedResolution: string;
  severity: 'low' | 'medium' | 'high';
  candidateIds: string[];
}

export interface SynthesisConfidence {
  overall: number;
  coverage: number;
  freshness: number;
  evidenceStrength: number;
  level: 'low' | 'medium' | 'high';
}

export interface SparkySynthesis {
  date: string;
  overallState: 'gotowość' | 'stabilnie' | 'ograniczona pojemność' | 'tryb ochronny';
  summary: string;
  trajectories: Record<Exclude<SynthesisDomain, 'knowledge' | 'finance' | 'growth'>, DomainTrajectory>;
  factors: SynthesisFactor[];
  conflicts: SynthesisConflict[];
  candidates: DecisionCandidate[];
  levers: DecisionCandidate[];
  topRisk: string | null;
  topOpportunity: string | null;
  confidence: SynthesisConfidence;
  recommendationOutcomes: RecommendationOutcomeSummary[];
}

export interface RecommendationOutcomeSummary {
  id: string;
  title: string;
  outcome: 'success' | 'fail' | 'inconclusive' | 'no_data';
  explanation: string;
  evaluatedAt: string | null;
}

export function shouldEvaluateRecommendation(
  evaluationStatus: string,
  decisionStatus: string | null | undefined,
): boolean {
  return evaluationStatus === 'pending' && decisionStatus === 'accepted';
}
