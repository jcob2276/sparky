import { getWarsawDateString } from "@vanguard/domain";
import { z } from "npm:zod@4.4.3";
import { safeExecute } from "../../_shared/supabase.ts";
import {
  defineTool,
  derivedUuid,
  requestId,
  ToolInputError,
} from "../tool.ts";
import { insertOnce } from "./capture.ts";
import { ownerDb } from "./owner.ts";

const day = z.iso.date().optional().describe(
  "Europe/Warsaw date (YYYY-MM-DD). Defaults to today.",
);
const grams = z.number().min(0).max(5_000);

const per100 = (value: number | undefined, portion: number, digits = 1) =>
  value == null
    ? null
    : Math.round(value * 100 / portion * 10 ** digits) / 10 ** digits;

const mealItem = z.strictObject({
  name: z.string().trim().min(1).max(160),
  grams: z.number().positive().max(5_000).describe("Portion weight in grams."),
  calories: z.number().min(0).max(10_000).describe("kcal for the whole portion."),
  protein: grams,
  carbs: grams,
  fat: grams,
  fiber: grams.optional(),
  sugar: grams.optional(),
});

const logMeal = defineTool({
  name: "log_meal",
  title: "Log meal",
  description:
    "Log a meal as items with portion grams and macros for the whole portion (your estimate). Sparky marks them as estimates and updates the day's totals. Reuse request_id when retrying.",
  write: "additive",
  input: z.strictObject({
    request_id: requestId,
    date: day,
    meal_type: z.enum(["breakfast", "lunch", "dinner", "snack"]),
    items: z.array(mealItem).min(1).max(20),
  }),
  run: async ({ request_id, date, meal_type, items }) => {
    const { db, userId } = ownerDb();
    const mealDate = date ?? getWarsawDateString();
    for (const [index, item] of items.entries()) {
      const portion = Math.max(1, Math.round(item.grams));
      await safeExecute(db.rpc("add_food_entry", {
        p_user_id: userId,
        p_date: mealDate,
        p_grams: portion,
        p_entry: {
          name: item.name,
          meal_type,
          meal_group_id: request_id,
          request_id: derivedUuid(request_id, index),
          calories: per100(item.calories, portion, 0),
          protein: per100(item.protein, portion),
          carbs: per100(item.carbs, portion),
          fat: per100(item.fat, portion),
          fiber: per100(item.fiber, portion),
          sugar: per100(item.sugar, portion),
          parse_meta: {
            macroSource: "llm_estimate",
            trust_level: "estimated",
            input_mode: "mcp",
            parserVersion: "sparky-mcp-v1",
          },
        },
      }));
    }
    const entries = await safeExecute(
      db.from("daily_food_entries").select("id,name,amount,calories,protein")
        .eq("user_id", userId).eq("meal_group_id", request_id),
    );
    return { date: mealDate, meal_type, entries };
  },
});

async function assertOwned(table: string, label: string, id: string) {
  const { db, userId } = ownerDb();
  const row = await safeExecute(
    db.from(table).select("id").eq("id", id).eq("user_id", userId)
      .maybeSingle(),
  );
  if (!row) throw new ToolInputError(`Unknown ${label} id. Read the ids first.`);
}

const logHabit = defineTool({
  name: "log_habit",
  title: "Log habit",
  description:
    "Mark a habit (id from get_habits) as done or not done on a date. Logging the same day again replaces that day's entry.",
  write: "update",
  input: z.strictObject({
    habit_id: z.uuid(),
    date: day,
    completed: z.boolean().optional().describe("Defaults to true."),
    note: z.string().trim().max(1000).optional(),
  }),
  run: async ({ habit_id, date, completed = true, note }) => {
    await assertOwned("habits", "habit", habit_id);
    const { db, userId } = ownerDb();
    const log = await safeExecute(
      db.from("habit_logs").upsert({
        user_id: userId,
        habit_id,
        date: date ?? getWarsawDateString(),
        completed,
        context_note: note ?? null,
        logged_at: new Date().toISOString(),
      }, { onConflict: "user_id,habit_id,date" })
        .select("habit_id,date,completed,context_note").single(),
    );
    return { log };
  },
});

const logSupplement = defineTool({
  name: "log_supplement",
  title: "Log supplement",
  description:
    "Record a supplement intake (id from get_supplements). Reuse request_id when retrying.",
  write: "additive",
  input: z.strictObject({
    request_id: requestId,
    supplement_id: z.uuid(),
    date: day,
    quantity: z.number().positive().max(100).optional().describe(
      "Units taken. Defaults to 1.",
    ),
    note: z.string().trim().max(500).optional(),
  }),
  run: async (input) => {
    await assertOwned("supplements", "supplement", input.supplement_id);
    return {
      log: await insertOnce("supplement_logs", {
        id: input.request_id,
        supplement_id: input.supplement_id,
        date: input.date ?? getWarsawDateString(),
        quantity: input.quantity ?? 1,
        note: input.note ?? null,
        logged_at: new Date().toISOString(),
      }, "id,supplement_id,date,quantity"),
    };
  },
});

const measure = z.number().positive().max(300);
const percent = z.number().min(0).max(100);
const logBody = defineTool({
  name: "log_body_metrics",
  title: "Log body measurements",
  description:
    "Save weight (kg), circumferences (cm) or body fat (%) for a date. Only the given fields change; other values for that date stay.",
  write: "update",
  input: z.strictObject({
    date: day,
    weight: measure.optional(),
    waist: measure.optional(),
    belly: measure.optional(),
    hips: measure.optional(),
    chest: measure.optional(),
    neck: measure.optional(),
    body_fat: percent.optional(),
  }),
  run: async ({ date, ...values }) => {
    if (Object.keys(values).length === 0) {
      throw new ToolInputError("Provide at least one measurement.");
    }
    const { db, userId } = ownerDb();
    const entry = await safeExecute(
      db.from("body_metrics").upsert({
        user_id: userId,
        date: date ?? getWarsawDateString(),
        ...values,
      }, { onConflict: "user_id,date" })
        .select("date,weight,waist,belly,hips,chest,neck,body_fat")
        .single(),
    );
    return { entry };
  },
});

export const loggingTools = [logMeal, logHabit, logSupplement, logBody];
