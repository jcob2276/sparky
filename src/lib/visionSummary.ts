/** Ostatni pomiar każdego oka i szkła do komputera (o 1,5 D słabsze, co 0,25). */
export function visionSummary(measurements: Array<{ eye_measured: string; diopters: number }>) {
  const latest = (eye: string) => measurements.filter((m) => m.eye_measured === eye || m.eye_measured === 'both').at(-1)?.diopters ?? null;
  const left = latest('left');
  const right = latest('right');
  const reduced = (value: number) => Math.round((value + 1.5) * 4) / 4;
  return {
    left,
    right,
    difference: left != null && right != null ? Math.abs(left - right) : null,
    glasses: left != null && right != null ? { left: reduced(left), right: reduced(right) } : null,
  };
}
