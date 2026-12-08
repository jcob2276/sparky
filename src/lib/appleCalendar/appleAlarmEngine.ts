

export interface EKAlarmOption {
  minutes: number;
  label: string;
}

export const ALARM_OPTIONS: EKAlarmOption[] = [
  { minutes: -1, label: 'Brak przypomnienia' },
  { minutes: 0, label: 'W momencie wydarzenia' },
  { minutes: 5, label: '5 minut przed' },
  { minutes: 15, label: '15 minut przed' },
  { minutes: 30, label: '30 minut przed' },
  { minutes: 60, label: '1 godzina przed' },
  { minutes: 120, label: '2 godziny przed' },
  { minutes: 1440, label: '1 dzień przed' },
];

/**
 * Formats a reminder offset in minutes into a localized Polish label.
 */
export function formatAlarmLabel(reminderMinutes: number | null | undefined): string {
  if (reminderMinutes == null || reminderMinutes < 0) return 'Brak przypomnienia';
  const found = ALARM_OPTIONS.find((opt) => opt.minutes === reminderMinutes);
  if (found) return found.label;

  if (reminderMinutes < 60) return `${reminderMinutes} min przed`;
  if (reminderMinutes < 1440) return `${Math.round(reminderMinutes / 60)} godz. przed`;
  return `${Math.round(reminderMinutes / 1440)} dni przed`;
}
