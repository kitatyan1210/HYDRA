import React from 'react';

export interface ManufactureScreenProps {
  currency?: { coin: number; stone: number };
  onCurrencyChange?: (c: { coin: number; stone: number }) => void;
  addToast?: (message: string, tone?: string) => void;
}

export const ManufactureScreen: React.FC<ManufactureScreenProps> = (props) => {
  const addToast = props.addToast;
  const currency = props.currency;
  const onCurrencyChange = props.onCurrencyChange;

  const handleOpen = () => {
    if (addToast) addToast('ManufactureScreen ready.');
  };

  const handleCredit = () => {
    if (onCurrencyChange) onCurrencyChange({ coin: (currency ? currency.coin : 0) + 100, stone: (currency ? currency.stone : 0) });
  };

  return (
    <div className="view-container flex flex-col h-full min-h-0 relative overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-40 pointer-events-none bg-[linear-gradient(rgba(82,216,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(82,216,255,0.03)_1px,transparent_1px)] bg-[length:40px_40px]" />
      <div className="relative z-10 flex flex-col h-full p-6">
        <header className="flex items-center justify-between gap-4 mb-8">
          <div>
            <p className="eyebrow text-cyan-400 text-[10px] font-heading uppercase tracking-[0.2em] mb-1">MANUFACTURE / FAB</p>
            <h1 className="font-heading text-[32px] font-black leading-[0.96] tracking-tight">MANUFACTURE / FAB</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-heading text-muted">CREDITS</span>
            <span className="text-[14px] font-black text-cyan-300">{currency ? currency.coin.toLocaleString() : 0}</span>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <article className="lg:col-span-2 bg-surface-3/40 rounded-lg border border-line p-6">
            <h2 className="font-heading text-[16px] font-black mb-4 uppercase tracking-wider text-muted">STATUS</h2>
            <p className="text-muted text-[12px] mb-6">DEMO MODULE. Existing game data is loaded from the local save or the backend once connected.</p>
            <div className="space-y-3">
              <div className="flex justify-between text-[12px]">
                <span className="text-muted font-heading uppercase">UNIT</span>
                <span className="font-black">AEGIS-01</span>
              </div>
              <div className="flex justify-between text-[12px]">
                <span className="text-muted font-heading uppercase">HULL</span>
                <span className="font-black text-green-400">INTACT</span>
              </div>
              <div className="flex justify-between text-[12px]">
                <span className="text-muted font-heading uppercase">ENERGY</span>
                <span className="font-black text-cyan-300">{currency ? currency.stone.toLocaleString() : 0}</span>
              </div>
            </div>
          </article>

          <article className="bg-surface-3/20 rounded-lg border border-line/50 p-6 flex flex-col gap-3">
            <h2 className="font-heading text-[14px] font-black mb-2 uppercase tracking-wider text-muted">ACTIONS</h2>
            <button type="button" onClick={handleOpen} className="w-full py-3 rounded border border-cyan-400/50 bg-cyan-500/10 text-left text-[11px] font-heading uppercase tracking-wider text-cyan-300 hover:bg-cyan-500/20">
              Open Panel
            </button>
            <button type="button" onClick={handleCredit} className="w-full py-3 rounded border border-line bg-surface/50 text-left text-[11px] font-heading uppercase tracking-wider text-muted hover:border-cyan-400/50">
              Simulate Credit Grant
            </button>
            <div className="mt-auto pt-4 text-[10px] text-muted font-heading uppercase">Autonomous repair / recovery complete</div>
          </article>
        </div>
      </div>
    </div>
  );
};
