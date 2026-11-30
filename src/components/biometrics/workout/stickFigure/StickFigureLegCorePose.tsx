/** Pozy nóg i brzucha: maszyny na nogi, łydki, wykroki, plank, brzuszki, kółko, unoszenie nóg, stanie na rękach, dead bug, russian twist. */
import type { StickMotion } from '../../../../lib/health/exerciseStickMap';
import { Bar, Bench, Cable, Dumbbell3D, Head, Limb, Plate3D, Post } from './stickFigureParts';
import { BACK_LIMB, EQUIP_DARK, FRONT_LIMB, INK, SHADOW } from './stickFigureColors';

interface PoseProps { motion: StickMotion; torsoFill: string; accent: string }

/** Poduszka maszyny / talerz ciężaru w kolorze akcentu. */
function Pad({ x, y, accent }: { x: number; y: number; accent: string }) {
  return <rect x={x - 3} y={y - 2.5} width={6} height={5} rx={2} fill={accent} stroke={INK} strokeWidth="1" />;
}

function LegMachinePose({ motion, torsoFill, accent }: PoseProps) {
  if (motion === 'legCurl') {
    return (
      <>
        <ellipse cx={30} cy={55} rx={21} ry={2.4} fill={SHADOW} />
        <Bench x={8} y={41} w={40} />
        <Limb x1={20} y1={38} x2={12} y2={42} w={4} fill={BACK_LIMB} />
        <Head cx={12} cy={34} r={4.6} fill={torsoFill} />
        <Limb x1={18} y1={37} x2={37} y2={38} w={8.6} fill={torsoFill} />
        <Limb x1={37} y1={38} x2={48} y2={38} w={5.6} fill={FRONT_LIMB} />
        <g className="sf-anim-press">
          <Limb x1={48} y1={38} x2={44} y2={25} w={4.8} fill={FRONT_LIMB} />
          <Pad x={44} y={24} accent={accent} />
        </g>
      </>
    );
  }
  if (motion === 'legExt') {
    return (
      <>
        <ellipse cx={30} cy={55} rx={18} ry={2.4} fill={SHADOW} />
        <rect x={24} y={41} width={16} height={4} rx={1.5} fill={EQUIP_DARK} stroke={INK} strokeWidth="1" />
        <rect x={38} y={22} width={4} height={21} rx={1.5} fill={EQUIP_DARK} stroke={INK} strokeWidth="1" />
        <Post x={32} y1={45} y2={55} />
        <Limb x1={35} y1={40} x2={34} y2={24} w={9} fill={torsoFill} />
        <Head cx={33} cy={17} r={4.8} fill={torsoFill} />
        <Limb x1={33} y1={27} x2={36} y2={39} w={4} fill={BACK_LIMB} />
        <Limb x1={35} y1={40} x2={23} y2={40} w={5.6} fill={FRONT_LIMB} />
        <g className="sf-anim-press">
          <Limb x1={23} y1={40} x2={12} y2={37} w={4.8} fill={FRONT_LIMB} />
          <Pad x={11} y={38} accent={accent} />
        </g>
      </>
    );
  }
  // calf: na stopniu, z hantlami, wspięcie na palce
  return (
    <>
      <ellipse cx={32} cy={56} rx={14} ry={2.4} fill={SHADOW} />
      <rect x={22} y={50} width={22} height={5} rx={1.5} fill={EQUIP_DARK} stroke={INK} strokeWidth="1" />
      <g className="sf-anim-press">
        <Limb x1={34} y1={36} x2={35} y2={49} w={5} fill={BACK_LIMB} />
        <Limb x1={33} y1={36} x2={32} y2={19} w={9} fill={torsoFill} />
        <Head cx={32} cy={12} r={4.8} fill={torsoFill} />
        <Limb x1={30} y1={36} x2={30} y2={49} w={5.2} fill={FRONT_LIMB} />
        <Limb x1={29} y1={21} x2={27} y2={34} w={4.2} fill={FRONT_LIMB} />
        <Dumbbell3D x={27} y={36} angle={90} accent={accent} />
      </g>
    </>
  );
}

