import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../../ui/Button';
import { Pressable } from '../../ui/ControlPrimitives';
import {
  monthLabel,
  weekMon,
} from '../calendarHelpers';
import { WMO_WEATHER_DESC, getWMOWeatherIcon } from '../CalendarWeather';
import { renderTimeGutter, renderDayColumn, renderAllDayTodos } from './CalendarGridColumns';
import { AllDayStrip } from './AllDayStrip';
import { formatLongDateWarsaw, formatWarsawDate, formatWeekdayWarsaw, shiftDateStr } from '../../../lib/date';
import type { CalRow } from '../calendarHelpers';
import type { CalendarTodo } from '../hooks/useCalendarTodos';
import type { WeatherState } from '../hooks/useCalendarWeather';
import type { GoalChip } from './types';

const WEEKDAYS = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nd'];

interface CalendarDayViewProps {
  selectedDay: string;
  setSelectedDay: (day: string) => void;
  setWeekStart: (start: string) => void;
  weather: WeatherState | null | undefined;
  today: string;
  dragSelect: {
    day: string;
    startMin: number;
    currentMin: number;
  } | null;
  goalChipFor: (sectionId: string | null) => GoalChip;
  completedTodoIds: Set<string>;
  getEventsForDay: (day: string) => CalRow[];
  todosForDay: (day: string) => CalendarTodo[];
  handleColumnMouseDown: (day: string, e: React.MouseEvent) => void;
  handleColumnMouseMove: (day: string, e: React.MouseEvent) => void;
  handleEventMouseDown: (ev: CalRow, e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>, action: 'move' | 'resize') => void;
  handleEventContextMenu?: (ev: CalRow, e: React.MouseEvent) => void;
  handleToggleTodo: (id: string) => void;
  setEditingTodo: (todo: CalendarTodo | null) => void;
  setEditingTodoTitle: (title: string) => void;
  setToastMessage: (msg: string) => void;
  setSaving: (saving: boolean) => void;
  scheduleTodoAt: (todo: { id: string }, day: string, startMin: number, duration: number) => Promise<unknown>;
  handleEventClick?: (ev: CalRow) => void;
  gridRef: React.RefObject<HTMLDivElement | null>;
}

