import { useState } from 'react';
import {
  ShieldCheck,
  Sun,
  Moon,
  WifiOff,
  Lock,
  RotateCcw,
  Landmark,
  LifeBuoy,
} from 'lucide-react';
import type { BootstrapPayload, ServicesSubView, ThemeMode } from '../types/esewa';
import { apiRequest, formatNpr } from '../lib/api';

interface MoreProfileViewProps {
  data: BootstrapPayload;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onToggleSmsMode: () => void;
  onLockWallet: () => void;
  onOpenSupport: (sub: ServicesSubView) => void;
  onStoreUpdate: (store: BootstrapPayload) => void;
}

export function MoreProfileView({
  data,
  theme,
  onToggleTheme,
  onToggleSmsMode,
  onLockWallet,
  onOpenSupport,
  onStoreUpdate,
}: MoreProfileViewProps) {
  const [resetting, setResetting] = useState(false);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const fresh = await apiRequest<BootstrapPayload>('/api/demo/reset', { method: 'POST' });
      onStoreUpdate(fresh);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Profile Card */}
      <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#29bb00] text-white text-xl font-extrabold flex items-center justify-center">
            {data.user.avatarInitials}
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">{data.user.name}</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
              {data.user.esewaId} · {data.user.email}
            </p>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#219600] dark:text-[#74d359] mt-1">
              <ShieldCheck className="w-4 h-4" />
              <span>KYC {data.user.kycStatus} · {data.user.tier}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLockWallet}
          className="h-11 px-4 rounded-xl border border-gray-200 dark:border-gray-700 font-bold text-xs flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <Lock className="w-4 h-4 text-[#29bb00]" />
          Lock Wallet
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Preferences & Security */}
        <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Security & Preferences</h3>

          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full p-3.5 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-gray-600" />}
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">Appearance Theme</p>
                <p className="text-xs text-gray-500">Current: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#219600] dark:text-[#74d359]">Switch</span>
          </button>

          <button
            type="button"
            onClick={onToggleSmsMode}
            className="w-full p-3.5 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <WifiOff className="w-5 h-5 text-amber-500" />
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">Offline SMS Mode (BALTXN)</p>
                <p className="text-xs text-gray-500">
                  {data.preferences.smsModeEnabled ? 'Enabled (32121)' : 'Disabled (Online API)'}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#219600] dark:text-[#74d359]">Toggle</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSupport('support')}
            className="w-full p-3.5 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <LifeBuoy className="w-5 h-5 text-[#29bb00]" />
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">Support & Help Desk</p>
                <p className="text-xs text-gray-500">{data.supportTickets.length} support tickets</p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#219600] dark:text-[#74d359]">Open</span>
          </button>
        </div>

        {/* Linked Banks & Limits */}
        <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Linked Banks & Limits</h3>
          <div className="space-y-2">
            {data.linkedBanks.map((b) => (
              <div key={b.id} className="p-3 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] flex items-center gap-3">
                <Landmark className="w-4 h-4 text-[#29bb00] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{b.bankName}</p>
                  <p className="text-[11px] text-gray-500 tabular-nums">{b.accountNumberMasked}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 text-xs space-y-1.5 tabular-nums">
            <div className="flex justify-between">
              <span className="text-gray-500">Demo MPIN</span>
              <span className="font-mono font-bold">{data.user.mpin}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">P2P Daily Limit</span>
              <span className="font-bold">{formatNpr(data.limits.p2pDailyMax)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">QR Daily Limit</span>
              <span className="font-bold">{formatNpr(data.limits.qrDailyMax)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={resetting}
            onClick={handleResetDemo}
            className="w-full h-11 rounded-xl border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 text-xs font-bold flex items-center justify-center gap-2 hover:bg-red-50 dark:hover:bg-red-500/10"
          >
            <RotateCcw className="w-4 h-4" />
            {resetting ? 'Resetting...' : 'Reset Demo Wallet Data'}
          </button>
        </div>
      </div>
    </div>
  );
}
