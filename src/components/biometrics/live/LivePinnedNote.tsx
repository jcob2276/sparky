import { Pin } from 'lucide-react';
import { Pressable } from '../../ui/ControlPrimitives';

/** Przypięta notatka ćwiczenia widoczna nad seriami; stuknięcie otwiera ustawienia, żeby ją zmienić. */
export default function LivePinnedNote({ note, onEdit }: { note: string; onEdit?: () => void }) {
  return (
    <div className="px-3 pb-2">
      <Pressable
        onClick={onEdit}
        disabled={!onEdit}
        aria-label={`Notatka: ${note}. Edytuj`}
        className="flex w-full items-start gap-2 rounded-xl bg-primary/10 px-3 py-2 text-left"
      >
        <Pin size={13} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <span className="whitespace-pre-line text-xs font-medium text-text-primary">{note}</span>
      </Pressable>
    </div>
  );
}
