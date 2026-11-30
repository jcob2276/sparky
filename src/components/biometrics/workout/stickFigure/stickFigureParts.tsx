/** Klocki figurek ćwiczeń: kończyny, głowa, talerze i hantle z obrysem (cel-shading). */
import { BAR, EQUIP_DARK, HANDLE, INK, PLATE_SHINE } from './stickFigureColors';

/** Kapsuła kończyny z wyraźnym czarnym obrysem (cel-shading). */
export function Limb({
  x1, y1, x2, y2, w = 5.4, fill,
}: {
  x1: number; y1: number; x2: number; y2: number; w?: number; fill: string;
}) {
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={w + 2} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={fill} strokeWidth={w} strokeLinecap="round" />
    </g>
  );
}

/** Talerz 3D (elipsa w rzucie 3/4, jak na referencji Deadlift / Squat). */
export function Plate3D({ cx, cy, rx = 3.2, ry = 6.2, accent }: { cx: number; cy: number; rx?: number; ry?: number; accent: string }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx + 0.9} ry={ry + 0.9} fill={INK} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={accent} />
      <ellipse cx={cx - rx * 0.25} cy={cy - ry * 0.2} rx={rx * 0.35} ry={ry * 0.35} fill={PLATE_SHINE} opacity="0.7" />
    </g>
  );
}

export function Dumbbell3D({ x, y, angle = 0, accent }: { x: number; y: number; angle?: number; accent: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <line x1={-5} y1={0} x2={5} y2={0} stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <line x1={-5} y1={0} x2={5} y2={0} stroke={HANDLE} strokeWidth="1.8" strokeLinecap="round" />
      <rect x={-6.5} y={-3.6} width={3.6} height={7.2} rx={1.2} fill={accent} stroke={INK} strokeWidth="1" />
      <rect x={2.9} y={-3.6} width={3.6} height={7.2} rx={1.2} fill={accent} stroke={INK} strokeWidth="1" />
    </g>
  );
}

export function Head({ cx, cy, r = 5, fill }: { cx: number; cy: number; r?: number; fill: string }) {
  return <circle cx={cx} cy={cy} r={r} fill={fill} stroke={INK} strokeWidth="1.2" />;
}

/** Ławka w rzucie 3/4 (blat + dwie nogi). */
export function Bench({ x = 12, y = 41, w = 38 }: { x?: number; y?: number; w?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={5} rx={2} fill={EQUIP_DARK} stroke={INK} strokeWidth="1.1" />
      <Post x={x + 6} y1={y + 5} y2={54} />
      <Post x={x + w - 6} y1={y + 5} y2={54} />
    </g>
  );
}

/** Pionowy słupek sprzętu (nogi ławki, stojak wyciągu, poręcze). */
export function Post({ x, y1, y2 }: { x: number; y1: number; y2: number }) {
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={EQUIP_DARK} strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

/** Linka wyciągu: cienka, jasna, z obrysem. */
export function Cable({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={BAR} strokeWidth="0.9" strokeLinecap="round" />
    </g>
  );
}

/** Drążek / gryf w poziomie z obrysem. */
export function Bar({ x1, y1, x2, y2, accent }: { x1: number; y1: number; x2: number; y2: number; accent?: string }) {
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={accent ?? BAR} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}
