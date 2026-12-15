import { useState } from 'react';
import {
  Eye,
  EyeOff,
  RefreshCw,
  PlusCircle,
  Send,
  Landmark,
  Wifi,
  Smartphone,
  Zap,
  Droplets,
  Tv,
  Plane,
  Bus,
  PiggyBank,
  HandCoins,
  PieChart,
  Users,
  Shield,
  LifeBuoy,
  ChevronRight,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  Lock,
} from 'lucide-react';
import type {
  ActiveTab,
  BootstrapPayload,
  ServicesSubView,
  StatementTransaction,
  ThemeMode,
} from '../types/esewa';
import { formatDateTime, formatNpr } from '../lib/api';
import { LottieIcon } from '../components/LottieIcon';

interface HomeDashboardProps {
  data: BootstrapPayload;
  theme: ThemeMode;
  refreshing: boolean;
  onRefresh: () => void;
  onToggleBalanceVisibility: () => void;
  onOpenSendMoney: (subtab?: 'p2p' | 'bank' | 'requests' | 'escrow' | 'gift', prefillId?: string) => void;
  onOpenLoadMoney: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onOpenService: (sub: ServicesSubView) => void;
  onOpenOfflinePay: () => void;
  onSelectTransaction: (txn: StatementTransaction) => void;
}

