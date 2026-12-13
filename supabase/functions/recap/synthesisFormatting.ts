export function formatPlanningsText(dailyWinsRows: any[]): { planningsText: string; planningsCount: number } {
  const days = (dailyWinsRows || []).flatMap((w: any) => {
    const tasks = [1, 2, 3, 4, 5].flatMap((i) => {
      const title = String(w[`task_${i}`] ?? "").trim();
      return title ? [`- ${title} -> ${w[`done_${i}`] ? "[WYKONANE]" : "[NIEWYKONANE]"}`] : [];
    });
    return tasks.length ? [{ date: String(w.date), text: `[Data: ${w.date}]\nPower List (5 zadań dnia):\n${tasks.join("\n")}` }] : [];
  });
  days.sort((a, b) => b.date.localeCompare(a.date));
  return { planningsText: days.map((d) => d.text).join("\n\n"), planningsCount: days.length };
}

export function formatDailyReflectionsText(dailyReflections: any[]): string {
  return (dailyReflections || []).length > 0
    ? (dailyReflections || [])
        .map((d: any) => {
          const parts = [`[${d.date}, wynik dnia: ${d.result ?? "—"}]`];
          if (d.day_note?.trim()) parts.push(`Refleksja: "${d.day_note.trim()}"`);
          if (d.journal_entry?.trim()) parts.push(`Co zrobiono: "${d.journal_entry.trim()}"`);
          return parts.join(" ");
        })
        .join("\n")
    : "";
}

export function formatFrictionSummary(frictionEvents: any[]): {
  frictionText: string;
  frictionDetails: string;
  frictionSorted: [string, number][];
} {
  const frictionByType: Record<string, number> = {};
  for (const e of frictionEvents || []) {
    if (e.friction_type) {
      frictionByType[e.friction_type] = (frictionByType[e.friction_type] || 0) + 1;
    }
  }
  const frictionSorted = Object.entries(frictionByType)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const frictionText = frictionSorted.length > 0
    ? frictionSorted.map(([type, count]) => `${type}: ${count}x`).join(" | ")
    : "brak";

  const frictionDetails = (frictionEvents || [])
    .slice(0, 12)
    .map((e: any) => `[${e.occurred_at?.split("T")[0]}] ${e.friction_type}: ${e.deviation || e.actual_behavior || "—"}`)
    .join("\n");

  return { frictionText, frictionDetails, frictionSorted };
}

export function formatBiometricsSummary(biometrics: any[]): {
  bioText: string;
  sleepDaysCount: number;
} {
  const bio = biometrics || [];
  const sleepDays = bio.filter((b: any) => b.sleep_hours != null);
  const hrvDays = bio.filter((b: any) => b.hrv_avg != null);
  const execDays = bio.filter((b: any) => b.execution_score != null);

  const avgSleep = sleepDays.length
    ? (sleepDays.reduce((s: number, b: any) => s + b.sleep_hours, 0) / sleepDays.length).toFixed(1)
    : null;
  const avgHrv = hrvDays.length
    ? Math.round(hrvDays.reduce((s: number, b: any) => s + b.hrv_avg, 0) / hrvDays.length)
    : null;
  const avgExec = execDays.length
    ? Math.round((execDays.reduce((s: number, b: any) => s + b.execution_score, 0) / execDays.length) * 100)
    : null;

  const bioText = [
    `Sen: ${avgSleep ?? "brak"}h (${sleepDays.length} dni)`,
    `HRV: ${avgHrv ?? "brak"} (${hrvDays.length} dni)`,
    `Wykonanie Top3: ${avgExec != null ? avgExec + "%" : "brak"} (${execDays.length} dni)`,
  ].join(" | ");

  return { bioText, sleepDaysCount: sleepDays.length };
}

export type SynthesisCoverage = {
  /** Wszystkie daty okna, rosnąco. */
  days: string[];
  sleepDates: string[];
  planDates: string[];
  reflectionDates: string[];
  frictionCount: number;
  streamCount: number;
};

/**
 * Braki w tygodniu to też informacja: synteza powstaje mimo luk i nazywa je wprost.
 * Wstrzymujemy ją tylko, gdy tydzień jest zupełnie pusty, bo wtedy nie ma czego syntetyzować.
 */
export function describeSynthesisGaps(coverage: SynthesisCoverage): { empty: boolean; note: string | null } {
  const { days, sleepDates, planDates, reflectionDates, frictionCount, streamCount } = coverage;
  const empty = !sleepDates.length && !planDates.length && !reflectionDates.length && !frictionCount && !streamCount;
  const total = days.length;
  const shortDay = (date: string) => date.slice(5);
  const gaps = ([
    ["Refleksje wieczorne", reflectionDates],
    ["Plan dnia / Power Lista", planDates],
    ["Sen (Oura)", sleepDates],
  ] as const).flatMap(([label, dates]) => {
    const present = new Set(dates);
    const missing = days.filter((day) => !present.has(day));
    if (missing.length * 2 < total) return [];
    return [`• ${label}: ${dates.length} z ${total} dni; bez wpisu: ${missing.map(shortDay).join(", ")}`];
  });
  if (!gaps.length) return { empty, note: null };
  return {
    empty,
    note: `${gaps.join("\n")}\nBrak wpisu to też dane: nazwij w WZORZEC TYGODNIA, w które dni nic nie zapisano i czy pokrywa się to z tarciami albo biometrią. Nie dopowiadaj treści, której nie ma.`,
  };
}

/** Tylko gotowa odpowiedź; `reasoning_content` to robocze notatki modelu i nie wolno ich wysyłać. */
export function extractSynthesisText(result: { content?: string; reasoning_content?: string }): string {
  return result.content?.trim() ?? "";
}
