import type { ReactNode } from 'react';
import {
  Home,
  FileText,
  QrCode,
  Grid2x2,
  Sun,
  Moon,
  Lock,
  Bell,
  WifiOff,
  Send,
  PlusCircle,
} from 'lucide-react';
import type { ActiveTab, ThemeMode, WalletUser } from '../types/esewa';
import { LottieIcon } from './LottieIcon';

interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onQuickNavigate: (target: 'send' | 'load' | 'scan' | 'notifications') => void;
  user: WalletUser;
  theme: ThemeMode;
  smsModeEnabled: boolean;
  unreadNotifications: number;
  onToggleTheme: () => void;
  onToggleSmsMode: () => void;
  onLockWallet: () => void;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onSelectTab,
  onQuickNavigate,
  user,
  theme,
  smsModeEnabled,
  unreadNotifications,
  onToggleTheme,
  onToggleSmsMode,
  onLockWallet,
  children,
}: AppShellProps) {
  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'statements', label: 'Statements' },
    { id: 'scan', label: 'Scan & Pay' },
    { id: 'services', label: 'Services' },
    { id: 'more', label: 'More' },
  ];

  return (
    <div className="min-h-screen bg-[#f4f6f8] dark:bg-[#0b1116] text-gray-900 dark:text-gray-100 flex">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 bg-white dark:bg-[#131b22] border-r border-gray-200 dark:border-gray-800 sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#29bb00] text-white font-extrabold text-lg flex items-center justify-center shadow-sm">
            eS
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight text-gray-900 dark:text-white leading-none">
              eSewa
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Digital Wallet · v4.9</div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full h-12 px-4 rounded-xl flex items-center gap-3 text-sm font-semibold transition ${
                  active
                    ? 'bg-[#e7f8e3] dark:bg-[#29bb00]/15 text-[#219600] dark:text-[#74d359]'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/70'
                }`}
              >
                {item.id === 'home' && <Home className="w-5 h-5" />}
                {item.id === 'statements' && <FileText className="w-5 h-5" />}
                {item.id === 'scan' && <QrCode className="w-5 h-5" />}
                {item.id === 'services' && <Grid2x2 className="w-5 h-5" />}
                {item.id === 'more' && (
                  <LottieIcon
                    file={theme === 'dark' ? 'ic_more_dark.json' : 'ic_more_light.json'}
                    className="w-5 h-5"
                    loop={false}
                  />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-gray-100 dark:border-gray-800 space-y-1.5">
            <div className="px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Quick Actions
            </div>
            <button
              type="button"
              onClick={() => onQuickNavigate('load')}
              className="w-full h-11 px-4 rounded-xl flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/70 transition"
            >
              <PlusCircle className="w-4 h-4 text-[#29bb00]" />
              <span>Load Money</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickNavigate('send')}
              className="w-full h-11 px-4 rounded-xl flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/70 transition"
            >
              <Send className="w-4 h-4 text-[#29bb00]" />
              <span>Send Money</span>
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-full bg-[#29bb00] text-white font-bold flex items-center justify-center shrink-0">
              {user.avatarInitials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{user.name}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
                {user.esewaId} · {user.kycStatus}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              className="h-10 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center gap-1.5 text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <button
              type="button"
              onClick={onLockWallet}
              className="h-10 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center gap-1.5 text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <Lock className="w-4 h-4" />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Offline SMS Mode Banner */}
        {smsModeEnabled && (
          <div className="bg-amber-500 text-amber-950 px-4 py-2 text-xs font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>Offline SMS Mode Active · Transfers route via BALTXN shortcode 32121</span>
            </div>
            <button
              type="button"
              onClick={onToggleSmsMode}
              className="underline font-bold shrink-0"
            >
              Go Online
            </button>
          </div>
        )}

        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#131b22]/95 backdrop-blur-md border-b border-gray-200/80 dark:border-gray-800 px-4 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-[#29bb00] text-white font-extrabold text-sm flex items-center justify-center">
              eS
            </div>
            <div>
              <p className="text-sm font-bold leading-none text-gray-900 dark:text-white">{user.name}</p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 tabular-nums mt-0.5">
                {user.esewaId} · {user.tier}
              </p>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-2">
            <h1 className="text-base font-bold text-gray-900 dark:text-white capitalize">
              {activeTab === 'home'
                ? 'Wallet Dashboard'
                : activeTab === 'scan'
                  ? 'Scan & Pay · Offline QR'
                  : activeTab}
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleSmsMode}
              className={`h-10 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                smsModeEnabled
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
              title="Toggle Offline SMS Mode"
            >
              <WifiOff className="w-4 h-4" />
              <span className="hidden sm:inline">{smsModeEnabled ? 'SMS Mode' : 'Online'}</span>
            </button>

            <button
              type="button"
              onClick={() => onQuickNavigate('notifications')}
              className="relative w-10 h-10 rounded-xl flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifications}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={onLockWallet}
              className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Lock Wallet"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile BottomAppBar with raised center QR Scan FAB */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#131b22]/95 backdrop-blur-md border-t border-gray-200 dark:border-gray-800 h-16 px-2 grid grid-cols-5 items-center"
      >
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`h-12 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeTab === 'home' ? 'text-[#29bb00]' : 'text-gray-500 dark:text-gray-400'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('statements')}
          className={`h-12 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeTab === 'statements' ? 'text-[#29bb00]' : 'text-gray-500 dark:text-gray-400'
          }`}
        >
          <FileText className="w-5 h-5" />
          <span>Statement</span>
        </button>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onSelectTab('scan')}
            aria-label="Scan and Pay"
            className={`-mt-6 w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition active:scale-95 ${
              activeTab === 'scan'
                ? 'bg-[#219600] ring-4 ring-[#29bb00]/25'
                : 'bg-[#29bb00] hover:bg-[#219600]'
            } text-white`}
          >
            <QrCode className="w-6 h-6" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('services')}
          className={`h-12 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeTab === 'services' ? 'text-[#29bb00]' : 'text-gray-500 dark:text-gray-400'
          }`}
        >
          <Grid2x2 className="w-5 h-5" />
          <span>Services</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('more')}
          className={`h-12 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeTab === 'more' ? 'text-[#29bb00]' : 'text-gray-500 dark:text-gray-400'
          }`}
        >
          <LottieIcon
            file={theme === 'dark' ? 'ic_more_dark.json' : 'ic_more_light.json'}
            className="w-5 h-5"
            loop={false}
          />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
