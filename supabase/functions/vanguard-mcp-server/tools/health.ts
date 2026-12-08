import { getWarsawDateString, warsawDayBoundsISO } from "@vanguard/domain";
import { z } from "npm:zod@4.4.3";
import { safeExecute } from "../../_shared/supabase.ts";
import { defineTool, page, rangeShape, resolveRange } from "../tool.ts";
import { ownerDb } from "./owner.ts";

const range = z.strictObject(rangeShape);

const sleepRecovery = defineTool({
  name: "get_sleep_recovery",
  title: "Sleep and recovery",
  description:
    "Read daily Oura sleep and readiness (sleep score, hours, HRV, resting HR, temperature deviation, steps) with Sparky's daily strain and recovery for a date range. Missing days mean no data, not zero.",
  input: range,
  run: async (input) => {
    const { from, to } = resolveRange(input, getWarsawDateString());
    const { db, userId } = ownerDb();
    const [oura, strain] = await Promise.all([
      safeExecute(
        db.from("oura_daily_summary").select(
          "date,sleep_score,readiness_score,total_sleep_hours,deep_sleep_hours,rem_sleep_hours,sleep_efficiency,latency_minutes,hrv_avg,rhr_avg,temp_deviation,stress_score,steps,active_calories,bedtime_timestamp,bedtime_end_timestamp",
        ).eq("user_id", userId).gte("date", from).lte("date", to).order(
          "date",
        ),
      ),
      safeExecute(
        db.from("daily_strain").select(
          "date,strain_score,recovery_score,fueling_score,mental_load_score,daily_status,readiness_level,main_limiter,explanation,illness_level",
        ).eq("user_id", userId).gte("date", from).lte("date", to).order(
          "date",
        ),
      ),
    ]);
    return { from, to, time_zone: "Europe/Warsaw", oura, strain };
  },
});

const workouts = defineTool({
  name: "list_workouts",
  title: "Workouts",
  description:
    "List strength sessions (with every logged set) and Strava/Garmin cardio activities in a date range. Distances are metres, durations seconds unless named *_minutes.",
  input: range,
  run: async (input) => {
    const { from, to } = resolveRange(input, getWarsawDateString());
    const { db, userId } = ownerDb();
    const [sessions, cardio] = await Promise.all([
      safeExecute(
        db.from("workout_sessions").select(
          "id,date,workout_day,duration_minutes,session_rpe,session_notes,hr_avg_bpm,hr_peak_bpm,hr_strain_score,exercise_logs(exercise_name,set_number,reps,weight,rpe,rir,notes)",
        ).eq("user_id", userId).gte("date", from).lte("date", to).order(
          "date",
        ).limit(101),
      ),
      safeExecute(
        db.from("strava_activities_clean").select(
          "name,sport_type,start_date,moving_time,elapsed_time,distance,total_elevation_gain,pace_sec_per_km,hr_avg,hr_max,suffer_score,trimp,perceived_exertion,has_pr",
        ).eq("user_id", userId)
          .gte("start_date", warsawDayBoundsISO(from).fromISO)
          .lte("start_date", warsawDayBoundsISO(to).toISO)
          .order("start_date").limit(101),
      ),
    ]);
    const strength = page(sessions, 100);
    const activities = page(cardio, 100);
    return {
      from,
      to,
      strength_sessions: strength.items,
      cardio_activities: activities.items,
      truncated: strength.truncated || activities.truncated,
    };
  },
});

const bodyMetrics = defineTool({
  name: "get_body_metrics",
  title: "Body measurements",
  description:
    "Read weight (kg), circumferences (cm) and body composition (%) entries in a date range.",
  input: range,
  run: async (input) => {
    const { from, to } = resolveRange(input, getWarsawDateString());
    const { db, userId } = ownerDb();
    const entries = await safeExecute(
      db.from("body_metrics").select(
        "date,weight,waist,belly,hips,chest,neck,biceps_l,biceps_r,forearm,thigh,calf,body_fat,muscle_mass,body_water",
      ).eq("user_id", userId).gte("date", from).lte("date", to).order("date"),
    );
    return { from, to, entries };
  },
});

const supplements = defineTool({
  name: "get_supplements",
  title: "Supplements",
  description:
    "Read the active supplement list (ids for log_supplement) and intake logs in a date range.",
  input: range,
  run: async (input) => {
    const { from, to } = resolveRange(input, getWarsawDateString());
    const { db, userId } = ownerDb();
    const [list, logs] = await Promise.all([
      safeExecute(
        db.from("supplements").select("id,name,unit,dose_per_unit,reminder_time")
          .eq("user_id", userId).eq("active", true).order("sort_order"),
      ),
      safeExecute(
        db.from("supplement_logs").select("supplement_id,date,quantity,note")
          .eq("user_id", userId).gte("date", from).lte("date", to).order(
            "date",
          ),
      ),
    ]);
    return { from, to, supplements: list, logs };
  },
});

export const healthTools = [sleepRecovery, workouts, bodyMetrics, supplements];