function FloorCorePose({ motion, torsoFill, accent }: PoseProps) {
  switch (motion) {
    case 'plank':
      return (
        <>
          <ellipse cx={34} cy={54} rx={21} ry={2.2} fill={SHADOW} />
          <Limb x1={39} y1={42} x2={53} y2={49} w={4.6} fill={BACK_LIMB} />
          <Limb x1={21} y1={40} x2={21} y2={50} w={4} fill={BACK_LIMB} />
          <Limb x1={21} y1={40} x2={39} y2={43} w={8.4} fill={torsoFill} />
          <Head cx={15} cy={38} r={4.6} fill={torsoFill} />
          <Limb x1={39} y1={43} x2={52} y2={50} w={5} fill={FRONT_LIMB} />
          <Limb x1={19} y1={41} x2={19} y2={50} w={4.2} fill={FRONT_LIMB} />
          <Limb x1={19} y1={50} x2={27} y2={50} w={4} fill={FRONT_LIMB} />
        </>
      );
    case 'abWheel':
      return (
        <>
          <ellipse cx={32} cy={55} rx={22} ry={2.2} fill={SHADOW} />
          <g className="sf-anim-press">
            <Limb x1={40} y1={51} x2={52} y2={52} w={4.6} fill={BACK_LIMB} />
            <Limb x1={38} y1={41} x2={40} y2={51} w={5.6} fill={FRONT_LIMB} />
            <Limb x1={38} y1={41} x2={21} y2={38} w={8.6} fill={torsoFill} />
            <Head cx={16} cy={37} r={4.6} fill={torsoFill} />
            <Limb x1={21} y1={39} x2={12} y2={48} w={4.2} fill={FRONT_LIMB} />
            <circle cx={11} cy={50} r={4} fill={accent} stroke={INK} strokeWidth="1.2" />
          </g>
        </>
      );
    case 'deadBug':
      return (
        <>
          <ellipse cx={32} cy={55} rx={22} ry={2.2} fill={SHADOW} />
          <Limb x1={38} y1={49} x2={54} y2={47} w={5} fill={BACK_LIMB} />
          <Limb x1={23} y1={48} x2={11} y2={41} w={4} fill={BACK_LIMB} />
          <Limb x1={20} y1={49} x2={38} y2={49} w={8.4} fill={torsoFill} />
          <Head cx={14} cy={48} r={4.6} fill={torsoFill} />
          <g className="sf-anim-press">
            <Limb x1={38} y1={49} x2={40} y2={37} w={5.4} fill={FRONT_LIMB} />
            <Limb x1={40} y1={37} x2={50} y2={37} w={4.8} fill={FRONT_LIMB} />
            <Limb x1={24} y1={48} x2={24} y2={33} w={4.2} fill={FRONT_LIMB} />
          </g>
        </>
      );
    default:
      // russianTwist: siad w literę V z talerzem
      return (
        <>
          <ellipse cx={34} cy={55} rx={16} ry={2.2} fill={SHADOW} />
          <Limb x1={36} y1={49} x2={46} y2={40} w={5.2} fill={BACK_LIMB} />
          <Limb x1={46} y1={40} x2={54} y2={45} w={4.6} fill={BACK_LIMB} />
          <Limb x1={34} y1={49} x2={26} y2={33} w={9} fill={torsoFill} />
          <Head cx={23} cy={26} r={4.8} fill={torsoFill} />
          <Limb x1={34} y1={49} x2={44} y2={41} w={5.6} fill={FRONT_LIMB} />
          <Limb x1={44} y1={41} x2={52} y2={46} w={5} fill={FRONT_LIMB} />
          <g className="sf-anim-curl">
            <Limb x1={27} y1={35} x2={19} y2={40} w={4.2} fill={FRONT_LIMB} />
            <Plate3D cx={17} cy={40} rx={3} ry={5.4} accent={accent} />
          </g>
        </>
      );
  }
}

