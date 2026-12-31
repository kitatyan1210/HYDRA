import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';

export interface AuthScreenProps {
  onSuccess: (authenticated: boolean) => void;
}

const PROVIDERS = [
  { id: 'apple', label: 'Apple', icon: '', color: 'text-white' },
  { id: 'google', label: 'Google', icon: 'G', color: 'text-red-400' },
  { id: 'x', label: 'X', icon: 'X', color: 'text-cyan-400' },
];

export const AuthScreen: React.FC<AuthScreenProps> = ({ onSuccess }) => {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const handleProvider = async (id: string) => {
    if (!id) {
      setError('Provider not found.');
      return;
    }
    setError(null);
    try {
      await new Promise((r) => setTimeout(r, 800));
      onSuccess(true);
    } catch {
      setError('認証に失敗しました。再度お試しください。');
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-[radial-gradient(circle_at_72%_-10%_,rgba(24,73,101,0.20),transparent_32%),#070b12] text-white overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" style={{ backgroundImage: "url('public/assets/HYDRA_画像素材_v1.0/public/assets/backgrounds/hangar_background.png')" }} />

      <div className="relative z-10 flex flex-col items-center justify-center h-full w-full p-6">
        <div className="text-center mb-10">
          <div className="brand-mark w-10 h-10 grid grid-cols-3 gap-2 skew-x-[-14deg] mx-auto mb-4">
            <span className="border-2 border-cyan-400 shadow-[0_0_15px_rgba(82,216,255,0.4)]" />
            <span className="border-2 border-gold-400 shadow-[0_0_15px_rgba(255,184,77,0.4)] translate-y-1" />
            <span className="border-2 border-purple-400 shadow-[0_0_15px_rgba(183,131,255,0.4)] translate-y-2" />
          </div>
          <h2 className="font-heading text-[36px] font-black leading-[0.95] tracking-tight">認証</h2>
          <p className="text-muted text-[11px] font-heading uppercase tracking-wider mt-2">操縦者認証システムに接続しています</p>
        </div>

        {error && (
          <div className="w-full max-w-md mb-6 p-4 rounded-lg border border-red-500/30 bg-red-500/10 text-red-300 text-[11px]">
            {error}
          </div>
        )}

        <Panel title="外部アカウントで認証" subtitle="Apple、Google、X のいずれかを選択してください">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {PROVIDERS.map((p) => (
              <Button
                key={p.id}
                variant="ghost"
                size="lg"
                fullWidth
                onClick={() => handleProvider(p.id)}
                className={`border border-line-strong hover:border-${p.color.split('-')[1]}-400 hover:text-${p.color.split('-')[1]}-400 hover:bg-white/5`}
              >
                <span className="font-bold text-[18px]">{p.icon}</span>
                <span className="ml-2 text-[12px]">{p.label}</span>
              </Button>
            ))}
          </div>
        </Panel>

        <div className="mt-8 flex items-center gap-4 text-[9px] text-muted font-heading uppercase tracking-wider">
          <div className="flex-1 border-t border-line" />
          <span>または</span>
          <div className="flex-1 border-t border-line" />
        </div>

        <Button variant="ghost" size="lg" fullWidth onClick={() => navigate('/register')}>
          初回登録（名前とエンブレムを作成）
        </Button>

        <div className="mt-8 flex flex-col items-center gap-2">
          <p className="text-[9px] text-muted font-heading uppercase tracking-wider">H.Y.D.R.A // BUILD 0.1.0</p>
          <Button variant="text" size="sm" onClick={() => navigate('/')}>
            タイトルに戻る
          </Button>
        </div>
      </div>
    </div>
  );
};
