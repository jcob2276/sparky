/** Pozy izolacji i wyciągów: hantle na ławce, rozpiętki, triceps na linkach, odwrotne rozpiętki, ściąganie drążka, pallof. */
import type { StickMotion } from '../../../../lib/health/exerciseStickMap';
import { Bar, Bench, Cable, Dumbbell3D, Head, Limb, Post } from './stickFigureParts';
import { BACK_LIMB, EQUIP_DARK, FRONT_LIMB, INK, SHADOW } from './stickFigureColors';

interface PoseProps { motion: StickMotion; torsoFill: string; accent: string }

/** Leżący na ławce (wspólne dla wyciskania hantli i rozpiętek). */
function LyingBody({ torsoFill }: { torsoFill: string }) {
  return (
    <>
      <ellipse cx={32} cy={55} rx={21} ry={2.6} fill={SHADOW} />
      <Bench />
      <Limb x1={44} y1={39} x2={51} y2={44} w={4.8} fill={BACK_LIMB} />
      <Limb x1={51} y1={44} x2={51} y2={53} w={4.4} fill={BACK_LIMB} />
      <Limb x1={22} y1={38} x2={42} y2={38} w={8.8} fill={torsoFill} />
      <Head cx={15} cy={36.5} r={4.7} fill={torsoFill} />
      <Limb x1={42} y1={39} x2={48} y2={45} w={5} fill={FRONT_LIMB} />
      <Limb x1={48} y1={45} x2={48} y2={54} w={4.5} fill={FRONT_LIMB} />
    </>
  );
}

/** Stojący prosto, twarzą w lewo; ręce dorysowuje poza. */
function StandingBody({ torsoFill, hipX = 32 }: { torsoFill: string; hipX?: number }) {
  return (
    <>
      <ellipse cx={hipX} cy={56} rx={13} ry={2.6} fill={SHADOW} />
      <Limb x1={hipX + 3} y1={39} x2={hipX + 5} y2={55} w={5} fill={BACK_LIMB} />
      <Limb x1={hipX} y1={39} x2={hipX - 1} y2={21} w={9} fill={torsoFill} />
      <Limb x1={hipX - 3} y1={39} x2={hipX - 4} y2={55} w={5.2} fill={FRONT_LIMB} />
      <Head cx={hipX - 1} cy={14} r={4.9} fill={torsoFill} />
    </>
  );
}

