import { useEffect, useRef } from 'react';
import { Flame, Scale, Trash2, Minus, Repeat2, SlidersHorizontal, ArrowRightLeft } from 'lucide-react';
import { Pressable } from '../../ui/ControlPrimitives';

interface Props {
  canPlates: boolean;
  onClose: () => void;
  onWarmup: () => void;
  onPlates: () => void;
  onRemoveSet: () => void;
  onSwap?: () => void;
  alternatives?: string[];
  onSwapTo?: (name: string) => void;
  onOpenSettings?: () => void;
  onRemove: () => void;
}

const TRIGGER_SELECTOR = '[aria-label="Więcej opcji ćwiczenia"]';

/** Rzadko potrzebne akcje ćwiczenia schowane w jednym menu, żeby karta zostawała prosta. */
export default function LiveExerciseMenu({ canPlates, onClose, onWarmup, onPlates, onRemoveSet, onSwap, alternatives = [], onSwapTo, onOpenSettings, onRemove }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // Zamykanie po stuknięciu obok i klawiszem Esc — bez nakładki na cały ekran, która przykrywała pozycje menu.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target || ref.current?.contains(target) || target.closest(TRIGGER_SELECTOR)) return;
      onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const item = 'flex h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold text-text-primary hover:bg-surface-2';
  const run = (action: () => void) => () => {
    onClose();
    action();
  };
  return (
    <div ref={ref} role="menu" className="absolute right-0 top-11 z-[var(--z-modal)] w-64 rounded-lg border border-border-custom bg-surface-solid p-1.5 shadow-lg">
      <Pressable role="menuitem" onClick={run(onWarmup)} className={item}><Flame size={16} className="text-warning" /> Dodaj rozgrzewkę</Pressable>
      {canPlates && <Pressable role="menuitem" onClick={run(onPlates)} className={item}><Scale size={16} className="text-primary" /> Talerze na sztandze</Pressable>}
      <Pressable role="menuitem" onClick={run(onRemoveSet)} className={item}><Minus size={16} className="text-text-muted" /> Usuń ostatnią serię</Pressable>
      {onSwapTo && alternatives.map((alt) => (
        <Pressable key={alt} role="menuitem" onClick={run(() => onSwapTo(alt))} className={item}>
          <ArrowRightLeft size={16} className="shrink-0 text-primary" /> <span className="truncate">Zamień na: {alt}</span>
        </Pressable>
      ))}
      {onSwap && <Pressable role="menuitem" onClick={run(onSwap)} className={item}><Repeat2 size={16} className="text-primary" /> {alternatives.length ? 'Zamień na inne…' : 'Zamień ćwiczenie'}</Pressable>}
      {onOpenSettings && <Pressable role="menuitem" onClick={run(onOpenSettings)} className={item}><SlidersHorizontal size={16} className="text-text-secondary" /> Ustawienia ćwiczenia</Pressable>}
      <Pressable role="menuitem" onClick={run(onRemove)} className={`${item} !text-danger`}><Trash2 size={16} /> Usuń ćwiczenie</Pressable>
    </div>
  );
}