export default function StickFigureLegCorePose(props: PoseProps) {
  const { motion, torsoFill, accent } = props;
  switch (motion) {
    case 'legCurl':
    case 'legExt':
    case 'calf':
      return <LegMachinePose {...props} />;
    case 'plank':
    case 'abWheel':
    case 'deadBug':
    case 'russianTwist':
      return <FloorCorePose {...props} />;
    case 'lunge':
      return (
        <>
          <ellipse cx={34} cy={56} rx={17} ry={2.6} fill={SHADOW} />
          <g className="sf-anim-squat">
            <Limb x1={35} y1={35} x2={41} y2={45} w={5.2} fill={BACK_LIMB} />
            <Limb x1={41} y1={45} x2={50} y2={52} w={4.6} fill={BACK_LIMB} />
            <Limb x1={33} y1={35} x2={33} y2={18} w={9} fill={torsoFill} />
            <Head cx={33} cy={11} r={4.8} fill={torsoFill} />
            <Limb x1={31} y1={35} x2={22} y2={41} w={5.6} fill={FRONT_LIMB} />
            <Limb x1={22} y1={41} x2={22} y2={54} w={5} fill={FRONT_LIMB} />
            <Limb x1={30} y1={20} x2={29} y2={33} w={4.2} fill={FRONT_LIMB} />
            <Dumbbell3D x={29} y={35} angle={90} accent={accent} />
          </g>
        </>
      );
    case 'crunch':
      return (
        <>
          <ellipse cx={36} cy={56} rx={16} ry={2.4} fill={SHADOW} />
          <circle cx={26} cy={6} r={2} fill={accent} />
          <Limb x1={38} y1={54} x2={50} y2={54} w={4.6} fill={BACK_LIMB} />
          <Limb x1={37} y1={40} x2={38} y2={54} w={5.6} fill={FRONT_LIMB} />
          <g className="sf-anim-dip">
            <Cable x1={26} y1={6} x2={22} y2={27} />
            <Limb x1={37} y1={40} x2={25} y2={33} w={9} fill={torsoFill} />
            <Head cx={20} cy={34} r={4.6} fill={torsoFill} />
            <Limb x1={26} y1={33} x2={22} y2={27} w={4.2} fill={FRONT_LIMB} />
          </g>
        </>
      );
    case 'legRaise':
      return (
        <>
          <Bar x1={14} y1={8} x2={50} y2={8} accent={accent} />
          <Limb x1={35} y1={20} x2={41} y2={9} w={4} fill={BACK_LIMB} />
          <Limb x1={32} y1={36} x2={32} y2={20} w={9} fill={torsoFill} />
          <Limb x1={29} y1={20} x2={23} y2={9} w={4.2} fill={FRONT_LIMB} />
          <Head cx={32} cy={14} r={4.6} fill={torsoFill} />
          <g className="sf-anim-press">
            <Limb x1={32} y1={37} x2={12} y2={36} w={5.4} fill={FRONT_LIMB} />
          </g>
        </>
      );
    default:
      // handstand: do góry nogami, dłonie na ziemi, głowa między rękami
      return (
        <>
          <ellipse cx={32} cy={56} rx={12} ry={2.2} fill={SHADOW} />
          <g className="sf-anim-press">
            <Limb x1={34} y1={24} x2={36} y2={7} w={4.8} fill={BACK_LIMB} />
            <Limb x1={35} y1={39} x2={40} y2={54} w={4} fill={BACK_LIMB} />
            <Limb x1={32} y1={39} x2={32} y2={23} w={9} fill={torsoFill} />
            <Limb x1={30} y1={24} x2={28} y2={7} w={5} fill={FRONT_LIMB} />
            <Limb x1={29} y1={39} x2={24} y2={54} w={4.2} fill={FRONT_LIMB} />
            <Head cx={32} cy={46} r={4.4} fill={torsoFill} />
          </g>
        </>
      );
  }
}