export function HomeDashboard({
  data,
  theme,
  refreshing,
  onRefresh,
  onToggleBalanceVisibility,
  onOpenSendMoney,
  onOpenLoadMoney,
  onNavigateTab,
  onOpenService,
  onOpenOfflinePay,
  onSelectTransaction,
}: HomeDashboardProps) {
  const [serviceSearch, setServiceSearch] = useState('');
  const { balances, statements, savedPayments, securedTransfers } = data;
  const activeEscrowCount = securedTransfers.filter((s) => s.status === 'HELD_IN_ESCROW').length;

  const services: {
    id: ServicesSubView;
    label: string;
    subtitle: string;
    icon: typeof Smartphone;
    accent: string;
  }[] = [
    { id: 'topup', label: 'Topup & Packs', subtitle: 'NTC · Ncell · 2% Bonus', icon: Smartphone, accent: 'text-emerald-600 dark:text-emerald-400' },
    { id: 'nea', label: 'NEA Electricity', subtitle: '700+ Counters', icon: Zap, accent: 'text-amber-600 dark:text-amber-400' },
    { id: 'khanepani', label: 'Khanepani Water', subtitle: '650+ Boards', icon: Droplets, accent: 'text-sky-600 dark:text-sky-400' },
    { id: 'isp', label: 'Internet & TV', subtitle: 'WorldLink · DishHome', icon: Tv, accent: 'text-indigo-600 dark:text-indigo-400' },
    { id: 'travel', label: 'Airlines & Bus', subtitle: 'Buddha · Yeti · BusSewa', icon: Plane, accent: 'text-blue-600 dark:text-blue-400' },
    { id: 'finhub', label: 'FinHub Loans', subtitle: 'Instant Credit & EMI', icon: HandCoins, accent: 'text-violet-600 dark:text-violet-400' },
    { id: 'savings', label: 'eSewa Savings', subtitle: '7.5% p.a. SAYP', icon: PiggyBank, accent: 'text-teal-600 dark:text-teal-400' },
    { id: 'pfm', label: 'Finance Manager', subtitle: 'Budgets & Analytics', icon: PieChart, accent: 'text-rose-600 dark:text-rose-400' },
    { id: 'paycircle', label: 'PayCircle', subtitle: 'Split Bills & Gifts', icon: Users, accent: 'text-pink-600 dark:text-pink-400' },
    { id: 'travel', label: 'BusSewa', subtitle: 'Seat Picker', icon: Bus, accent: 'text-orange-600 dark:text-orange-400' },
    { id: 'hub', label: 'Insurance & Gov', subtitle: 'Bluebook · Tax · Life', icon: Shield, accent: 'text-cyan-600 dark:text-cyan-400' },
    { id: 'support', label: 'Help & Tickets', subtitle: '24/7 Support Desk', icon: LifeBuoy, accent: 'text-gray-600 dark:text-gray-300' },
  ];

  const filteredServices = serviceSearch.trim()
    ? services.filter(
        (s) =>
          s.label.toLowerCase().includes(serviceSearch.toLowerCase()) ||
          s.subtitle.toLowerCase().includes(serviceSearch.toLowerCase())
      )
    : services;

  return (
    <div className="space-y-6">
      {/* Top Grid: Balance Card + Quick Actions + Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 cols: Signature Green Wallet Card + 4 Quick Actions */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#29bb00] via-[#25a800] to-[#1e8800] text-white p-5 sm:p-6 shadow-lg shadow-[#29bb00]/15">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-white/85 text-xs font-semibold uppercase tracking-wider">
                  <span>Available Balance</span>
                  <button
                    type="button"
                    onClick={onToggleBalanceVisibility}
                    className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
                    aria-label={balances.balanceVisible ? 'Hide balance' : 'Show balance'}
                  >
                    {balances.balanceVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>

                {refreshing ? (
                  <div className="h-10 w-52 rounded-xl bg-white/20 animate-pulse mt-1" />
                ) : (
                  <div className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums mt-1">
                    {formatNpr(balances.available, balances.balanceVisible)}
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/90 tabular-nums">
                  <button
                    type="button"
                    onClick={() => onOpenSendMoney('escrow')}
                    className="hover:underline flex items-center gap-1"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      Lien / Escrow: {formatNpr(balances.lien, balances.balanceVisible)}
                      {activeEscrowCount > 0 ? ` (${activeEscrowCount} active)` : ''}
                    </span>
                  </button>
                  <span>·</span>
                  <span>Secondary: {formatNpr(balances.secondary, balances.balanceVisible)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/25 flex items-center gap-1.5 text-xs font-semibold transition shrink-0"
                aria-label="Refresh wallet balance"
              >
                {refreshing ? (
                  <LottieIcon
                    file={theme === 'dark' ? 'ic_loader_dark.json' : 'ic_loader_light.json'}
                    className="w-5 h-5"
                  />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>

            {/* Rewards Row */}
            <div className="mt-5 pt-4 border-t border-white/20 grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2.5 bg-white/12 rounded-2xl px-3 py-2">
                <LottieIcon file="ic_reward_esewa_light.json" className="w-8 h-8 shrink-0" loop={false} />
                <div className="min-w-0">
                  <p className="text-[11px] text-white/80 font-medium">Reward Points</p>
                  <p className="text-sm font-bold tabular-nums">{balances.rewardPoints.toLocaleString()} pts</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 bg-white/12 rounded-2xl px-3 py-2">
                <LottieIcon file="ic_reward_fonepoints_light.json" className="w-8 h-8 shrink-0" loop={false} />
                <div className="min-w-0">
                  <p className="text-[11px] text-white/80 font-medium">Fonepoints</p>
                  <p className="text-sm font-bold tabular-nums">{balances.fonepoints.toLocaleString()} pts</p>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Primary Quick Actions */}
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onOpenLoadMoney}
              className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-center gap-2 hover:border-[#29bb00] active:scale-[0.98] transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#e7f8e3] dark:bg-[#29bb00]/15 text-[#219600] dark:text-[#74d359] flex items-center justify-center">
                <PlusCircle className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-gray-800 dark:text-gray-100 text-center">Load Money</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSendMoney('p2p')}
              className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-center gap-2 hover:border-[#29bb00] active:scale-[0.98] transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#e7f8e3] dark:bg-[#29bb00]/15 text-[#219600] dark:text-[#74d359] flex items-center justify-center">
                <Send className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-gray-800 dark:text-gray-100 text-center">Send Money</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSendMoney('bank')}
              className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-center gap-2 hover:border-[#29bb00] active:scale-[0.98] transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#e7f8e3] dark:bg-[#29bb00]/15 text-[#219600] dark:text-[#74d359] flex items-center justify-center">
                <Landmark className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-gray-800 dark:text-gray-100 text-center">Bank Transfer</span>
            </button>

            <button
              type="button"
              onClick={onOpenOfflinePay}
              className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-center gap-2 hover:border-[#29bb00] active:scale-[0.98] transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#e7f8e3] dark:bg-[#29bb00]/15 text-[#219600] dark:text-[#74d359] flex items-center justify-center">
                <Wifi className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-gray-800 dark:text-gray-100 text-center">Offline Pay</span>
            </button>
          </div>
        </div>

        {/* Right 5 cols: Saved Shortcuts + Promo Banner */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-gray-900 dark:text-white">Saved Shortcuts</h2>
              <button
                type="button"
                onClick={() => onOpenService('hub')}
                className="text-xs font-semibold text-[#219600] dark:text-[#74d359] hover:underline"
              >
                All services
              </button>
            </div>
            <div className="space-y-2">
              {savedPayments.slice(0, 4).map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    if (sp.serviceType === 'P2P') onOpenSendMoney('p2p', sp.identifier);
                    else if (sp.serviceType === 'NEA') onOpenService('nea');
                    else if (sp.serviceType === 'KHANEPANI') onOpenService('khanepani');
                    else if (sp.serviceType === 'ISP') onOpenService('isp');
                    else onOpenService('topup');
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] hover:bg-[#e7f8e3] dark:hover:bg-[#29bb00]/15 flex items-center justify-between gap-3 transition text-left"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{sp.label}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate tabular-nums">
                      {sp.identifier} · {sp.meta}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs font-bold text-[#219600] dark:text-[#74d359] tabular-nums">
                      {formatNpr(sp.defaultAmount)}
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-r from-[#131b22] to-[#1e2d24] text-white rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#74d359] uppercase tracking-wider">Fonepay & eSewa QR</p>
              <h3 className="text-sm sm:text-base font-bold leading-snug">
                Use promo <span className="font-mono text-[#74d359]">ESEWA50</span> or <span className="font-mono text-[#74d359]">CASHBACK10</span>
              </h3>
              <p className="text-xs text-gray-300">Instant QR discounts + cross-border NPCI UPI support</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('scan')}
              className="h-10 px-4 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white text-xs font-bold shrink-0 transition"
            >
              Scan QR
            </button>
          </div>
        </div>
      </div>

      {/* Categorized Services Grid */}
      <section className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">Popular Services</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Utilities, travel ticketing, savings, loans & PayCircle</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={serviceSearch}
              onChange={(e) => setServiceSearch(e.target.value)}
              placeholder="Find NEA, Khanepani, Flights..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#29bb00]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2.5 sm:gap-3">
          {filteredServices.map((svc) => {
            const Icon = svc.icon;
            return (
              <button
                key={svc.label}
                type="button"
                onClick={() => onOpenService(svc.id)}
                className="p-3.5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-[#f9fafb] dark:bg-[#0b1116]/70 hover:border-[#29bb00] hover:bg-[#e7f8e3]/40 dark:hover:bg-[#29bb00]/10 flex flex-col items-start text-left gap-2 transition"
              >
                <div className={`w-9 h-9 rounded-xl bg-white dark:bg-[#131b22] border border-gray-100 dark:border-gray-800 flex items-center justify-center ${svc.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900 dark:text-white">{svc.label}</p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{svc.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Transactions */}
      <section className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">Recent Activity</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Tap any item for full receipt and PFM category tag</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('statements')}
            className="h-9 px-3 rounded-xl text-xs font-semibold text-[#219600] dark:text-[#74d359] hover:bg-[#e7f8e3] dark:hover:bg-[#29bb00]/15 flex items-center gap-1"
          >
            View All
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {statements.slice(0, 6).map((txn) => (
            <button
              key={txn.code}
              type="button"
              onClick={() => onSelectTransaction(txn)}
              className="w-full px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-gray-50 dark:hover:bg-gray-800/40 text-left transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    txn.type === 'CREDIT'
                      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  {txn.type === 'CREDIT' ? (
                    <ArrowDownLeft className="w-5 h-5" />
                  ) : (
                    <ArrowUpRight className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{txn.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate tabular-nums">
                    {txn.channel} · {formatDateTime(txn.timestamp)} · {txn.status}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p
                  className={`text-sm font-bold tabular-nums ${
                    txn.type === 'CREDIT'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-gray-900 dark:text-white'
                  }`}
                >
                  {txn.type === 'CREDIT' ? '+' : '-'} {formatNpr(txn.amount, balances.balanceVisible)}
                </p>
                <p className="text-[11px] text-gray-400 tabular-nums">{txn.pfmCategory}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
