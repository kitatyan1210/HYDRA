import React, { ReactNode } from 'react';

export interface AppShellProps {
  children: ReactNode;
}

export const AppShell = ({ children }: AppShellProps) => {
  return <div className="app-shell min-h-[100dvh] flex bg-radial-gradient">{children}</div>;
};
