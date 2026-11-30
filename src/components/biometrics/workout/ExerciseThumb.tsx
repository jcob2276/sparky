import { useEffect, useRef, useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { useExerciseVisual } from '../../../lib/health/exerciseImages';
import { stickMotionForExercise } from '../../../lib/health/exerciseStickMap';
import StickFigure from './stickFigure/StickFigure';

const BOX = { sm: 'h-10 w-10', md: 'h-14 w-14', lg: 'h-16 w-16', xl: 'h-24 w-24' } as const;

/** Miniatura ćwiczenia: stickman gdy mamy wzorzec ruchu, inaczej zdjęcie / ikona. */
export default function ExerciseThumb({ name, size = 'md' }: { name: string; size?: keyof typeof BOX }) {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const motion = stickMotionForExercise(name);
  const visual = useExerciseVisual(name);
  const [isInView, setIsInView] = useState(() => typeof IntersectionObserver === 'undefined');
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = !motion && visual != null && visual.imageUrl !== failedUrl;
  const animated = motion != null;
  const activeVariant = size === 'lg' || size === 'xl';

  useEffect(() => {
    if (!motion) return;
    const element = rootRef.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.01 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [motion]);

  return (
    <span
      ref={rootRef}
      className={`${BOX[size]} flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border p-0.5 ${
        animated
          ? 'exercise-thumb-stage'
          : 'border-border-custom/60 bg-surface-2'
      }`}
      aria-hidden="true"
    >
      {motion ? (
        <StickFigure motion={motion} animate={isInView} variant={activeVariant ? 'active' : 'thumb'} />
      ) : showImage ? (
        <img
          src={visual.imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(visual.imageUrl)}
          className="h-full w-full object-cover"
        />
      ) : (
        <Dumbbell size={size === 'lg' || size === 'xl' ? 24 : 18} className="text-text-muted" />
      )}
    </span>
  );
}