export const CalendarDayView: React.FC<CalendarDayViewProps> = ({
  selectedDay,
  setSelectedDay,
  setWeekStart,
  weather,
  today,
  dragSelect,
  goalChipFor,
  completedTodoIds,
  getEventsForDay,
  todosForDay,
  handleColumnMouseDown,
  handleColumnMouseMove,
  handleEventMouseDown,
  handleEventContextMenu,
  handleToggleTodo,
  setEditingTodo,
  setEditingTodoTitle,
  setToastMessage,
  setSaving,
  scheduleTodoAt,
  handleEventClick,
  gridRef,
}) => {
  const monday = weekMon(selectedDay);
  const days = Array.from({ length: 7 }, (_, index) => shiftDateStr(monday, index));
  const selectDay = (day: string) => {
    setSelectedDay(day);
    setWeekStart(weekMon(day));
  };
  const untimedTodos = todosForDay(selectedDay).filter((t) => !t.scheduled_time);
  const allDayEvents = getEventsForDay(selectedDay).filter((ev) => ev.is_all_day);
  const tomorrow = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return formatWarsawDate(d);
  })();
  const showHourlyWeather = selectedDay === today || selectedDay === tomorrow;
  const gutterWidth = showHourlyWeather ? 72 : 44;

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <nav aria-label="Dni tygodnia" className="calendar-week-strip grid shrink-0 grid-cols-7 border-b border-border-custom/30 px-2 sm:px-4">
        {days.map((day, index) => {
          const selected = day === selectedDay;
          return (
            <Pressable key={day} onClick={() => selectDay(day)}
              aria-label={`${formatWeekdayWarsaw(day)}, ${formatLongDateWarsaw(day)}`}
              aria-current={selected ? 'date' : undefined}
              className={`mx-auto flex min-h-11 w-full max-w-14 flex-col items-center justify-center gap-0.5 rounded-xl text-sm ${selected ? 'bg-primary/10 font-semibold text-primary' : day === today ? 'text-primary' : 'text-text-secondary'}`}>
              <span className="text-xs">{WEEKDAYS[index]}</span>
              <span>{Number(day.slice(-2))}</span>
            </Pressable>
          );
        })}
      </nav>
      <div className="calendar-period-header flex items-center justify-between px-4 py-1.5 border-b border-border-custom/20 select-none bg-surface-solid/10 backdrop-blur-xs">
        <Button
          variant="ghost"
          onClick={() => {
            const d = shiftDateStr(selectedDay, -1);
            setSelectedDay(d);
            setWeekStart(weekMon(d));
          }}
          icon={<ChevronLeft size={16} className="text-text-muted" />}
          aria-label="Poprzedni dzień"
          className="min-h-9 min-w-9 p-2 rounded-full hover:bg-surface-solid active:scale-[0.96] transition-[transform,background-color] duration-150"
        />
        <div className="text-center flex flex-col items-center">
          <div className="relative">
            <p className="text-sm font-semibold text-text-primary">{monthLabel(selectedDay)}</p>
            {selectedDay !== today && (
              <Button
                variant="ghost"
                onClick={() => {
                  setSelectedDay(today);
                  setWeekStart(weekMon(today));
                }}
                aria-label="Wróć do dziś"
                className="absolute left-full top-1/2 ml-2 -translate-y-1/2 text-2xs text-primary font-semibold px-2 py-0.5 rounded-full bg-primary/10 hover:bg-primary/15 active:scale-[0.96] ui-interactive"
              >
                Dziś
              </Button>
            )}
          </div>
          {weather?.daily?.[selectedDay] && (
            <div className="flex items-center gap-1 mt-0.5 text-xs font-medium text-text-muted cursor-help" title={WMO_WEATHER_DESC[weather.daily[selectedDay].weatherCode]}>
              {getWMOWeatherIcon(weather.daily[selectedDay].weatherCode, 12)}
              <span>{weather.daily[selectedDay].tempMax}°C / {weather.daily[selectedDay].tempMin}°C</span>
            </div>
          )}
        </div>
        <Button
          variant="ghost"
          onClick={() => {
            const d = shiftDateStr(selectedDay, 1);
            setSelectedDay(d);
            setWeekStart(weekMon(d));
          }}
          icon={<ChevronRight size={16} className="text-text-muted" />}
          aria-label="Następny dzień"
          className="min-h-9 min-w-9 p-2 rounded-full hover:bg-surface-solid active:scale-[0.96] transition-[transform,background-color] duration-150"
        />
      </div>
      <AllDayStrip
        days={[selectedDay]}
        allDayByDay={[allDayEvents]}
        gutterWidth={gutterWidth}
        onEventClick={(ev) => handleEventClick?.(ev)}
      />
      {renderAllDayTodos({
        days: [selectedDay],
        untimedByDay: [untimedTodos],
        goalChipFor,
        completedTodoIds,
        handleToggleTodo,
        setEditingTodo,
        setEditingTodoTitle,
        setToastMessage,
      })}
      <div ref={gridRef} className="min-h-0 flex-1 touch-pan-y overscroll-contain overflow-y-auto pb-16 sm:pb-4">
        <div key={selectedDay} className="calendar-day-timeline flex pt-3">
          {renderTimeGutter({ dayKey: selectedDay, weather })}
          <div data-day-col={selectedDay} className="flex-1 relative">
            {renderDayColumn({
              day: selectedDay,
              today,
              dayEvents: getEventsForDay(selectedDay).filter((ev) => !ev.is_all_day),
              dayTodos: todosForDay(selectedDay).filter((t) => t.scheduled_time),
              dragSelect,
              goalChipFor,
              completedTodoIds,
              handleColumnMouseDown,
              handleColumnMouseMove,
              handleEventMouseDown,
              handleEventContextMenu,
              handleEventClick,
              handleToggleTodo,
              setEditingTodo,
              setEditingTodoTitle,
              setToastMessage,
              setSaving,
              scheduleTodoAt,
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
