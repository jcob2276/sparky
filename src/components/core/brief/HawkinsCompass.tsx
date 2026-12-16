import { useState } from 'react';
import { HAWKINS_LEVELS, readHawkins, saveHawkins } from '../../../lib/hawkins';
import { getTodayWarsaw } from '../../../lib/date';
import { Pressable } from '../../ui/ControlPrimitives';
import Sheet from '../../ui/Sheet';

const tone = (level: number) => (level >= 350 ? 'text-success' : level >= 200 ? 'text-primary' : 'text-warning');

export default function HawkinsCompass({ userId }: { userId: string }) {
  const today = getTodayWarsaw();
  const [open, setOpen] = useState(false);
  const [, setSaved] = useState(0);
  const current = readHawkins(userId, today);

  const pick = (level: number) => {
    saveHawkins(userId, today, level);
    setSaved(level);
    setOpen(false);
  };

  return (
    <>
      <Pressable
        onClick={() => setOpen(true)}
        className="flex min-h-11 w-full items-center gap-3 rounded-2xl border border-border-custom/60 bg-surface-solid/40 px-4 py-2 text-left cursor-pointer"
      >
        <span className={`ui-num w-9 shrink-0 text-center text-lg font-semibold ${current ? tone(current.level) : 'text-text-muted'}`}>
          {current?.level ?? '?'}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-text-primary">{current?.name ?? 'Gdzie teraz jesteś?'}</span>
          {current && <span className="block text-xs text-text-secondary">{current.hint}</span>}
        </span>
      </Pressable>
      <Sheet open={open} onOpenChange={setOpen} title="Skala Hawkinsa" side="bottom" compact>
        <div className="grid grid-cols-2 gap-2 pb-2">
          {HAWKINS_LEVELS.map((item) => (
            <Pressable
              key={item.level}
              aria-pressed={current?.level === item.level}
              onClick={() => pick(item.level)}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-border-custom/60 px-3 text-left aria-pressed:border-primary cursor-pointer"
            >
              <span className={`ui-num text-sm font-semibold ${tone(item.level)}`}>{item.level}</span>
              <span className="text-sm text-text-primary">{item.name}</span>
            </Pressable>
          ))}
        </div>
      </Sheet>
    </>
  );
}
