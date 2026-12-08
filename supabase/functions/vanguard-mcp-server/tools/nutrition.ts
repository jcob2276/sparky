import { getWarsawDateString } from "@vanguard/domain";
import { z } from "npm:zod@4.4.3";
import { safeExecute } from "../../_shared/supabase.ts";
import { defineTool, rangeShape, resolveRange } from "../tool.ts";
import { ownerDb } from "./owner.ts";

const nutritionDays = defineTool({
  name: "get_nutrition",
  title: "Nutrition by day",
  description:
    "Read daily intake totals (kcal, protein, carbs, fat, fiber, sugar, food quality) with Sparky's targets (kcal, protein floor, fat, carbs) for a date range. A day with few logged meals is under-logged, not a fast.",
  input: z.strictObject(rangeShape),
  run: async (input) => {
    const { from, to } = resolveRange(input, getWarsawDateString());
    const { db, userId } = ownerDb();
    const [totals, targets] = await Promise.all([
      safeExecute(
        db.from("daily_nutrition").select(
          "date,calories,protein,carbs,fat,fiber,sugar,saturated_fat,avg_food_quality",
        ).eq("user_id", userId).gte("date", from).lte("date", to).order(
          "date",
        ),
      ),
      safeExecute(
        db.from("nutrition_targets").select(
          "date,target_kcal,protein_floor_g,target_fat_g,target_carbs_g,est_maintenance_kcal,weight_trend_kg_per_week",
        ).eq("user_id", userId).gte("date", from).lte("date", to).order(
          "date",
        ),
      ),
    ]);
    return { from, to, totals, targets };
  },
});

const foodEntries = defineTool({
  name: "list_food_entries",
  title: "Meals on a day",
  description:
    "List every food entry logged on one Europe/Warsaw date, with portion, macros and meal type.",
  input: z.strictObject({
    date: z.iso.date().optional().describe(
      "Europe/Warsaw date (YYYY-MM-DD). Defaults to today.",
    ),
  }),
  run: async ({ date }) => {
    const day = date ?? getWarsawDateString();
    const { db, userId } = ownerDb();
    const entries = await safeExecute(
      db.from("daily_food_entries").select(
        "id,meal_type,name,amount,calories,protein,carbs,fat,fiber,sugar,logged_at,meal_group_id",
      ).eq("user_id", userId).eq("date", day).order("logged_at", {
        nullsFirst: false,
      }).order("created_at").limit(200),
    );
    return { date: day, entries };
  },
});

export const nutritionTools = [nutritionDays, foodEntries];
