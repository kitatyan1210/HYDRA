import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ToastProvider, useToast } from '@/components/ui/Toast';
import { DEFAULT_WALLET } from '@/constants';
import type { WalletBalance, ViewId } from '@/types';

const screens: Record<string, string> = {
  title: 'タイトル',
  auth: '認証',
  register: '初回登録',
  hangar: '格納庫',
  customize: 'パーツ交換',
  paint: '塗装・命名',
  sortie: '出撃準備',
  story: 'ストーリー',
  lobby: 'ロビー／マッチング',
  combat: '戦闘',
  result: 'リザルト',
  inventory: '所持品',
  gacha: '素材ガチャ',
  manufacture: '製造',
  enhance: '強化',
  repair: '修理',
  market: '取引所',
  codex: '図鑑',
  missions: 'ミッション',
  rankings: 'ランキング',
  social: 'フレンド',
  settings: '設定',
  admin: '管理',
  training: 'トレーニング',
};

export const App = () => {
  const [currency, setCurrency] = useState<WalletBalance>(DEFAULT_WALLET);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasSeenTitle, setHasSeenTitle] = useState(false);
  const { addToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const saved = localStorage.getItem('hydra.front.v1');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        if (data.wallet) setCurrency(data.wallet);
        if (data.authenticated) setIsAuthenticated(true);
        if (data.hasSeenTitle) setHasSeenTitle(true);
      } catch {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      'hydra.front.v1',
      JSON.stringify({ wallet: currency, authenticated: isAuthenticated, hasSeenTitle })
    );
  }, [currency, isAuthenticated, hasSeenTitle]);

  const currentView = (location.pathname.replace(/^\//, '') || 'hangar') as ViewId;

  return (
    <ToastProvider>
      <BrowserRouter>
        <AppShell>
          {!isAuthenticated || !hasSeenTitle ? (
            <Routes>
              <Route path="/" element={<TitleScreen onAuth={(_c: boolean) => setIsAuthenticated(_c)} />} />
              <Route path="/auth" element={<AuthScreen onSuccess={(_c: boolean) => setIsAuthenticated(_c)} />} />
              <Route path="/register" element={<RegisterScreen onComplete={(_c: boolean) => { setIsAuthenticated(true); setHasSeenTitle(true); }} />} />
            </Routes>
          ) : (
            <>
              <Sidebar activeView={currentView} currency={currency} />
              <div className="main-content flex-1 min-w-0 flex flex-col">
                <Topbar currency={currency} />
                <main className="page-content flex-1 overflow-x-hidden relative">
                  <Routes>
                    <Route index element={<HangarScreen currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="hangar" element={<HangarScreen currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="customize" element={<CustomizeScreen currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="paint" element={<PaintScreen currency={currency} addToast={addToast} />} />
                    <Route path="sortie" element={<SortieScreen currency={currency} addToast={addToast} />} />
                    <Route path="story" element={<StoryScreen addToast={addToast} />} />
                    <Route path="lobby" element={<LobbyScreen addToast={addToast} />} />
                    <Route path="combat" element={<CombatScreen currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="result" element={<ResultScreen currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="inventory" element={<InventoryScreen addToast={addToast} />} />
                    <Route path="gacha" element={<GachaScreen currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="manufacture" element={<ManufactureScreen currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="enhance" element={<EnhanceScreen addToast={addToast} />} />
                    <Route path="repair" element={<RepairScreen addToast={addToast} />} />
                    <Route path="market" element={<MarketScreen currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="codex" element={<CodexScreen addToast={addToast} />} />
                    <Route path="missions" element={<MissionsScreen currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="rankings" element={<RankingsScreen addToast={addToast} />} />
                    <Route path="social" element={<SocialScreen addToast={addToast} />} />
                    <Route path="settings" element={<SettingsScreen addToast={addToast} />} />
                    <Route path="admin" element={<AdminScreen addToast={addToast} />} />
                    <Route path="training" element={<TrainingScreen currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                  </Routes>
                </main>
              </div>
            </>
          )}
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
};

// Lazy-loaded screens to keep bundle small
const TitleScreen = React.lazy(() => import('@/screens/TitleScreen'));
const AuthScreen = React.lazy(() => import('@/screens/AuthScreen'));
const RegisterScreen = React.lazy(() => import('@/screens/RegisterScreen'));
const HangarScreen = React.lazy(() => import('@/screens/HangarScreen'));
const CustomizeScreen = React.lazy(() => import('@/screens/CustomizeScreen'));
const PaintScreen = React.lazy(() => import('@/screens/PaintScreen'));
const SortieScreen = React.lazy(() => import('@/screens/SortieScreen'));
const StoryScreen = React.lazy(() => import('@/screens/StoryScreen'));
const LobbyScreen = React.lazy(() => import('@/screens/LobbyScreen'));
const CombatScreen = React.lazy(() => import('@/screens/CombatScreen'));
const ResultScreen = React.lazy(() => import('@/screens/ResultScreen'));
const InventoryScreen = React.lazy(() => import('@/screens/InventoryScreen'));
const GachaScreen = React.lazy(() => import('@/screens/GachaScreen'));
const ManufactureScreen = React.lazy(() => import('@/screens/ManufactureScreen'));
const EnhanceScreen = React.lazy(() => import('@/screens/EnhanceScreen'));
const RepairScreen = React.lazy(() => import('@/screens/RepairScreen'));
const MarketScreen = React.lazy(() => import('@/screens/MarketScreen'));
const CodexScreen = React.lazy(() => import('@/screens/CodexScreen'));
const MissionsScreen = React.lazy(() => import('@/screens/MissionsScreen'));
const RankingsScreen = React.lazy(() => import('@/screens/RankingsScreen'));
const SocialScreen = React.lazy(() => import('@/screens/SocialScreen'));
const SettingsScreen = React.lazy(() => import('@/screens/SettingsScreen'));
const AdminScreen = React.lazy(() => import('@/screens/AdminScreen'));
const TrainingScreen = React.lazy(() => import('@/screens/TrainingScreen'));
