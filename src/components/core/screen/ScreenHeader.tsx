import { Link } from 'react-router-dom';
import { LayoutDashboard, Moon, Sun } from 'lucide-react';
import { Pressable } from '../../ui/ControlPrimitives';
import { useScreenActions } from './screenActions';

export default function ScreenHeader({ date, title }: { date: string; title: string }) {
  const actions = useScreenActions();
  const dark = actions?.theme === 'dark';
  return (
    <header className="day-header">
      <div>
        <p className="day-date">{date}</p>
        <h1 key={title} className="day-title motion-title">{title}</h1>
      </div>
      {actions && (
        <div className="flex gap-2">
          <Pressable className="day-round" aria-label={dark ? 'Przełącz na tryb jasny' : 'Przełącz na tryb ciemny'} onClick={actions.onToggleTheme}>
            {dark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
          </Pressable>
          <Link to="/dashboard" className="day-round" aria-label="Widok desktopowy">
            <LayoutDashboard size={19} aria-hidden="true" />
          </Link>
        </div>
      )}
    </header>
  );
}
