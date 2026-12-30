import React from 'react';

export interface TopbarProps {
  currency: { coin: number; stone: number };
}

export const Topbar = ({ currency }: TopbarProps) => {
  return (
    <header className="topbar h-[76px] border-b border-line bg-[#070b12]/62 backdrop-blur-md sticky top-0 z-50 px-[42px] flex items-center justify-between">
      <div className="breadcrumb flex items-center gap-2.5 text-[10px] font-heading tracking-wider text-[#5f7288]">
        <span>COMMAND DECK</span>
        <span>/</span>
        <strong className="text-cyan-400 font-semibold">HANGAR</strong>
      </div>

      <div className="topbar-actions flex items-center gap-[25px]">
        <button className="icon-button border-0 bg-transparent text-[#b6c4d3] text-[21px] px-1.5 py-1 relative" aria-label="通知">
          ⌁
          <i className="absolute w-[5px] h-[5px] rounded-full bg-red-500 right-[4px] top-[3px]" />
        </button>
        <div className="currency-pair flex items-center gap-[14px]">
          <span className="currency flex items-center gap-[7px] font-heading tracking-[0.06em] text-[14px]">
            <i className="currency-icon w-[17px] h-[17px] inline-grid place-items-center text-gold-400">◉</i>
            <strong className="font-semibold">{currency.coin.toLocaleString()}</strong>
          </span>
          <span className="currency flex items-center gap-[7px] font-heading tracking-[0.06em] text-[14px]">
            <i className="currency-icon w-[17px] h-[17px] inline-grid place-items-center text-cyan-400">✦</i>
            <strong className="font-semibold">{currency.stone}</strong>
          </span>
        </div>
        <div className="top-avatar w-8 h-8 rounded border border-cyan-400/55 bg-gradient-to-br from-[#183850] to-[#10202e] flex items-center justify-center font-heading text-[17px] text-cyan-400 relative">
          K
          <span className="w-1.5 h-1.5 bg-green-400 absolute rounded-full right-[-3px] bottom-[-1px] border-2 border-[var(--bg)]" />
        </div>
      </div>
    </header>
  );
};
