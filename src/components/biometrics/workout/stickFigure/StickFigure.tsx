/**
 * @file StickFigure.tsx
 * @role Stylizowane figurki 3D w rzucie 3/4 (cel-shading + obrys + kontrast lewa/prawa + niebieskie ciężary).
 */
import { useId, type CSSProperties } from 'react';
import type { StickMotion } from '../../../../lib/health/exerciseStickMap';
import { stickProfile } from '../../../../lib/health/exerciseStickProfile';
import StickFigureBarbellPose from './StickFigureBarbellPose';
import StickFigureBodyPose from './StickFigureBodyPose';

interface Props {
  motion: StickMotion;
  animate?: boolean;
  variant?: 'thumb' | 'active';
  label?: string;
}

const BARBELL_MOTIONS: ReadonlySet<StickMotion> = new Set<StickMotion>(['deadlift', 'squat', 'bench', 'ohp', 'row']);

function PoseContent(props: { motion: StickMotion; torsoFill: string; accent: string }) {
  return BARBELL_MOTIONS.has(props.motion) ? <StickFigureBarbellPose {...props} /> : <StickFigureBodyPose {...props} />;
}

/** Wycentrowany manekin 3D w rzucie 3/4 z czarnym obrysem i niebieskimi ciężarami. */
export default function StickFigure({ motion, animate = true, variant = 'thumb', label }: Props) {
  const id = useId().replace(/[:]/g, '');
  const profile = stickProfile(motion);
  const style = { '--sf-dur': `${profile.durationMs}ms` } as CSSProperties;

  return (
    <svg
      className="sf-root"
      data-motion={motion}
      data-variant={variant}
      data-animate={animate ? 'true' : 'false'}
      // Miniatura: ciaśniejszy kadr, żeby figurka wypełniała kafelek jak ikona.
      viewBox={variant === 'thumb' ? '5 5 54 54' : '0 0 64 64'}
      style={style}
      role="img"
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <linearGradient id={`sf-torso-${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="64" y2="64">
          <stop offset="0%" stopColor="var(--sf-torso-from)" />
          <stop offset="100%" stopColor="var(--sf-torso-to)" />
        </linearGradient>
        <linearGradient id={`sf-accent-${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="64" y2="64">
          <stop offset="0%" stopColor="var(--sf-accent-from)" />
          <stop offset="100%" stopColor="var(--sf-accent-to)" />
        </linearGradient>
      </defs>
      <PoseContent
        motion={motion}
        torsoFill={`url(#sf-torso-${id})`}
        accent={`url(#sf-accent-${id})`}
      />
    </svg>
  );
}
