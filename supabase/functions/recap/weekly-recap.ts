import { shiftDateStr } from '../_shared/time.ts';
import { APP_NAME } from "@vanguard/domain";
import { createServiceClient, resolveUserScope } from "../_shared/supabase.ts";
import { deepseekChat, parseJsonFromContent } from "../_shared/deepseek.ts";
import { LLM_TASKS } from "../_shared/llm/tasks.ts";
import { gatherWeekFacts } from "./gatherWeekFacts.ts";
import { factsToPrompt } from "./prompts.ts";
import { runMonthlyRecap } from "./monthlyRecap.ts";

export async function runWeeklyRecap(req: Request): Promise<unknown> {
  try {
    const body = await req.json().catch(() => ({}));
    const { userId: scopedUserId } = await resolveUserScope(req, body.userId ?? null);
    const userId = scopedUserId;
    if (!userId) throw new Error("userId required");
    const phase: string = body.phase;
    if (phase !== "before" && phase !== "after" && phase !== "month") throw new Error("phase must be 'before', 'after', or 'month'");

    const db = createServiceClient();
    const apiKey = Deno.env.get("DEEPSEEK_API_KEY") || "";
    if (!apiKey) throw new Error("DEEPSEEK_API_KEY not set");

    // ── PHASE MONTH ─────────────────────────────────────────────────────────
    if (phase === "month") {
      const monthStart: string = body.monthStart;
      if (!monthStart) throw new Error("monthStart required for phase month");
      return await runMonthlyRecap(db, userId, apiKey, monthStart);
    }

    const weekStart: string = body.weekStart;
    if (!weekStart) throw new Error("weekStart required");

    const facts = await gatherWeekFacts(db, userId, weekStart);
    const factsBlock = factsToPrompt(facts);

    // ── PHASE BEFORE ────────────────────────────────────────────────────────
    if (phase === "before") {
      const eightWeeksBack = shiftDateStr(weekStart, -56);
      const prevWeekStart = shiftDateStr(weekStart, -7);

      const [prevReviewsRes, historicalStreamRes] = await Promise.all([
        db.from("weekly_reviews").select("week_start, proud_of, do_differently, sabotage, obligation, week_highlight, week_regret, new_belief, pillar_scores, week_intention, week_goal_cialo, week_goal_duch, week_goal_konto, ai_recap").eq("user_id", userId).gte("week_start", eightWeeksBack).lt("week_start", weekStart).order("week_start"),
        db.from("vanguard_stream").select("timestamp, source, classification, content, importance_score").eq("user_id", userId).gte("timestamp", eightWeeksBack).lt("timestamp", weekStart + "T00:00:00").or("importance_score.gte.5,source.eq.identity_vault").order("importance_score", { ascending: false }).limit(40),
      ]);

      const prevReviews = (prevReviewsRes.data ?? []) as Record<string, unknown>[];
      const lastWeekReview = prevReviews.find((r) => r.week_start === prevWeekStart);

      const lastWeekPlan = lastWeekReview ? [
        lastWeekReview.week_intention && `Intencja: ${lastWeekReview.week_intention}`,
        lastWeekReview.week_goal_cialo && `Cel Ciało: ${lastWeekReview.week_goal_cialo}`,
        lastWeekReview.week_goal_duch && `Cel Duch: ${lastWeekReview.week_goal_duch}`,
        lastWeekReview.week_goal_konto && `Cel Konto: ${lastWeekReview.week_goal_konto}`,
      ].filter(Boolean).join(" · ") : null;

      const reviewHistory = prevReviews.slice(-4).map((r) => {
        const scores = (r.pillar_scores ?? {}) as Record<string, unknown>;
        const parts = [scores.cialo && `Ciało ${scores.cialo}`, scores.duch && `Duch ${scores.duch}`, scores.konto && `Konto ${scores.konto}`, r.obligation && `musi zejść: ${r.obligation}`, r.week_regret && `żałuję: ${r.week_regret}`];
        return parts.length ? `${r.week_start}: ${parts.filter(Boolean).join(" · ")}` : null;
      }).filter(Boolean);

      const historicalVoice = ((historicalStreamRes.data ?? []) as Record<string, unknown>[]).filter((s) => s.source === "identity_vault" || (s.source === "telegram" && String(s.content ?? "").length > 150)).slice(0, 20).map((s) => {
        const d = new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "short", year: "numeric" }).format(new Date(s.timestamp as string));
        return `${d}: ${String(s.content).slice(0, 250)}`;
      });

      const systemPrompt = `Jesteś ${APP_NAME} — prywatny coach użytkownika, znasz go od środka. Piszesz PO POLSKU, wyłącznie w 2. osobie („Ty”: zrobiłeś, kupiłeś, uciekłeś — NIGDY w 3. osobie „Kuba/Jakub zrobił”).
TWOJE ZADANIE: Napisz „Lustro tygodnia” — bezlitosną, precyzyjną syntezę tego, jak żył i działał w tym tygodniu.

STRUKTURA NARRACJI ("narrative" — 3 krótkie akty oddzielone pustą linią \\n\\n, po 2–3 zdania każdy, bez ściany tekstu):
1. Werdykt tygodnia: Główny kontrast między tym, co deklarowałeś (głosówki/plan), a tym, co pokazują twarde liczby.
2. Gdzie uciekłeś: Wymień zadania z Power Listy z nazwy! Wskaż twardo, które zadania konfrontujące z rynkiem i Ciałem (np. diali, sales calls, trening, sauna, KPI) leżały odłogiem, a w które bezpieczne zadania uciekłeś dla pozornego poczucia ruchu.
3. Pętla, która to napędza: Połącz telemetrię telefonu (screen time, nocny ekran), sen (godziny zaśnięcia, dług snu), impulsy (habit_logs) i notatki zamykające dzień (albo ciszę). Zakończ JEDNYM chłodnym zdaniem oddzielającym Ciebie od pętli lub wskazującym konkretny fakt sprawczości (bez lukru, ale tak, by nie uruchamiać spirali wstydu).

ZASADY KRYTYCZNE:
- TARCZA ANTY-WYMÓWKOWA: Każda data, dzień tygodnia i godzina muszą w 100% zgadzać się z danymi poniżej. Jeśli nie masz pewności co do godziny lub dnia tygodnia, użyj ogólniejszego określenia zamiast zgadywać.
- CYTATY 1:1: Cytuj dokładne frazy z głosówek/notatek z datą.
- "longterm_motif": Krótkie równanie powtarzającej się pętli (np. "Wieczorna deklaracja → Nocny trigger → Bezpieczny dzień") + maksymalnie 2 zdania wyjaśnienia mechanizmu (nie powtarzaj listy liczb z Lustra). Null jeśli brak powtarzalności.
- "question": JEDNO ostre pytanie, które NIE prosi o kolejną obietnicę, tylko wymusza konkretną fizyczną barierę środowiskową albo decyzję binarną do wpisania w Kontrakt na nowy tydzień (np. gdzie leży telefon po 22:00, co robisz jako pierwszą rzecz przed 10:00).

Zwróć TYLKO JSON: {"narrative": "...", "longterm_motif": "..." | null, "question": "..."}`;

      const userPrompt = `${factsBlock}\n\nPLAN Z ZESZŁEGO TYGODNIA (${prevWeekStart}): ${lastWeekPlan ?? "(brak planu)"}\n\nHISTORIA OSTATNICH TYGODNI:\n${reviewHistory.join("\n") || "(brak historii)"}\n\nGŁOSÓWKI Z POPRZEDNICH TYGODNI:\n${historicalVoice.join("\n\n") || "(brak)"}`;

      const { content } = await deepseekChat({
        apiKey,
        ...LLM_TASKS.structured,
        maxTokens: 2000,
        temperature: 0.3,
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }]
      });

      const parsed = parseJsonFromContent(content);
      if (!parsed || typeof parsed.narrative !== "string" || typeof parsed.question !== "string") throw new Error(`Invalid AI JSON phase1: ${content.slice(0, 300)}`);

      const phase1 = { narrative: parsed.narrative, longterm_motif: typeof parsed.longterm_motif === "string" ? parsed.longterm_motif : null, question: parsed.question };

      const { data: existing } = await db.from("weekly_reviews").select("ai_recap").eq("user_id", userId).eq("week_start", weekStart).maybeSingle();
      const mergedRecap = { ...(existing?.ai_recap ?? {}), phase1 };
      await db.from("weekly_reviews").upsert({ user_id: userId, week_start: weekStart, ai_recap: mergedRecap }, { onConflict: "user_id,week_start" });

      return { phase1 };
    }

    // ── PHASE AFTER ─────────────────────────────────────────────────────────
    const { data: review } = await db.from("weekly_reviews")
      .select("proud_of, do_differently, sabotage, obligation, week_highlight, week_regret, new_belief, pillar_scores, ai_recap, week_intention, week_goal_cialo, week_goal_duch, week_goal_konto")
      .eq("user_id", userId).eq("week_start", weekStart).maybeSingle();
    if (!review) throw new Error("Brak zapisanej refleksji — zapisz ją najpierw.");

    const scores = review.pillar_scores ?? {};
    const weekPlanLines = [
      review.week_intention && `Intencja: ${review.week_intention}`,
      review.week_goal_cialo && `Cel Ciało: ${review.week_goal_cialo}`,
      review.week_goal_duch && `Cel Duch: ${review.week_goal_duch}`,
      review.week_goal_konto && `Cel Konto: ${review.week_goal_konto}`,
    ].filter(Boolean).join(" · ") || "(brak planu na ten tydzień)";

    const systemPrompt = `Jesteś ${APP_NAME} — prywatny coach Jakuba. Myślisz jak Elon Musk, operujesz z First Principles i Zasadą Pareto 80/20. Piszesz PO POLSKU, bezpośrednio, na "Ty".
ZADANIA:
1. "narrative_check": Skonfrontuj to co Jakub napisał z twardymi danymi (PowerList, telemetria ekranu, Oura, głosówki). Czy nie okłamuje samego siebie? Gdzie jest wąskie gardło? Cytuj jego własne słowa. Max 3-4 zdania.
2. "deepening_questions": dokładnie 3 ostre, bezwzględne pytania First Principles (styl Elona Muska & Pareto 80/20). Zero lania wody. Uderzaj w sedno: co jest iluzją i pozornym ruchem, co jest 20% dźwignią, a co trzeba natychmiast skasować/uprościć.
3. "block5_material": dla każdego filaru (cialo, duch, konto) — JEDNA bezwzględna rekomendacja do planowania NASTĘPNEGO tygodnia oparta o zasadę dźwigni 80/20. Max 2 zdania per filar.
Zwróć TYLKO JSON: {"narrative_check": "...", "deepening_questions": ["...", "...", "..."], "block5_material": {"cialo": "...", "duch": "...", "konto": "..."}}`;

    const weekStep = review.week_intention?.trim() || null;
    const sprintBridge = facts.sprintGoal ? `Sprint: ${facts.sprintGoal} — ten tydzień jeden krok: ${weekStep || "—"}` : null;

    const userPrompt = `${factsBlock}\n\n${facts.monthTheme ? `TEMAT MIESIĄCA: ${facts.monthTheme}\n` : ""}${sprintBridge ? `MOST SPRINT→TYDZIEŃ: ${sprintBridge}\n` : ""}PLAN TEGO TYGODNIA: ${weekPlanLines}\n\nOCENY WŁASNE JAKUBA (1-10): Ciało ${scores.cialo ?? "?"}, Duch ${scores.duch ?? "?"}, Konto ${scores.konto ?? "?"}\n\nQ1 (Dźwignia 80/20 vs pozorny ruch): ${review.do_differently || "(nie wypełnił)"}\nQ2 (First Principles & Unikanie): ${review.sabotage || "(nie wypełnił)"}\nQ3 (Korekta algorytmu / Co usuwam): ${review.new_belief || "(nie wypełnił)"}\n\nNARRACJA (Blok 1): ${review.ai_recap?.phase1?.narrative ?? "(brak)"}`;

    const { content } = await deepseekChat({
      apiKey,
      ...LLM_TASKS.structured,
      maxTokens: 2500,
      temperature: 0.3,
      messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }]
    });

    const parsed = parseJsonFromContent(content);
    if (!parsed || typeof parsed.narrative_check !== "string" || !Array.isArray(parsed.deepening_questions) || !parsed.block5_material) {
      throw new Error(`Invalid AI JSON phase2: ${content.slice(0, 300)}`);
    }

    const phase2 = {
      narrative_check: parsed.narrative_check,
      deepening_questions: parsed.deepening_questions.slice(0, 3).map(String),
      block5_material: { cialo: String((parsed.block5_material as Record<string, unknown>)?.cialo ?? ""), duch: String((parsed.block5_material as Record<string, unknown>)?.duch ?? ""), konto: String((parsed.block5_material as Record<string, unknown>)?.konto ?? "") },
    };

    const { data: existingForMerge } = await db.from("weekly_reviews").select("ai_recap").eq("user_id", userId).eq("week_start", weekStart).maybeSingle();
    const mergedRecap = { ...(existingForMerge?.ai_recap ?? {}), phase2 };
    await db.from("weekly_reviews").upsert({ user_id: userId, week_start: weekStart, ai_recap: mergedRecap }, { onConflict: "user_id,week_start" });

    return { phase2 };
  } catch (err: unknown) {
    console.error("[vanguard-week-recap] error:", err);
    throw err;
  }
}
