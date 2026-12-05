import type { ReactNode } from 'react';

export function StatCard({ label, value, unit, sub }: { label: string; value: ReactNode; unit?: string; sub?: ReactNode }) {
  return (
    <div className="card">
      <div className="card-label">{label}</div>
      <div className="card-value">
        {value}
        {unit && value !== '—' && <span className="card-unit">{unit}</span>}
      </div>
      {sub && <div className="card-sub">{sub}</div>}
    </div>
  );
}
