import { getWarsawDateString, warsawDayBoundsISO } from "@vanguard/domain";
import { z } from "npm:zod@4.4.3";
import { safeExecute } from "../../_shared/supabase.ts";
import { defineTool, page, rangeShape, resolveRange } from "../tool.ts";
import { noteText, searchWords } from "./notes.ts";
import { ownerDb } from "./owner.ts";

const noteFields = "id,title,content,tags,is_pinned,updated_at";

const searchNotes = defineTool({
  name: "search_notes",
  title: "Search notes",
  description:
    "Search Sparky notes by words in the title or body (every word must appear), newest first. Without a query it lists recent notes. Bodies come as plain text, cut at 2000 characters. Locked notes are never returned.",
  input: z.strictObject({
    query: z.string().trim().max(200).optional(),
    limit: z.int().min(1).max(50).optional().describe("Defaults to 20."),
  }),
  run: async ({ query, limit = 20 }) => {
    const { db, userId } = ownerDb();
    let request = db.from("vanguard_notes").select(noteFields)
      .eq("user_id", userId).is("deleted_at", null).eq("is_locked", false)
      .eq("is_archived", false);
    const words = searchWords(query ?? "").map((word) =>
      `or(title.ilike.*${word}*,content.ilike.*${word}*)`
    );
    if (words.length) request = request.or(`and(${words.join(",")})`);
    const rows = await safeExecute(
      request.order("updated_at", { ascending: false }).limit(limit + 1),
    );
    const { items, truncated } = page(rows, limit);
    const notes = (items as { content: string | null }[]).map((note) => ({
      ...note,
      ...noteText(note.content),
    }));
    return { notes, truncated };
  },
});

const habits = defineTool({
  name: "get_habits",
  title: "Habits",
  description:
    "Read tracked habits (ids for log_habit) and their daily logs in a date range.",
  input: z.strictObject(rangeShape),
  run: async (input) => {
    const { from, to } = resolveRange(input, getWarsawDateString());
    const { db, userId } = ownerDb();
    const [list, logs] = await Promise.all([
      safeExecute(
        db.from("habits").select("id,name,is_positive").eq("user_id", userId)
          .order("created_at"),
      ),
      safeExecute(
        db.from("habit_logs").select("habit_id,date,completed,context_note")
          .eq("user_id", userId).gte("date", from).lte("date", to).order(
            "date",
          ),
      ),
    ]);
    return { from, to, habits: list, logs };
  },
});

const goals = defineTool({
  name: "get_goals",
  title: "Goals and KPIs",
  description:
    "Read life goals per pillar (body, spirit, account), weekly KPIs with targets, and the last 12 weeks of KPI values.",
  input: z.strictObject({}),
  run: async () => {
    const { db, userId } = ownerDb();
    const [life, kpis, entries] = await Promise.all([
      safeExecute(
        db.from("life_goals").select(
          "goal_cialo,goal_duch,goal_konto,date_cialo,date_duch,date_konto,anti_goal_cialo,anti_goal_duch,anti_goal_konto,bhag_pillar",
        ).eq("user_id", userId).maybeSingle(),
      ),
      safeExecute(
        db.from("goal_kpis").select("id,pillar,name,unit,target,higher_is_better")
          .eq("user_id", userId).order("sort_order"),
      ),
      safeExecute(
        db.from("kpi_entries").select("kpi_id,week_start,value")
          .eq("user_id", userId).order("week_start", { ascending: false })
          .limit(200),
      ),
    ]);
    const weeks = [...new Set(entries.map((e: { week_start: string }) => e.week_start))]
      .slice(0, 12);
    return {
      life_goals: life,
      kpis,
      kpi_entries: entries.filter((e: { week_start: string }) =>
        weeks.includes(e.week_start)
      ),
    };
  },
});

const reviews = defineTool({
  name: "get_reviews",
  title: "Weekly and monthly reviews",
  description:
    "Read the most recent weekly and monthly reviews the owner wrote, including intentions, highlights and pillar scores.",
  input: z.strictObject({
    limit: z.int().min(1).max(12).optional().describe("Reviews of each kind. Defaults to 4."),
  }),
  run: async ({ limit = 4 }) => {
    const { db, userId } = ownerDb();
    const [weekly, monthly] = await Promise.all([
      safeExecute(
        db.from("weekly_reviews").select(
          "week_start,week_highlight,proud_of,sabotage,do_differently,bottleneck,new_belief,week_regret,week_intention,week_commitment,week_goal_cialo,week_goal_duch,week_goal_konto,pillar_scores,review_completed_at",
        ).eq("user_id", userId).order("week_start", { ascending: false })
          .limit(limit),
      ),
      safeExecute(
        db.from("monthly_reviews").select(
          "month_start,month_theme,pattern_note,leverage_note,correction_note,carry_over,goal_cialo,goal_duch,goal_konto,pillar_scores,completed_at",
        ).eq("user_id", userId).order("month_start", { ascending: false })
          .limit(limit),
      ),
    ]);
    return { weekly, monthly };
  },
});

const journal = defineTool({
  name: "read_journal",
  title: "Journal stream",
  description:
    "Read the owner's own journal entries (Telegram, app and MCP captures) in a date range, oldest first. System-generated entries are excluded.",
  input: z.strictObject(rangeShape),
  run: async (input) => {
    const { from, to } = resolveRange(input, getWarsawDateString());
    const { db, userId } = ownerDb();
    const rows = await safeExecute(
      db.from("vanguard_stream").select("id,timestamp,source,content,category,tags")
        .eq("user_id", userId).eq("origin", "user")
        .gte("timestamp", warsawDayBoundsISO(from).fromISO)
        .lte("timestamp", warsawDayBoundsISO(to).toISO)
        .order("timestamp").limit(301),
    );
    const { items, truncated } = page(rows, 300);
    return { from, to, entries: items, truncated };
  },
});

export const lifeTools = [searchNotes, habits, goals, reviews, journal];
