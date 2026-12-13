import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../ui/Card';

export function OverviewCard({ title, hint, href, children, className = '' }: { title: string; hint?: string; href?: string; children: ReactNode; className?: string }) {
  return (
    <Card variant="surface" padding="1rem" className={`min-w-0 space-y-3 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-text-primary">{title}</h2>
        {href ? <Link to={href} className="text-xs font-semibold text-primary hover:underline">{hint ?? 'Otwórz'}</Link>
          : hint ? <span className="text-xs text-text-muted">{hint}</span> : null}
      </div>
      {children}
    </Card>
  );
}

export function Figure({ value, label, tone = 'text-text-primary' }: { value: string; label: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <p className={`text-2xl font-bold leading-tight tabular-nums ${tone}`}>{value}</p>
      <p className="text-xs text-text-muted">{label}</p>
    </div>
  );
}

export function Meter({ label, value, max, text }: { label: string; value: number; max: number; text: string }) {
  return (
    <li className="flex items-center gap-3 text-xs">
      <span className="w-28 shrink-0 truncate text-text-primary">{label}</span>
      <progress className="usage-bar min-w-0 flex-1" value={value} max={max || 1} aria-label={label} />
      <span className="w-14 shrink-0 text-right tabular-nums text-text-muted">{text}</span>
    </li>
  );
}

export function Columns({ items }: { items: Array<{ key: string; label: string; value: number; text: string; extra?: number; tone?: string }> }) {
  const max = Math.max(1, ...items.map((item) => item.value + (item.extra ?? 0)));
  return (
    <div className="flex items-end gap-1.5">
      {items.map((item) => (
        <div key={item.key} className="min-w-0 flex-1 text-center">
          <p className="text-2xs tabular-nums text-text-muted">{item.text}</p>
          <div className="flex h-24 flex-col justify-end overflow-hidden rounded">
            {item.extra ? <div className="bg-border-custom" style={{ height: `${(item.extra / max) * 100}%` }} /> : null}
            <div className={item.tone ?? 'bg-info'} style={{ height: `${(item.value / max) * 100}%` }} />
          </div>
          <p className="mt-1 text-2xs text-text-muted">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
