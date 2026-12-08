

interface VoiceMetric {
  key: 'share' | 'longestTurn' | 'wpm' | 'clientQuestions';
  label: string;
  unit: string;
  /** Średnia z 5 ostatnich rozmów albo null przy za małej próbie. */
  recent: number | null;
  delta: number | null;
  /** W którą stronę zmiana jest dobra: spadek, wzrost albo bez oceny. */
  better: 'lower' | 'higher' | 'none';
  hint: string | null;
}

export interface VoiceReport {
  calls: number;
  metrics: VoiceMetric[];
}
