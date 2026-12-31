import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export interface TitleScreenProps {
  onAuth: (authenticated: boolean) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onAuth }) => {
  const navigate = useNavigate();
  const [serviceStatus, setServiceStatus] = useState<'online' | 'degraded' | 'offline'>('online');
  const refreshStatus = () => setServiceStatus('online');

  return (
    <div className="flex flex-col items-center justify-center h-[100dvh] w-full bg-[radial-gradient(circle_at_72%_-10%_,rgba(24,73,101,0.20),transparent_32%),#070b12] text-white overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-30 pointer-events-none" style={{ backgroundImage: "url('public/assets/HYDRA_画像素材_v1.0/public/assets/backgrounds/hangar_background.png')" }} />

      <div className="relative z-10 flex flex-col items-center gap-8">
        <div className="brand-mark w-12 h-12 grid grid-cols-3 gap-2 skew-x-[-14deg]">
          <span className="border-2 border-cyan-400 shadow-[0_0_15px_rgba(82,216,255,0.4)]" />
          <span className="border-2 border-gold-400 shadow-[0_0_15px_rgba(255,184,77,0.4)] translate-y-1" />
          <span className="border-2 border-purple-400 shadow-[0_0_15px_rgba(183,131,255,0.4)] translate-y-2" />
        </div>

        <div className="text-center">
          <p className="eyebrow text-cyan-400 text-[10px] font-heading uppercase tracking-[0.2em] mb-2">UNITED DEFENSE NETWORK</p>
          <h1 className="font-heading text-[64px] font-black leading-[0.9] tracking-[0.08em] mb-1">H<span className="text-gold-400">.</span>Y<span className="text-purple-400">.</span>D<span className="text-cyan-400">.</span>R<span className="text-purple-400">.</span>A</h1>
          <p className="text-muted text-[12px] font-heading uppercase tracking-[0.15em] mt-2">Humanitarian Yield Defense & Response Armor</p>
          <button type="button" onClick={refreshStatus} className="mt-3 text-[10px] font-heading uppercase tracking-wider text-cyan-400/70 hover:text-cyan-300">
            Check service status
          </button>
        </div>

        <div className="service-indicator flex items-center gap-3 px-4 py-2 rounded-lg border border-line bg-surface/60 backdrop-blur-sm">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-[10px] font-heading text-muted uppercase tracking-wider">SERVICE STATUS: {serviceStatus === 'online' ? 'ONLINE' : serviceStatus === 'degraded' ? 'DEGRADED' : 'OFFLINE'}</span>
        </div>

        <div className="flex flex-col gap-4 w-full max-w-xs">
          <Button variant="primary" size="lg" fullWidth onClick={() => onAuth(true)}>
            ログイン / 認証
          </Button>
          <Button variant="ghost" size="lg" fullWidth onClick={() => navigate('/register')}>
            初回登録
          </Button>
        </div>

        <div className="mt-8 flex flex-col items-center gap-2">
          <p className="text-[9px] text-muted font-heading uppercase tracking-wider">H.Y.D.R.A COMBAT SYSTEM // BUILD 0.1.0</p>
          <p className="text-[9px] text-muted">PC / スマートフォン 横画面対応</p>
        </div>
      </div>
    </div>
  );
};