export default function StickFigureAccessoryPose({ motion, torsoFill, accent }: PoseProps) {
  switch (motion) {
    case 'dbBench':
      return (
        <>
          <LyingBody torsoFill={torsoFill} />
          <g className="sf-anim-press">
            <Limb x1={30} y1={36} x2={31} y2={21} w={4.2} fill={BACK_LIMB} />
            <Dumbbell3D x={31} y={19} accent={accent} />
            <Limb x1={25} y1={37} x2={25} y2={21} w={4.4} fill={FRONT_LIMB} />
            <Dumbbell3D x={25} y={19} accent={accent} />
          </g>
        </>
      );
    case 'fly':
      return (
        <>
          <LyingBody torsoFill={torsoFill} />
          <g className="sf-anim-press">
            <Limb x1={30} y1={36} x2={40} y2={25} w={4.2} fill={BACK_LIMB} />
            <Dumbbell3D x={42} y={23} angle={45} accent={accent} />
            <Limb x1={25} y1={37} x2={15} y2={26} w={4.4} fill={FRONT_LIMB} />
            <Dumbbell3D x={13} y={24} angle={-45} accent={accent} />
          </g>
        </>
      );
    case 'pushdown':
      return (
        <>
          <Post x={48} y1={6} y2={55} />
          <circle cx={46} cy={9} r={2} fill={accent} />
          <StandingBody torsoFill={torsoFill} hipX={30} />
          <Cable x1={46} y1={9} x2={39} y2={38} />
          <Limb x1={31} y1={23} x2={33} y2={31} w={4} fill={BACK_LIMB} />
          <Limb x1={28} y1={23} x2={30} y2={32} w={4.2} fill={FRONT_LIMB} />
          <g className="sf-anim-press">
            <Limb x1={33} y1={31} x2={39} y2={38} w={3.8} fill={BACK_LIMB} />
            <Limb x1={30} y1={32} x2={37} y2={39} w={4} fill={FRONT_LIMB} />
          </g>
        </>
      );
    case 'overheadExt':
      return (
        <>
          <Post x={50} y1={6} y2={55} />
          <circle cx={48} cy={34} r={2} fill={accent} />
          <StandingBody torsoFill={torsoFill} hipX={30} />
          <Cable x1={48} y1={34} x2={36} y2={15} />
          <Limb x1={31} y1={22} x2={29} y2={9} w={4} fill={BACK_LIMB} />
          <Limb x1={28} y1={22} x2={26} y2={9} w={4.2} fill={FRONT_LIMB} />
          <g className="sf-anim-press">
            <Limb x1={29} y1={9} x2={36} y2={15} w={3.8} fill={BACK_LIMB} />
            <Limb x1={26} y1={9} x2={34} y2={14} w={4} fill={FRONT_LIMB} />
          </g>
        </>
      );
    case 'reverseFly':
      return (
        <>
          <ellipse cx={34} cy={56} rx={14} ry={2.6} fill={SHADOW} />
          <Limb x1={40} y1={36} x2={42} y2={45} w={5} fill={BACK_LIMB} />
          <Limb x1={42} y1={45} x2={42} y2={55} w={4.6} fill={BACK_LIMB} />
          <Limb x1={38} y1={36} x2={23} y2={29} w={9} fill={torsoFill} />
          <Head cx={17} cy={27} r={4.8} fill={torsoFill} />
          <Limb x1={37} y1={36} x2={35} y2={45} w={5.2} fill={FRONT_LIMB} />
          <Limb x1={35} y1={45} x2={37} y2={55} w={4.8} fill={FRONT_LIMB} />
          <g className="sf-anim-press">
            <Limb x1={26} y1={30} x2={33} y2={20} w={4} fill={BACK_LIMB} />
            <Dumbbell3D x={34} y={18} angle={-50} accent={accent} />
            <Limb x1={23} y1={31} x2={14} y2={36} w={4.2} fill={FRONT_LIMB} />
            <Dumbbell3D x={12} y={37} angle={-30} accent={accent} />
          </g>
        </>
      );
    case 'latPulldown':
      return (
        <>
          <ellipse cx={30} cy={56} rx={15} ry={2.4} fill={SHADOW} />
          <Post x={46} y1={4} y2={55} />
          <rect x={26} y={44} width={16} height={4} rx={1.5} fill={EQUIP_DARK} stroke={INK} strokeWidth="1" />
          <Cable x1={32} y1={4} x2={32} y2={13} />
          <Limb x1={31} y1={44} x2={21} y2={45} w={5.4} fill={BACK_LIMB} />
          <Limb x1={21} y1={45} x2={21} y2={55} w={4.6} fill={BACK_LIMB} />
          <Limb x1={33} y1={44} x2={32} y2={27} w={9} fill={torsoFill} />
          <Head cx={31} cy={20} r={4.8} fill={torsoFill} />
          <Limb x1={33} y1={44} x2={23} y2={43} w={5.6} fill={FRONT_LIMB} />
          <Limb x1={23} y1={43} x2={23} y2={54} w={4.8} fill={FRONT_LIMB} />
          <g className="sf-anim-pullup">
            <Bar x1={18} y1={13} x2={46} y2={13} accent={accent} />
            <Limb x1={34} y1={28} x2={40} y2={14} w={4} fill={BACK_LIMB} />
            <Limb x1={29} y1={28} x2={23} y2={14} w={4.2} fill={FRONT_LIMB} />
          </g>
        </>
      );
    case 'pallof':
      return (
        <>
          <Post x={52} y1={14} y2={55} />
          <circle cx={50} cy={27} r={2} fill={accent} />
          <StandingBody torsoFill={torsoFill} hipX={32} />
          <Cable x1={50} y1={27} x2={19} y2={27} />
          <g className="sf-anim-press">
            <Limb x1={34} y1={23} x2={20} y2={27} w={4} fill={BACK_LIMB} />
            <Limb x1={30} y1={23} x2={19} y2={27} w={4.2} fill={FRONT_LIMB} />
          </g>
        </>
      );
    default:
      return null;
  }
}
