import React, { useState, useEffect, Suspense } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ToastProvider, useToast } from '@/components/ui/Toast';
import { DEFAULT_WALLET } from '@/constants';
import type { WalletBalance, ViewId } from '@/types';

const TitleScreen = React.lazy(() => import('@/screens/TitleScreen').then((m) => ({ default: m.TitleScreen })));
const AuthScreen = React.lazy(() => import('@/screens/AuthScreen').then((m) => ({ default: m.AuthScreen })));
const RegisterScreen = React.lazy(() => import('@/screens/RegisterScreen').then((m) => ({ default: m.RegisterScreen })));
const HangarScreen = React.lazy(() => import('@/screens/HangarScreen').then((m) => ({ default: m.HangarScreen })));
const CustomizeScreen = React.lazy(() => import('@/screens/CustomizeScreen').then((m) => ({ default: m.CustomizeScreen })));
const PaintScreen = React.lazy(() => import('@/screens/PaintScreen').then((m) => ({ default: m.PaintScreen })));
const SortieScreen = React.lazy(() => import('@/screens/SortieScreen').then((m) => ({ default: m.SortieScreen })));
const StoryScreen = React.lazy(() => import('@/screens/StoryScreen').then((m) => ({ default: m.StoryScreen })));
const LobbyScreen = React.lazy(() => import('@/screens/LobbyScreen').then((m) => ({ default: m.LobbyScreen })));
const CombatScreen = React.lazy(() => import('@/screens/CombatScreen').then((m) => ({ default: m.CombatScreen })));
const ResultScreen = React.lazy(() => import('@/screens/ResultScreen').then((m) => ({ default: m.ResultScreen })));
const InventoryScreen = React.lazy(() => import('@/screens/InventoryScreen').then((m) => ({ default: m.InventoryScreen })));
const GachaScreen = React.lazy(() => import('@/screens/GachaScreen').then((m) => ({ default: m.GachaScreen })));
const ManufactureScreen = React.lazy(() => import('@/screens/ManufactureScreen').then((m) => ({ default: m.ManufactureScreen })));
const EnhanceScreen = React.lazy(() => import('@/screens/EnhanceScreen').then((m) => ({ default: m.EnhanceScreen })));
const RepairScreen = React.lazy(() => import('@/screens/RepairScreen').then((m) => ({ default: m.RepairScreen })));
const MarketScreen = React.lazy(() => import('@/screens/MarketScreen').then((m) => ({ default: m.MarketScreen })));
const CodexScreen = React.lazy(() => import('@/screens/CodexScreen').then((m) => ({ default: m.CodexScreen })));
const MissionsScreen = React.lazy(() => import('@/screens/MissionsScreen').then((m) => ({ default: m.MissionsScreen })));
const RankingsScreen = React.lazy(() => import('@/screens/RankingsScreen').then((m) => ({ default: m.RankingsScreen })));
const SocialScreen = React.lazy(() => import('@/screens/SocialScreen').then((m) => ({ default: m.SocialScreen })));
const SettingsScreen = React.lazy(() => import('@/screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen })));
const AdminScreen = React.lazy(() => import('@/screens/AdminScreen').then((m) => ({ default: m.AdminScreen })));
const TrainingScreen = React.lazy(() => import('@/screens/TrainingScreen').then((m) => ({ default: m.TrainingScreen })));

const LazyScreen = ({ component: C, ...props }: { component: React.ComponentType<any>; [key: string]: any }) => (
  <Suspense fallback={null}>
    <C {...props} />
  </Suspense>
);

export const App = () => {
  const [currency, setCurrency] = useState<WalletBalance>(DEFAULT_WALLET);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasSeenTitle, setHasSeenTitle] = useState(false);
  const { addToast } = useToast();
  const location = useLocation();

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
              <Route path="/" element={<LazyScreen component={TitleScreen} onAuth={(_c: boolean) => setIsAuthenticated(_c)} />} />
              <Route path="/auth" element={<LazyScreen component={AuthScreen} onSuccess={(_c: boolean) => setIsAuthenticated(_c)} />} />
              <Route path="/register" element={<LazyScreen component={RegisterScreen} onComplete={(_c: boolean) => { setIsAuthenticated(true); setHasSeenTitle(true); }} />} />
            </Routes>
          ) : (
            <>
              <Sidebar activeView={currentView} />
              <div className="main-content flex-1 min-w-0 flex flex-col">
                <Topbar currency={currency} />
                <main className="page-content flex-1 overflow-x-hidden relative">
                  <Routes>
                    <Route index element={<LazyScreen component={HangarScreen} currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="hangar" element={<LazyScreen component={HangarScreen} currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="customize" element={<LazyScreen component={CustomizeScreen} currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="paint" element={<LazyScreen component={PaintScreen} currency={currency} addToast={addToast} />} />
                    <Route path="sortie" element={<LazyScreen component={SortieScreen} currency={currency} addToast={addToast} />} />
                    <Route path="story" element={<LazyScreen component={StoryScreen} addToast={addToast} />} />
                    <Route path="lobby" element={<LazyScreen component={LobbyScreen} addToast={addToast} />} />
                    <Route path="combat" element={<LazyScreen component={CombatScreen} currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="result" element={<LazyScreen component={ResultScreen} currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="inventory" element={<LazyScreen component={InventoryScreen} addToast={addToast} />} />
                    <Route path="gacha" element={<LazyScreen component={GachaScreen} currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="manufacture" element={<LazyScreen component={ManufactureScreen} currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="enhance" element={<LazyScreen component={EnhanceScreen} addToast={addToast} />} />
                    <Route path="repair" element={<LazyScreen component={RepairScreen} addToast={addToast} />} />
                    <Route path="market" element={<LazyScreen component={MarketScreen} currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="codex" element={<LazyScreen component={CodexScreen} addToast={addToast} />} />
                    <Route path="missions" element={<LazyScreen component={MissionsScreen} currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                    <Route path="rankings" element={<LazyScreen component={RankingsScreen} addToast={addToast} />} />
                    <Route path="social" element={<LazyScreen component={SocialScreen} addToast={addToast} />} />
                    <Route path="settings" element={<LazyScreen component={SettingsScreen} addToast={addToast} />} />
                    <Route path="admin" element={<LazyScreen component={AdminScreen} addToast={addToast} />} />
                    <Route path="training" element={<LazyScreen component={TrainingScreen} currency={currency} onCurrencyChange={setCurrency} addToast={addToast} />} />
                  </Routes>
                </main>
              </div>
            </>
          )}
        </AppShell>
      </BrowserRouter>
    </ToastProvider>
  );
};
