import { FileDown } from 'lucide-react';
import { Pressable } from '../../ui/ControlPrimitives';
import Button from '../../ui/Button';
import { useHaptics } from '../../../hooks/useHaptics';
import { PERIOD_LABELS, type ChroniclePeriod } from '../../../lib/chronicle/periods';

const PERIODS: ChroniclePeriod[] = ['week', 'month', 'sprint', 'year'];

interface Props {
  period: ChroniclePeriod;
  onPeriod: (period: ChroniclePeriod) => void;
  onExport: () => void;
}

/** Okres porównań i eksport; sferę wybiera przełącznik na górze Kroniki. */
export default function ChronicleControls({ period, onPeriod, onExport }: Props) {
  const haptics = useHaptics();
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5" role="group" aria-label="Długość okresu">
        {PERIODS.map((id) => {
          const active = id === period;
          return (
            <Pressable
              key={id}
              aria-pressed={active}
              onClick={() => { haptics.selection(); onPeriod(id); }}
              className={`rounded-full border px-2.5 py-1 text-2xs font-bold ui-interactive active:scale-95 cursor-pointer ${
                active ? 'border-border-strong bg-surface text-text-primary' : 'border-transparent text-text-muted hover:text-text-primary'
              }`}
            >
              {PERIOD_LABELS[id]}
            </Pressable>
          );
        })}
        <span className="flex-1" />
        <Button
          variant="outline"
          size="sm"
          onClick={onExport}
          icon={<FileDown size={12} />}
          className="!h-7 !px-2.5 !text-2xs font-semibold tracking-wide text-primary border-primary/25 bg-primary/10 hover:bg-primary/20 rounded-full shrink-0"
        >
          Eksport
        </Button>
      </div>
    </div>
  );
}
