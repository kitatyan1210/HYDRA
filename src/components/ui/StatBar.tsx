import React from 'react';

export interface StatBarProps {
  label: string;
  value: string | number;
  max?: string | number;
  tone?: 'cyan' | 'gold' | 'purple' | 'red' | 'green';
  width?: number;
}

export const StatBar = ({
  label,
  value,
  max,
  tone = 'cyan',
  width = 100,
}: StatBarProps) => {
  const pct = max !== undefined ? Math.min(100, Math.max(0, (Number(value) / Number(max)) * 100)) : width;

  const tones: Record<string, string> = {
    cyan: 'bg-gradient-to-r from-cyan-500 to-blue-600 shadow-[0_0_15px_rgba(82,216,255,0.4)]',
    gold: 'bg-gradient-to-r from-gold-500 to-orange-700 shadow-[0_0_15px_rgba(255,184,77,0.4)]',
    purple: 'bg-gradient-to-r from-purple-500 to-violet-700 shadow-[0_0_15px_rgba(183,131,255,0.4)]',
    red: 'bg-gradient-to-r from-red-500 to-rose-700 shadow-[0_0_15px_rgba(255,100,124,0.4)]',
    green: 'bg-gradient-to-r from-green-500 to-emerald-700 shadow-[0_0_15px_rgba(87,230,173,0.4)]',
  };

  return (
    <div className="stat-line flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <div className="flex justify-between mb-1">
          <span className="text-[9px] font-heading uppercase tracking-wider text-muted">{label}</span>
          <span className="font-mono font-bold text-sm">{value}</span>
        </div>
        <div className="bar h-2 bg-surface-3 rounded overflow-hidden border border-line/30">
          <i className={`bar-fill h-full ${tones[tone]} transition-all duration-300`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
};
