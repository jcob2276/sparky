/** Pozy z hantlami i ciężarem ciała: uginanie, wznosy, podciąganie, dipy, pompki, hip thrust. */
import type { StickMotion } from '../../../../lib/health/exerciseStickMap';
import { Limb, Plate3D, Dumbbell3D, Head } from './stickFigureParts';
import { INK, BACK_LIMB, FRONT_LIMB, EQUIP_DARK, SHADOW } from './stickFigureColors';

export default function StickFigureBodyPose({ motion, torsoFill, accent }: { motion: StickMotion; torsoFill: string; accent: string }) {
  switch (motion) {
    case 'curl':
      return (
        <>
          <ellipse cx={32} cy={56} rx={14} ry={2.6} fill={SHADOW} />
          <Limb x1={36} y1={39} x2={38} y2={55} w={5} fill={BACK_LIMB} />
          <Limb x1={37} y1={23} x2={40} y2={34} w={4} fill={BACK_LIMB} />
          <Limb x1={32} y1={39} x2={31} y2={21} w={9} fill={torsoFill} />
          <Limb x1={28} y1={39} x2={27} y2={55} w={5.2} fill={FRONT_LIMB} />
          <Head cx={31} cy={14} r={4.9} fill={torsoFill} />
          <Limb x1={26} y1={23} x2={24} y2={34} w={4.2} fill={FRONT_LIMB} />
          <g className="sf-anim-curl">
            <Limb x1={40} y1={34} x2={45} y2={26} w={3.8} fill={BACK_LIMB} />
            <Dumbbell3D x={46} y={25} angle={-20} accent={accent} />
            <Limb x1={24} y1={34} x2={19} y2={26} w={4.1} fill={FRONT_LIMB} />
            <Dumbbell3D x={18} y={25} angle={20} accent={accent} />
          </g>
        </>
      );

    case 'lateral':
      return (
        <>
          <ellipse cx={32} cy={56} rx={14} ry={2.6} fill={SHADOW} />
          <Limb x1={36} y1={39} x2={38} y2={55} w={5} fill={BACK_LIMB} />
          <Limb x1={32} y1={39} x2={31} y2={21} w={9} fill={torsoFill} />
          <Limb x1={28} y1={39} x2={27} y2={55} w={5.2} fill={FRONT_LIMB} />
          <Head cx={31} cy={14} r={4.9} fill={torsoFill} />
          <g className="sf-anim-lateral">
            <Limb x1={37} y1={23} x2={50} y2={22} w={4} fill={BACK_LIMB} />
            <Dumbbell3D x={51} y={22} accent={accent} />
            <Limb x1={26} y1={23} x2={13} y2={24} w={4.2} fill={FRONT_LIMB} />
            <Dumbbell3D x={12} y={24} accent={accent} />
          </g>
        </>
      );

    case 'pullup':
      return (
        <>
          <line x1={12} y1={10} x2={52} y2={10} stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          <line x1={12} y1={10} x2={52} y2={10} stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
          <g className="sf-anim-pullup">
            <Limb x1={37} y1={24} x2={43} y2={11} w={4} fill={BACK_LIMB} />
            <Limb x1={36} y1={40} x2={38} y2={54} w={4.8} fill={BACK_LIMB} />
            <Limb x1={32} y1={40} x2={32} y2={23} w={9} fill={torsoFill} />
            <Limb x1={28} y1={40} x2={27} y2={55} w={5} fill={FRONT_LIMB} />
            <Head cx={32} cy={16.5} r={4.7} fill={torsoFill} />
            <Limb x1={26} y1={24} x2={21} y2={11} w={4.2} fill={FRONT_LIMB} />
          </g>
        </>
      );

    case 'dip':
      return (
        <>
          <line x1={18} y1={31} x2={18} y2={55} stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <line x1={18} y1={31} x2={18} y2={55} stroke={EQUIP_DARK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1={46} y1={31} x2={46} y2={55} stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <line x1={46} y1={31} x2={46} y2={55} stroke={EQUIP_DARK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1={14} y1={31} x2={24} y2={31} stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
          <line x1={14} y1={31} x2={24} y2={31} stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          <line x1={40} y1={31} x2={50} y2={31} stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
          <line x1={40} y1={31} x2={50} y2={31} stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          <g className="sf-anim-dip">
            <Limb x1={37} y1={23} x2={43} y2={31} w={4} fill={BACK_LIMB} />
            <Limb x1={36} y1={39} x2={37} y2={52} w={4.8} fill={BACK_LIMB} />
            <Limb x1={32} y1={39} x2={32} y2={22} w={9} fill={torsoFill} />
            <Limb x1={28} y1={39} x2={28} y2={52} w={5} fill={FRONT_LIMB} />
            <Head cx={32} cy={15} r={4.7} fill={torsoFill} />
            <Limb x1={26} y1={23} x2={21} y2={31} w={4.2} fill={FRONT_LIMB} />
          </g>
        </>
      );

    case 'pushup':
      return (
        <>
          <ellipse cx={32} cy={53} rx={21} ry={2.4} fill={SHADOW} />
          <g className="sf-anim-pushup">
            <Limb x1={44} y1={38} x2={46} y2={51} w={4} fill={BACK_LIMB} />
            <Limb x1={14} y1={49} x2={42} y2={36} w={7.8} fill={torsoFill} />
            <Head cx={48} cy={32} r={4.7} fill={torsoFill} />
            <Limb x1={41} y1={38} x2={43} y2={51} w={4.3} fill={FRONT_LIMB} />
          </g>
        </>
      );

    case 'hipthrust':
      return (
        <>
          <ellipse cx={32} cy={54} rx={20} ry={2.5} fill={SHADOW} />
          <rect x={10} y={36} width={14} height={15} rx={2} fill={EQUIP_DARK} stroke={INK} strokeWidth="1.1" />
          <g className="sf-anim-hip">
            <Head cx={19} cy={29} r={4.5} fill={torsoFill} />
            <Limb x1={23} y1={35} x2={37} y2={37} w={8.5} fill={torsoFill} />
            <Limb x1={37} y1={37} x2={46} y2={42} w={5.2} fill={FRONT_LIMB} />
            <Limb x1={46} y1={42} x2={47} y2={51} w={4.6} fill={FRONT_LIMB} />
            <Plate3D cx={36} cy={34} rx={3.2} ry={5.8} accent={accent} />
          </g>
        </>
      );
    default:
      return null;
  }
}
