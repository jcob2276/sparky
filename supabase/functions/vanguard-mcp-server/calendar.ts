import { warsawDayBoundsISO } from "@vanguard/domain";
import { type createServiceClient, safeExecute } from "../_shared/supabase.ts";

const MAX_EVENTS = 100;

export function calendarBounds(date: string) {
  const followingDay = new Date(`${date}T00:00:00Z`);
  followingDay.setUTCDate(followingDay.getUTCDate() + 1);
  return {
    start: warsawDayBoundsISO(date).fromISO,
    end: warsawDayBoundsISO(followingDay.toISOString().slice(0, 10)).fromISO,
  };
}

export async function readCalendar(
  db: ReturnType<typeof createServiceClient>,
  userId: string,
  date: string,
  includeTitles: boolean,
) {
  const { start, end } = calendarBounds(date);
  const fields = includeTitles
    ? "start_time,end_time,is_all_day,summary"
    : "start_time,end_time,is_all_day";
  const rows = await safeExecute(
    db.from("vanguard_calendar").select(fields)
      .eq("user_id", userId).eq("category", "google_sync")
      .lt("start_time", end).gt("end_time", start)
      .order("start_time").order("id").limit(MAX_EVENTS + 1),
  );
  return {
    date,
    time_zone: "Europe/Warsaw",
    source: "sparky_google_calendar_snapshot",
    read_at: new Date().toISOString(),
    truncated: rows.length > MAX_EVENTS,
    events: rows.slice(0, MAX_EVENTS),
  };
}
