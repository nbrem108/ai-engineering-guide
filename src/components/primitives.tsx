import type { ReactNode } from 'react';
import type { MasteryBand } from '../lib/srs';

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="stat" title={hint}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

export function Meter({ value, label }: { value: number; label?: string }) {
  const percent = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="meter" role="img" aria-label={label ? `${label}: ${percent}%` : `${percent}%`}>
      <div className="meterFill" style={{ width: `${percent}%` }} />
    </div>
  );
}

const bandLabels: Record<MasteryBand, string> = {
  unseen: 'Not started',
  shaky: 'Shaky',
  learning: 'Learning',
  solid: 'Solid',
  mastered: 'Mastered',
};

export function BandPill({ band }: { band: MasteryBand }) {
  return <span className={`bandPill band-${band}`}>{bandLabels[band]}</span>;
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      <p>{body}</p>
    </div>
  );
}
