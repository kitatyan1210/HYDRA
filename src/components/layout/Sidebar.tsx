import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';

export interface NavItem {
  id: string;
  label: string;
  icon: string;
  view: string;
  shortcut?: string;
  badge?: number;
  dev?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'hangar', label: '格納庫', icon: '⌂', view: 'hangar', shortcut: '01' },
  { id: 'customize', label: 'パーツ交換', icon: '◈', view: 'customize', shortcut: '02' },
  { id: 'battle', label: '出撃', icon: '⊕', view: 'battle', shortcut: '03' },
  { id: 'manufacture', label: '製造ライン', icon: '⌬', view: 'manufacture', shortcut: '04' },
  { id: 'gacha', label: '素材抽選', icon: '✧', view: 'gacha', shortcut: '05' },
  { id: 'maintenance', label: '整備・強化', icon: '⚒', view: 'maintenance' },
  { id: 'caption1', label: 'INTELLIGENCE', icon: '', view: '', caption: true },
  { id: 'inventory', label: '保管庫', icon: '▦', view: 'inventory' },
  { id: 'missions', label: 'ミッション', icon: '◉', view: 'missions', badge: 3 },
  { id: 'codex', label: '戦術図鑑', icon: '▤', view: 'codex' },
  { id: 'market', label: '取引所', icon: '◇', view: 'market' },
  { id: 'rankings', label: 'ランキング', icon: '♛', view: 'rankings' },
  { id: 'social', label: 'フレンド', icon: '◎', view: 'social' },
  { id: 'admin', label: '運用コンソール', icon: '▥', view: 'admin', dev: true },
  { id: 'settings', label: '設定', icon: '⚙', view: 'settings' },
];

export const Sidebar = ({ activeView, currency }: { activeView: string; currency: { coin: number; stone: number } }) => {
  const navigate = useNavigate();

  return (
    <aside className="sidebar w-64 shrink-0 border-r border-line flex flex-col sticky top-0 h-[100dvh]">
      <div className="brand-block flex items-center gap-3 px-3 py-1 mb-10">
        <div className="brand-mark w-8 h-8 grid grid-cols-3 gap-1 skew-x-[-14deg]">
          <span className="border border-cyan-400 shadow-[0_0_10px_rgba(82,216,255,0.3)]" />
          <span className="border border-gold-400 shadow-[0_0_10px_rgba(255,184,77,0.3)] translate-y-1" />
          <span className="border border-purple-400 shadow-[0_0_10px_rgba(183,131,255,0.3)] translate-y-2" />
        </div>
        <div>
          <p className="eyebrow text-cyan-400 text-[8px] mb-0.5">UNITED DEFENSE NETWORK</p>
          <div className="brand-name text-[24px] font-black leading-[0.9] tracking-[0.16em]">H.Y.D.R.A</div>
        </div>
      </div>

      <div className="operator-card flex items-center gap-2.5 p-3 border border-line bg-white/5 m-1 mb-10">
        <div className="operator-avatar w-8 h-8 rounded border border-cyan-400/55 bg-gradient-to-br from-[#183850] to-[#10202e] flex items-center justify-center font-heading text-[20px] text-cyan-400 relative">
          K
        </div>
        <div className="operator-meta grid gap-1 min-w-0">
          <span className="label text-[9px] font-heading tracking-wider text-muted uppercase">OPERATOR</span>
          <strong className="text-[12px] font-bold whitespace-nowrap truncate">{currency.coin >= 0 ? 'パイロット' : 'パイロット'}</strong>
          <span className="online-dot text-[9px] font-heading tracking-wider text-green-400">ONLINE / RANK 1</span>
        </div>
        <span className="chevron ml-auto text-muted">⌄</span>
      </div>

      <nav className="primary-nav flex flex-col gap-1.5 flex-1">
        <span className="nav-caption px-3 pb-2 text-[9px] text-[#63758b] uppercase tracking-wider">COMMAND DECK</span>
        {NAV_ITEMS.filter((item) => !item.caption && !item.dev).map((item) => {
          const isActive = activeView === item.view;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.view)}
              className={`nav-item w-full border-transparent bg-transparent px-3 py-2.5 text-left text-[12px] text-[#aab8c7] transition-all duration-200 flex items-center gap-3 ${isActive ? 'bg-gradient-to-r from-cyan-500/10 to-transparent border-cyan-400/20 text-white shadow-[inset_2px_0_0_var(--cyan)]' : 'hover:bg-gradient-to-r hover:from-cyan-500/10 hover:to-transparent hover:border-cyan-400/20 hover:text-white'}`}
            >
              <span className="nav-icon w-4 text-center text-[18px] text-[#74869a]">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
              {item.shortcut && (
                <kbd className="ml-auto text-[9px] border border-line px-1.5 py-0.5 text-[#526477]">{item.shortcut}</kbd>
              )}
            </button>
          );
        })}

        <span className="nav-caption px-3 pt-6 pb-2 text-[9px] text-[#63758b] uppercase tracking-wider mt-6">INTELLIGENCE</span>
        {NAV_ITEMS.filter((item) => !item.caption && item.dev).map((item) => (
          <button
            key={item.id}
            onClick={() => navigate(item.view)}
            className={`nav-item w-full border-transparent bg-transparent px-3 py-2.5 text-left text-[12px] text-[#aab8c7] transition-all duration-200 flex items-center gap-3 opacity-60`}
          >
            <span className="nav-icon w-4 text-center text-[18px] text-[#74869a]">{item.icon}</span>
            <span className="font-medium">{item.label}</span>
            <small className="ml-auto text-[8px] text-red-500 font-heading uppercase tracking-wider">DEV</small>
          </button>
        ))}

        {NAV_ITEMS.filter((item) => !item.caption && !item.dev && item.id !== 'hangar' && item.id !== 'customize' && item.id !== 'battle' && item.id !== 'manufacture' && item.id !== 'gacha' && item.id !== 'maintenance').map((item) => {
          // This won't render since we already handled all non-dev items above
          return null;
        })}
      </nav>

      <div className="sidebar-footer mt-auto grid gap-2.5">
        <div className="network-status flex items-center gap-2 text-[9px] font-heading tracking-wider text-muted">
          <span className="status-pulse w-1.5 h-1.5 rounded-full bg-green-400 shadow-[0_0_0_4px_rgba(87,230,173,0.1),0_0_12px_var(--green)] inline-block" />
          <span>NETWORK STABLE</span>
          <b className="ml-auto text-green-400 font-medium">24ms</b>
        </div>
        <div className="build-label text-[8px] text-[#506174] pl-3">BUILD 0.1.0 // SPIKE</div>
      </div>
    </aside>
  );
};
