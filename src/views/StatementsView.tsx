import { useMemo, useState } from 'react';
import {
  Search,
  Download,
  ArrowDownLeft,
  ArrowUpRight,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  BootstrapPayload,
  StatementTransaction,
  TransactionChannel,
} from '../types/esewa';
import { downloadTextFile, formatDateTime, formatNpr } from '../lib/api';

const CHANNELS: ('ALL' | TransactionChannel)[] = [
  'ALL',
  'QR',
  'P2P',
  'LOAD',
  'UTILITY',
  'BANK',
  'TRAVEL',
  'OFFLINE',
  'SAVINGS',
  'FINHUB',
  'PAYCIRCLE',
];

interface StatementsViewProps {
  data: BootstrapPayload;
  onSelectTransaction: (txn: StatementTransaction) => void;
}

export function StatementsView({ data, onSelectTransaction }: StatementsViewProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'CREDIT' | 'DEBIT'>('ALL');
  const [channelFilter, setChannelFilter] = useState<'ALL' | TransactionChannel>('ALL');
  const [dateRange, setDateRange] = useState<'ALL' | 'TODAY' | '7D' | '30D'>('ALL');

  const filtered = useMemo(() => {
    const now = Date.now();
    return data.statements.filter((t) => {
      if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      if (channelFilter !== 'ALL' && t.channel !== channelFilter) return false;
      if (dateRange !== 'ALL') {
        const ageHours = (now - new Date(t.timestamp).getTime()) / 3600000;
        if (dateRange === 'TODAY' && ageHours > 24) return false;
        if (dateRange === '7D' && ageHours > 24 * 7) return false;
        if (dateRange === '30D' && ageHours > 24 * 30) return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase();
        const hit =
          t.title.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          t.counterparty.toLowerCase().includes(q) ||
          t.remarks.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [data.statements, typeFilter, channelFilter, dateRange, query]);

  const totals = useMemo(() => {
    let credits = 0;
    let debits = 0;
    let cashback = 0;
    for (const t of filtered) {
      if (t.type === 'CREDIT') credits += t.amount;
      else debits += t.amount;
      cashback += t.cashback;
    }
    return { credits, debits, cashback };
  }, [filtered]);

  const exportCsv = () => {
    const header = [
      'Code',
      'Date',
      'Title',
      'Counterparty',
      'Channel',
      'Type',
      'Amount',
      'Charge',
      'Cashback',
      'Status',
      'Category',
      'BalanceAfter',
      'Remarks',
    ].join(',');
    const rows = filtered.map((t) =>
      [
        t.code,
        t.timestamp,
        `"${t.title.replace(/"/g, '""')}"`,
        `"${t.counterparty.replace(/"/g, '""')}"`,
        t.channel,
        t.type,
        t.amount.toFixed(2),
        t.charge.toFixed(2),
        t.cashback.toFixed(2),
        t.status,
        `"${t.pfmCategory}"`,
        t.balanceAfter.toFixed(2),
        `"${t.remarks.replace(/"/g, '""')}"`,
      ].join(',')
    );
    downloadTextFile(`eSewa-Statements-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...rows].join('\n'), 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Account Statements</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {filtered.length} transactions shown · Click any row for receipt & PFM tagging
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="h-10 px-4 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white text-xs font-bold flex items-center gap-2 transition"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">Total Credits</p>
          <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
            + {formatNpr(totals.credits, data.balances.balanceVisible)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">Total Debits</p>
          <p className="text-lg font-extrabold text-gray-900 dark:text-white tabular-nums mt-0.5">
            - {formatNpr(totals.debits, data.balances.balanceVisible)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">Cashback Earned</p>
          <p className="text-lg font-extrabold text-[#219600] dark:text-[#74d359] tabular-nums mt-0.5">
            {formatNpr(totals.cashback, data.balances.balanceVisible)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ref code, merchant, remarks..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] text-xs"
            />
          </div>

          <div className="md:col-span-3 flex gap-1 bg-[#f4f6f8] dark:bg-[#0b1116] p-1 rounded-xl">
            {(['ALL', 'CREDIT', 'DEBIT'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`flex-1 h-8 rounded-lg text-xs font-bold transition ${
                  typeFilter === t ? 'bg-[#29bb00] text-white' : 'text-gray-600 dark:text-gray-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="md:col-span-2">
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value as 'ALL' | TransactionChannel)}
              className="w-full h-10 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-xs font-semibold"
            >
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  Channel: {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as 'ALL' | 'TODAY' | '7D' | '30D')}
              className="w-full h-10 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-xs font-semibold"
            >
              <option value="ALL">All Dates</option>
              <option value="TODAY">Last 24h</option>
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
            </select>
          </div>
        </div>
      </div>

      {/* Ledger Table / List */}
      <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden divide-y divide-gray-100 dark:divide-gray-800">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <SlidersHorizontal className="w-8 h-8 text-gray-400 mx-auto" />
            <p className="text-sm font-bold text-gray-900 dark:text-white">No matching transactions</p>
            <p className="text-xs text-gray-500">Adjust your search or channel filters.</p>
          </div>
        ) : (
          filtered.map((txn) => (
            <button
              key={txn.code}
              type="button"
              onClick={() => onSelectTransaction(txn)}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-gray-50 dark:hover:bg-gray-800/40 text-left transition"
            >
              <div className="flex items-center gap-3.5 min-w-0">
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
                    <span className="font-mono">{txn.code}</span> · {txn.channel} · {formatDateTime(txn.timestamp)} ·{' '}
                    {txn.status}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p
                  className={`text-sm font-extrabold tabular-nums ${
                    txn.type === 'CREDIT'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-gray-900 dark:text-white'
                  }`}
                >
                  {txn.type === 'CREDIT' ? '+' : '-'} {formatNpr(txn.amount, data.balances.balanceVisible)}
                </p>
                <p className="text-[11px] text-gray-400 tabular-nums">
                  Bal: {formatNpr(txn.balanceAfter, data.balances.balanceVisible)}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
