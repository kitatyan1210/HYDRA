import React from 'react';

export interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
}

export const Panel = ({ className = '', title, subtitle, children }: PanelProps) => {
  return (
    <section
      className={`panel border border-line rounded-[4px] bg-surface/80 backdrop-blur-sm p-5 ${className}`}
    >
      {title && (
        <div className="panel-title flex items-center gap-4 mb-4">
          <span className="section-label">{title}</span>
          {subtitle && <span className="muted text-xs">{subtitle}</span>}
        </div>
      )}
      <div className="panel-content">{children}</div>
    </section>
  );
};

export interface SectionLabelProps {
  children: React.ReactNode;
}

export const SectionLabel = ({ children }: SectionLabelProps) => {
  return (
    <span className="section-label block mb-2 uppercase tracking-wider font-bold">{children}</span>
  );
};
