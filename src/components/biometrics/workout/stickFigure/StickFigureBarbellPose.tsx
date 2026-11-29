/** Pozy ze sztangą: martwy ciąg, przysiad, wyciskanie na ławce i nad głowę, wiosłowanie. */
import type { StickMotion } from '../../../../lib/health/exerciseStickMap';
import { Limb, Plate3D, Head } from './stickFigureParts';
import { INK, BACK_LIMB, FRONT_LIMB, EQUIP_DARK, BAR, SHADOW } from './stickFigureColors';

export default function StickFigureBarbellPose({ motion, torsoFill, accent }: { motion: StickMotion; torsoFill: string; accent: string }) {
  switch (motion) {
    case 'deadlift':
      // Dokładnie jak 3. screen: lekki rzut 3/4, pochylony tułów, sztanga nisko z niebieskimi talerzami
      return (
        <>
          <ellipse cx={33} cy={55} rx={19} ry={3.2} fill={SHADOW} />
          <g className="sf-anim-lift">
            {/* Tylna noga i ręka (ciemnoszare) */}
            <Limb x1={35} y1={34} x2={41} y2={42} w={5.2} fill={BACK_LIMB} />
            <Limb x1={41} y1={42} x2={40} y2={53} w={4.6} fill={BACK_LIMB} />
            <Limb x1={38} y1={24} x2={41} y2={46} w={4.2} fill={BACK_LIMB} />
            {/* Tułów w pochyleniu */}
            <Limb x1={31} y1={35} x2={26} y2={23} w={9.5} fill={torsoFill} />
            <Head cx={25} cy={16} r={5.1} fill={torsoFill} />
            {/* Przednia noga i ręka (jasne) */}
            <Limb x1={29} y1={35} x2={24} y2={43} w={5.4} fill={FRONT_LIMB} />
            <Limb x1={24} y1={43} x2={25} y2={54} w={4.8} fill={FRONT_LIMB} />
            <Limb x1={27} y1={24} x2={24} y2={47} w={4.4} fill={FRONT_LIMB} />
          </g>
          <g className="sf-anim-bar-down">
            <line x1={12} y1={49} x2={52} y2={47} stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
            <line x1={12} y1={49} x2={52} y2={47} stroke={BAR} strokeWidth="1.8" strokeLinecap="round" />
            <Plate3D cx={14} cy={49} rx={3.4} ry={6.5} accent={accent} />
            <Plate3D cx={50} cy={47} rx={3.1} ry={6} accent={accent} />
          </g>
        </>
      );

    case 'squat':
      // Jak Barbell Back Squat na 2. screenie: rzut 3/4, sztanga na barkach, talerze po obu stronach
      return (
        <>
          <ellipse cx={32} cy={56} rx={16} ry={3} fill={SHADOW} />
          <g className="sf-anim-squat">
            {/* Tylna noga i ręka */}
            <Limb x1={36} y1={37} x2={41} y2={45} w={5.2} fill={BACK_LIMB} />
            <Limb x1={41} y1={45} x2={39} y2={55} w={4.6} fill={BACK_LIMB} />
            <Limb x1={38} y1={22} x2={44} y2={19} w={4} fill={BACK_LIMB} />
            {/* Tułów */}
            <Limb x1={31} y1={37} x2={29} y2={21} w={9.5} fill={torsoFill} />
            <Head cx={29} cy={13.5} r={5} fill={torsoFill} />
            {/* Przednia noga */}
            <Limb x1={29} y1={37} x2={23} y2={45} w={5.4} fill={FRONT_LIMB} />
            <Limb x1={23} y1={45} x2={26} y2={55} w={4.8} fill={FRONT_LIMB} />
            {/* Sztanga na barkach */}
            <line x1={11} y1={21} x2={53} y2={18} stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
            <line x1={11} y1={21} x2={53} y2={18} stroke={BAR} strokeWidth="1.6" strokeLinecap="round" />
            <Plate3D cx={13} cy={21} rx={3} ry={5.8} accent={accent} />
            <Plate3D cx={51} cy={18} rx={2.8} ry={5.4} accent={accent} />
            {/* Przednia ręka na gryfie */}
            <Limb x1={26} y1={22} x2={20} y2={20} w={4.2} fill={FRONT_LIMB} />
          </g>
        </>
      );

    case 'bench':
      return (
        <>
          <ellipse cx={32} cy={55} rx={21} ry={2.6} fill={SHADOW} />
          {/* Ławka w rzucie 3/4 */}
          <rect x={12} y={41} width={38} height={5} rx={2} fill={EQUIP_DARK} stroke={INK} strokeWidth="1.1" />
          <line x1={18} y1={46} x2={18} y2={54} stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <line x1={18} y1={46} x2={18} y2={54} stroke={EQUIP_DARK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1={44} y1={46} x2={44} y2={54} stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <line x1={44} y1={46} x2={44} y2={54} stroke={EQUIP_DARK} strokeWidth="2.4" strokeLinecap="round" />
          {/* Tylna noga i tylna ręka */}
          <Limb x1={44} y1={39} x2={51} y2={44} w={4.8} fill={BACK_LIMB} />
          <Limb x1={51} y1={44} x2={51} y2={53} w={4.4} fill={BACK_LIMB} />
          {/* Leżący tułów + głowa */}
          <Limb x1={22} y1={38} x2={42} y2={38} w={8.8} fill={torsoFill} />
          <Head cx={15} cy={36.5} r={4.7} fill={torsoFill} />
          {/* Przednia noga */}
          <Limb x1={42} y1={39} x2={48} y2={45} w={5} fill={FRONT_LIMB} />
          <Limb x1={48} y1={45} x2={48} y2={54} w={4.5} fill={FRONT_LIMB} />
          {/* Ręce + sztanga */}
          <g className="sf-anim-press">
            <Limb x1={28} y1={36} x2={31} y2={20} w={4.2} fill={BACK_LIMB} />
            <line x1={14} y1={21} x2={46} y2={18} stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
            <line x1={14} y1={21} x2={46} y2={18} stroke={BAR} strokeWidth="1.6" strokeLinecap="round" />
            <Plate3D cx={16} cy={21} rx={3} ry={5.6} accent={accent} />
            <Plate3D cx={44} cy={18} rx={2.8} ry={5.2} accent={accent} />
            <Limb x1={25} y1={37} x2={25} y2={20} w={4.4} fill={FRONT_LIMB} />
          </g>
        </>
      );

    case 'ohp':
      return (
        <>
          <ellipse cx={32} cy={56} rx={14} ry={2.8} fill={SHADOW} />
          <Limb x1={36} y1={39} x2={38} y2={55} w={5} fill={BACK_LIMB} />
          <Limb x1={32} y1={39} x2={31} y2={23} w={9} fill={torsoFill} />
          <Limb x1={28} y1={39} x2={27} y2={55} w={5.2} fill={FRONT_LIMB} />
          <Head cx={31} cy={16} r={4.8} fill={torsoFill} />
          <g className="sf-anim-press">
            <Limb x1={36} y1={24} x2={41} y2={10} w={4} fill={BACK_LIMB} />
            <line x1={12} y1={11} x2={52} y2={9} stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
            <line x1={12} y1={11} x2={52} y2={9} stroke={BAR} strokeWidth="1.6" strokeLinecap="round" />
            <Plate3D cx={14} cy={11} rx={2.8} ry={5.2} accent={accent} />
            <Plate3D cx={50} cy={9} rx={2.6} ry={4.8} accent={accent} />
            <Limb x1={26} y1={24} x2={22} y2={11} w={4.2} fill={FRONT_LIMB} />
          </g>
        </>
      );

    case 'row':
      return (
        <>
          <ellipse cx={32} cy={55} rx={17} ry={2.8} fill={SHADOW} />
          <Limb x1={29} y1={37} x2={27} y2={46} w={5} fill={BACK_LIMB} />
          <Limb x1={27} y1={46} x2={28} y2={54} w={4.5} fill={BACK_LIMB} />
          <Limb x1={25} y1={36} x2={41} y2={24} w={9} fill={torsoFill} />
          <Head cx={46} cy={19} r={4.8} fill={torsoFill} />
          <Limb x1={24} y1={37} x2={21} y2={46} w={5.2} fill={FRONT_LIMB} />
          <Limb x1={21} y1={46} x2={22} y2={54} w={4.7} fill={FRONT_LIMB} />
          <g className="sf-anim-pull">
            <Limb x1={39} y1={26} x2={39} y2={43} w={4.4} fill={FRONT_LIMB} />
            <line x1={26} y1={44} x2={52} y2={42} stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
            <line x1={26} y1={44} x2={52} y2={42} stroke={BAR} strokeWidth="1.6" strokeLinecap="round" />
            <Plate3D cx={28} cy={44} rx={2.8} ry={5.4} accent={accent} />
            <Plate3D cx={50} cy={42} rx={2.6} ry={5} accent={accent} />
          </g>
        </>
      );

    default:
      return null;
  }
}
