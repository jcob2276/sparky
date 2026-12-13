import { useVisionMeasurements } from '../../lib/visionApi';
import { visionSummary } from '../../lib/visionSummary';
import { Card } from '../ui/Card';

const diopters = (value: number | null) => (value == null ? '—' : `${value.toFixed(2).replace('.', ',')} D`);

/** Stan oczu i szkła robocze nad pomiarem. */
export default function VisionSummary() {
  const { data = [] } = useVisionMeasurements();
  const { left, right, difference, glasses } = visionSummary(data);
  if (left == null && right == null) return null;
  return (
    <Card variant="surface" padding="1rem" className="w-full max-w-sm space-y-3">
      <div className="grid grid-cols-3 gap-2 text-center">
        {([['lewe oko', diopters(left)], ['prawe oko', diopters(right)], ['różnica', diopters(difference)]] as const).map(([label, value]) => (
          <div key={label}>
            <p className="text-xl font-bold tabular-nums text-text-primary">{value}</p>
            <p className="text-xs text-text-muted">{label}</p>
          </div>
        ))}
      </div>
      {glasses && <p className="text-xs text-text-muted">Szkła robocze (ok. 65 cm): L {diopters(glasses.left)} · P {diopters(glasses.right)}</p>}
    </Card>
  );
}
