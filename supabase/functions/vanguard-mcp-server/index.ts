/**
 * @function vanguard-mcp-server
 * @trigger Streamable HTTP MCP with MCP_SERVER_SECRET bearer authentication
 * @role Read-only Sparky tools for daily state and synced calendar
 * @reads vanguard_world_state, oura_daily_summary, daily_wins, daily_win_tasks, vanguard_daily_aggregates, daily_strain, workout_sessions, strava_activities_clean, daily_nutrition, vanguard_calendar
 * @consumer MCP clients
 * @status active
 */
import { getWarsawDateString } from "@vanguard/domain";
import { getVanguardUserId } from "../_shared/constants.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { fetchWorldState } from "../_shared/worldState.ts";
import { readCalendar } from "./calendar.ts";
import { createSparkyMcp } from "./server.ts";

Deno.serve(createSparkyMcp({
  secret: () => Deno.env.get("MCP_SERVER_SECRET"),
  allowedOrigins: () =>
    (Deno.env.get("ALLOWED_ORIGINS") ?? "").split(",").map((origin) =>
      origin.trim()
    ).filter(Boolean),
  today: getWarsawDateString,
  worldState: async (date) => ({
    ...await fetchWorldState(
      createServiceClient(),
      getVanguardUserId(),
      date,
      undefined,
      false,
      false,
    ),
  }),
  calendar: (date, includeTitles) =>
    readCalendar(
      createServiceClient(),
      getVanguardUserId(),
      date,
      includeTitles,
    ),
}));
