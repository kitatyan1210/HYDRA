import React from 'react';

export interface BadgeProps {
  variant?: 'cyan' | 'gold' | 'purple' | 'red' | 'green' | 'muted';
  className?: string;
  children: React.ReactNode;
}

export const Badge = ({ variant = 'cyan', className = '', children }: BadgeProps) => {
  const colors: Record<string, string> = {
    cyan: 'text-cyan-400 border-cyan-400/30 bg-cyan-500/10',
    gold: 'text-gold-400 border-gold-400/30 bg-gold-500/10',
    purple: 'text-purple-400 border-purple-400/30 bg-purple-500/10',
    red: 'text-red-400 border-red-400/30 bg-red-500/10',
    green: 'text-green-400 border-green-400/30 bg-green-500/10',
    muted: 'text-muted border-line/30 bg-surface-3/50',
  };

  return (
    <span
      className={`inline-block px-2 py-0.5 rounded text-[9px] font-heading uppercase tracking-wider border ${colors[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
