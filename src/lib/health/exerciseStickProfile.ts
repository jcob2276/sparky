import type { StickMotion } from './exerciseStickMap';

type StickLayout = 'upright' | 'bench' | 'pushup' | 'hipthrust';

export interface StickProfile {
  durationMs: number;
  layout: StickLayout;
  /** Pozycja sztangi na osi Y (dla ruchów ze sztangą). */
  barY: number;
  /** Delikatny bob dla wariantu active (w px). */
  activeBobPx: number;
  /** Parametryzacja amplitud bez rozrostu nowych keyframes. */
  cssVars: Record<string, string>;
}

const DEFAULT_PROFILE: StickProfile = {
  durationMs: 1300,
  layout: 'upright',
  barY: 48,
  activeBobPx: 1.5,
  cssVars: {},
};

const PROFILES: Partial<Record<StickMotion, StickProfile>> = {
  deadlift: {
    durationMs: 1800,
    layout: 'upright',
    barY: 48,
    activeBobPx: 1.2,
    cssVars: { '--sf-dl-torso': '40deg', '--sf-dl-arm': '52deg', '--sf-dl-bar': '13px' },
  },
  squat: {
    durationMs: 1650,
    layout: 'upright',
    barY: 18,
    activeBobPx: 1.4,
    cssVars: { '--sf-sq-torso': '10deg', '--sf-sq-drop': '5px', '--sf-sq-leg': '-45deg' },
  },
  bench: {
    durationMs: 1550,
    layout: 'bench',
    barY: 28,
    activeBobPx: 1.1,
    cssVars: { '--sf-bench-arm': '-58deg', '--sf-bench-bar': '7px' },
  },
  ohp: {
    durationMs: 1500,
    layout: 'upright',
    barY: 18,
    activeBobPx: 1.5,
    cssVars: { '--sf-ohp-arm': '-150deg', '--sf-ohp-bar': '-15px' },
  },
  row: {
    durationMs: 1300,
    layout: 'upright',
    barY: 48,
    activeBobPx: 1.3,
    cssVars: { '--sf-row-arm': '22deg', '--sf-row-bar-y': '-1px' },
  },
  curl: {
    durationMs: 1100,
    layout: 'upright',
    barY: 40,
    activeBobPx: 1.0,
    cssVars: { '--sf-curl-arm': '-92deg' },
  },
  lateral: {
    durationMs: 1350,
    layout: 'upright',
    barY: 40,
    activeBobPx: 1.0,
    cssVars: { '--sf-lat-arm': '-82deg' },
  },
  pullup: {
    durationMs: 1650,
    layout: 'upright',
    barY: 16,
    activeBobPx: 1.0,
    cssVars: { '--sf-pu-rise': '-5px', '--sf-pu-arm': '-106deg' },
  },
  pushup: {
    durationMs: 1300,
    layout: 'pushup',
    barY: 42,
    activeBobPx: 1.2,
    cssVars: { '--sf-push-drop': '4px', '--sf-push-arm': '32deg' },
  },
  hipthrust: {
    durationMs: 1450,
    layout: 'hipthrust',
    barY: 36,
    activeBobPx: 1.6,
    cssVars: { '--sf-ht-torso': '24deg', '--sf-ht-bar': '-7px' },
  },
  dip: {
    durationMs: 1300,
    layout: 'upright',
    barY: 26,
    activeBobPx: 1.2,
    cssVars: { '--sf-dip-drop': '7px' },
  },
};

/** Profil ruchu stickmana: layout + tempo animacji. */
export function stickProfile(motion: StickMotion): StickProfile {
  return PROFILES[motion] ?? DEFAULT_PROFILE;
}

