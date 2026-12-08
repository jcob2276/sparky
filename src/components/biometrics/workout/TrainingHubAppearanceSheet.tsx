import { useState } from 'react';
import { Palette, Sliders } from 'lucide-react';
import Sheet from '../../ui/Sheet';
import Tabs from '../../ui/Tabs';
import type { TreningAccentId } from '../../../lib/health/treningAccent';
import TrainingHubAppearanceTab from './TrainingHubAppearanceTab';
import TrainingHubPreferencesTab from './TrainingHubPreferencesTab';

interface Props {
  open: boolean;
  accent: TreningAccentId;
  onSelect: (id: TreningAccentId) => void;
  onClose: () => void;
}

type SheetTab = 'appearance' | 'preferences';

const TABS = [
  { key: 'appearance', label: 'Wygląd i kolory', icon: <Palette size={14} /> },
  { key: 'preferences', label: 'Timer i asysta', icon: <Sliders size={14} /> },
];

export default function TrainingHubAppearanceSheet({ open, accent, onSelect, onClose }: Props) {
  const [tab, setTab] = useState<SheetTab>('appearance');

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => { if (!next) onClose(); }}
      title="Ustawienia treningu"
      side="bottom"
      compact
    >
      <div className="trening-theme space-y-4">
        <Tabs tabs={TABS} active={tab} onChange={(key) => setTab(key as SheetTab)} />
        {tab === 'appearance' ? <TrainingHubAppearanceTab accent={accent} onSelect={onSelect} /> : <TrainingHubPreferencesTab />}
      </div>
    </Sheet>
  );
}
