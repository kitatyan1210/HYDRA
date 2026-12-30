import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';

export interface RegisterScreenProps {
  onComplete: (authenticated: boolean) => void;
}

const EMBLEM_SHAPES = [
  { id: 'shield', label: 'シールド', path: 'M12 2L1 6c0 6 5 12 5 12s5-6 5-12C7 18 12 18 12 18s5-6 5-12c0-6 5-12 5-12L12 2z' },
  { id: 'circle', label: 'サークル', path: 'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z' },
  { id: 'diamond', label: 'ダイヤモンド', path: 'M12 2L2 12l10 10 10-10z' },
  { id: 'star', label: 'スター', path: 'M12 2L15 9l9 1.5L18 12l1.5 9L12 16l-1.5-9L6 12l-1.5-9L9 9z' },
];

const EMBLEM_COLORS = ['#52d8ff', '#ffb84d', '#b783ff', '#ff647c', '#57e6ad'];

export const RegisterScreen: React.FC<RegisterScreenProps> = ({ onComplete }) => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [shape, setShape] = useState('shield');
  const [color, setColor] = useState('#52d8ff');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('パイロット名を入力してください。');
      return;
    }
    localStorage.setItem('hydra.player_name', name.trim());
    localStorage.setItem('hydra.player_emblem', JSON.stringify({ shape, color }));
    onComplete(true);
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-[radial-gradient(circle_at_72%_-10%_,rgba(24,73,101,0.20),transparent_32%),#070b12] text-white overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" style={{ backgroundImage: "url('public/assets/HYDRA_画像素材_v1.0/public/assets/backgrounds/hangar_background.png')" }} />

      <div className="relative z-10 flex flex-col items-center justify-center h-full w-full p-6">
        <div className="text-center mb-8">
          <h2 className="font-heading text-[36px] font-black leading-[0.95] tracking-tight">初回登録</h2>
          <p className="text-muted text-[11px] font-heading uppercase tracking-wider mt-2">パイロット名とエンブレムを登録</p>
        </div>

        {error && (
          <div className="w-full max-w-md mb-6 p-4 rounded-lg border border-red-500/30 bg-red-500/10 text-red-300 text-[11px]">
            {error}
          </div>
        )}

        <Panel title="パイロット名" subtitle="3〜16文字で入力してください">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例：北田 雄紀"
            className="w-full bg-surface border border-line rounded-lg px-4 py-3 text-white focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400 text-[13px]"
          />
        </Panel>

        <Panel title="エンブレム" subtitle="プリセット図形と色を選択">
          <div className="flex flex-wrap gap-4 justify-center">
            {EMBLEM_SHAPES.map((s) => (
              <button
                key={s.id}
                onClick={() => setShape(s.id)}
                className={`relative flex flex-col items-center gap-2 p-3 rounded-lg border transition-all duration-200 ${shape === s.id ? 'border-cyan-400 bg-cyan-500/10' : 'border-transparent hover:border-line-strong hover:bg-white/5'}`}
              >
                <svg className="w-8 h-8 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d={s.path} />
                </svg>
                <span className="text-[10px] font-heading">{s.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2 justify-center">
            {EMBLEM_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-8 h-8 rounded-full border-2 transition-all duration-200 ${color === c ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-surface' : ''} shadow-sm`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </Panel>

        <div className="mt-8 flex items-center justify-between w-full max-w-md">
          <Button variant="ghost" size="lg" onClick={() => navigate('/auth')}>
            キャンセル
          </Button>
          <Button variant="primary" size="lg" onClick={handleSubmit}>
            登録して格納庫へ
          </Button>
        </div>

        <div className="mt-8 flex flex-col items-center gap-2">
          <p className="text-[9px] text-muted font-heading uppercase tracking-wider">H.Y.D.R.A // BUILD 0.1.0</p>
        </div>
      </div>
    </div>
  );
};
