import { useEffect, useState } from 'react';
import type {
  ActiveTab,
  BootstrapPayload,
  ServicesSubView,
  StatementTransaction,
} from './types/esewa';
import { apiRequest } from './lib/api';
import { AppShell } from './components/AppShell';
import { LockScreen } from './components/LockScreen';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { PostTransactionModal } from './components/PostTransactionModal';
import { HomeDashboard } from './views/HomeDashboard';
import { SendMoneyView } from './views/SendMoneyView';
import { QrScanPayView } from './views/QrScanPayView';
import { LoadMoneyView } from './views/LoadMoneyView';
import { StatementsView } from './views/StatementsView';
import { ServicesHubView } from './views/ServicesHubView';
import { MoreProfileView } from './views/MoreProfileView';
import { LottieIcon } from './components/LottieIcon';

export default function App() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [homeMode, setHomeMode] = useState<'dashboard' | 'send' | 'load'>('dashboard');
  const [sendSubTab, setSendSubTab] = useState<'p2p' | 'bank' | 'requests' | 'escrow' | 'gift'>('p2p');
  const [prefillRecipient, setPrefillRecipient] = useState('');
  const [qrTab, setQrTab] = useState<'scan' | 'favorites' | 'myqr' | 'offline'>('scan');
  const [servicesSubView, setServicesSubView] = useState<ServicesSubView>('hub');
  const [refreshing, setRefreshing] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<StatementTransaction | null>(null);

  const loadBootstrap = async () => {
    try {
      const store = await apiRequest<BootstrapPayload>('/api/bootstrap');
      setData(store);
      setLoadError(null);
    } catch (err) {
      setLoadError((err as Error).message);
    }
  };

  useEffect(() => {
    loadBootstrap();
  }, []);

  useEffect(() => {
    if (!data) return;
    const root = document.documentElement;
    if (data.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [data?.preferences.theme, data]);

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f6f8] p-6 text-center">
        <div className="max-w-sm bg-white rounded-2xl p-6 border border-gray-200 space-y-3">
          <h2 className="text-base font-bold text-gray-900">Could not load wallet</h2>
          <p className="text-xs text-gray-500">{loadError}</p>
          <button
            type="button"
            onClick={loadBootstrap}
            className="h-10 px-4 rounded-xl bg-[#29bb00] text-white text-xs font-bold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f4f6f8] dark:bg-[#0b1116] gap-3">
        <LottieIcon file="ic_loader_light.json" className="w-14 h-14" />
        <p className="text-xs font-semibold text-gray-500">Loading eSewa Wallet...</p>
      </div>
    );
  }

  if (locked) {
    return <LockScreen user={data.user} onUnlock={() => setLocked(false)} />;
  }

  const handleToggleTheme = async () => {
    const nextTheme = data.preferences.theme === 'dark' ? 'light' : 'dark';
    const res = await apiRequest<{ preferences: BootstrapPayload['preferences'] }>('/api/preferences', {
      method: 'POST',
      body: JSON.stringify({ theme: nextTheme }),
    });
    setData({ ...data, preferences: res.preferences });
  };

  const handleToggleSmsMode = async () => {
    const res = await apiRequest<{ preferences: BootstrapPayload['preferences'] }>('/api/preferences', {
      method: 'POST',
      body: JSON.stringify({ smsModeEnabled: !data.preferences.smsModeEnabled }),
    });
    setData({ ...data, preferences: res.preferences });
  };

  const handleToggleBalanceVisibility = async () => {
    const res = await apiRequest<{ balances: BootstrapPayload['balances'] }>('/api/wallet/toggle-visibility', {
      method: 'POST',
    });
    setData({ ...data, balances: res.balances });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await apiRequest<{ balances: BootstrapPayload['balances']; limits: BootstrapPayload['limits'] }>(
        '/api/wallet/refresh',
        { method: 'POST' }
      );
      setData({ ...data, balances: res.balances, limits: res.limits });
    } finally {
      setTimeout(() => setRefreshing(false), 450);
    }
  };

  const handleMarkAllRead = async () => {
    const res = await apiRequest<{ notifications: BootstrapPayload['notifications'] }>(
      '/api/notifications/read-all',
      { method: 'POST' }
    );
    setData({ ...data, notifications: res.notifications });
  };

  const unreadCount = data.notifications.filter((n) => !n.read).length;

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'home') setHomeMode('dashboard');
          if (tab === 'scan') setQrTab('scan');
        }}
        onQuickNavigate={(target) => {
          if (target === 'notifications') {
            setNotifOpen(true);
            return;
          }
          if (target === 'scan') {
            setQrTab('scan');
            setActiveTab('scan');
            return;
          }
          setActiveTab('home');
          if (target === 'send') {
            setSendSubTab('p2p');
            setPrefillRecipient('');
            setHomeMode('send');
          } else if (target === 'load') {
            setHomeMode('load');
          }
        }}
        user={data.user}
        theme={data.preferences.theme}
        smsModeEnabled={data.preferences.smsModeEnabled}
        unreadNotifications={unreadCount}
        onToggleTheme={handleToggleTheme}
        onToggleSmsMode={handleToggleSmsMode}
        onLockWallet={() => setLocked(true)}
      >
        {activeTab === 'home' && homeMode === 'dashboard' && (
          <HomeDashboard
            data={data}
            theme={data.preferences.theme}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            onToggleBalanceVisibility={handleToggleBalanceVisibility}
            onOpenSendMoney={(subtab = 'p2p', prefillId = '') => {
              setSendSubTab(subtab);
              setPrefillRecipient(prefillId);
              setHomeMode('send');
            }}
            onOpenLoadMoney={() => setHomeMode('load')}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenService={(sub) => {
              setServicesSubView(sub);
              setActiveTab('services');
            }}
            onOpenOfflinePay={() => {
              setQrTab('offline');
              setActiveTab('scan');
            }}
            onSelectTransaction={(txn) => setActiveReceipt(txn)}
          />
        )}

        {activeTab === 'home' && homeMode === 'send' && (
          <SendMoneyView
            data={data}
            initialSubTab={sendSubTab}
            prefillRecipientId={prefillRecipient}
            onBack={() => setHomeMode('dashboard')}
            onStoreUpdate={setData}
            onTransactionComplete={(txn) => setActiveReceipt(txn)}
          />
        )}

        {activeTab === 'home' && homeMode === 'load' && (
          <LoadMoneyView
            data={data}
            onBack={() => setHomeMode('dashboard')}
            onStoreUpdate={setData}
            onTransactionComplete={(txn) => setActiveReceipt(txn)}
          />
        )}

        {activeTab === 'scan' && (
          <QrScanPayView
            key={qrTab}
            data={data}
            initialTab={qrTab}
            onStoreUpdate={setData}
            onTransactionComplete={(txn) => setActiveReceipt(txn)}
          />
        )}

        {activeTab === 'statements' && (
          <StatementsView data={data} onSelectTransaction={(txn) => setActiveReceipt(txn)} />
        )}

        {activeTab === 'services' && (
          <ServicesHubView
            data={data}
            subView={servicesSubView}
            onChangeSubView={setServicesSubView}
            onStoreUpdate={setData}
            onTransactionComplete={(txn) => setActiveReceipt(txn)}
            onOpenGift={() => {
              setSendSubTab('gift');
              setActiveTab('home');
              setHomeMode('send');
            }}
          />
        )}

        {activeTab === 'more' && (
          <MoreProfileView
            data={data}
            theme={data.preferences.theme}
            onToggleTheme={handleToggleTheme}
            onToggleSmsMode={handleToggleSmsMode}
            onLockWallet={() => setLocked(true)}
            onOpenSupport={(sub) => {
              setServicesSubView(sub);
              setActiveTab('services');
            }}
            onStoreUpdate={setData}
          />
        )}
      </AppShell>

      <NotificationsDrawer
        open={notifOpen}
        notifications={data.notifications}
        onClose={() => setNotifOpen(false)}
        onMarkAllRead={handleMarkAllRead}
      />

      <PostTransactionModal
        transaction={activeReceipt}
        theme={data.preferences.theme}
        userName={data.user.name}
        userId={data.user.esewaId}
        onClose={() => setActiveReceipt(null)}
        onCategoryUpdated={(updated) => {
          setActiveReceipt(updated);
          setData({
            ...data,
            statements: data.statements.map((s) => (s.code === updated.code ? updated : s)),
          });
        }}
      />
    </>
  );
}
