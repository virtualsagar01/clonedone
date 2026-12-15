import { useState } from 'react';
import { Download, Check, X, Share2, Tag } from 'lucide-react';
import type { PfmCategory, StatementTransaction, ThemeMode } from '../types/esewa';
import { LottieIcon } from './LottieIcon';
import { apiRequest, downloadTransactionReceipt, formatDateTime, formatNpr } from '../lib/api';

const PFM_CATEGORIES: PfmCategory[] = [
  'Food & Dining',
  'Utilities & Bills',
  'Transfers',
  'Transport & Travel',
  'Shopping',
  'Savings & Loans',
  'Income & Loads',
  'Other',
];

interface PostTransactionModalProps {
  transaction: StatementTransaction | null;
  theme: ThemeMode;
  userName: string;
  userId: string;
  onClose: () => void;
  onCategoryUpdated?: (updated: StatementTransaction) => void;
}

export function PostTransactionModal({
  transaction,
  theme,
  userName,
  userId,
  onClose,
  onCategoryUpdated,
}: PostTransactionModalProps) {
  const [selectedCat, setSelectedCat] = useState<PfmCategory | null>(null);
  const [copied, setCopied] = useState(false);

  if (!transaction) return null;

  const activeCategory = selectedCat ?? transaction.pfmCategory;

  const lottieFile =
    transaction.status === 'PENDING'
      ? theme === 'dark'
        ? 'payment_pending_dark.json'
        : 'payment_pending_light.json'
      : transaction.status === 'AMBIGUOUS'
        ? theme === 'dark'
          ? 'payment_ambiguous_dark.json'
          : 'payment_ambiguous_light.json'
        : theme === 'dark'
          ? 'payment_success_dark.json'
          : 'payment_success_light.json';

  const statusHeadline =
    transaction.status === 'PENDING'
      ? 'Transaction Pending'
      : transaction.status === 'AMBIGUOUS'
        ? 'Status Under Verification'
        : 'Transaction Successful';

  const handleTagChange = async (cat: PfmCategory) => {
    setSelectedCat(cat);
    try {
      const res = await apiRequest<{ transaction: StatementTransaction }>(
        `/api/statements/${transaction.code}/category`,
        { method: 'PATCH', body: JSON.stringify({ category: cat }) }
      );
      onCategoryUpdated?.(res.transaction);
    } catch {
      // ignore non-critical tag error
    }
  };

  const handleCopyRef = () => {
    navigator.clipboard?.writeText(
      `eSewa Ref: ${transaction.code} | ${transaction.title} | ${formatNpr(transaction.amount)}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full sm:max-w-lg bg-white dark:bg-[#131b22] rounded-t-3xl sm:rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xl max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-5 pt-4">
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            Ref: <span className="font-mono text-gray-900 dark:text-white">{transaction.code}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Close receipt"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pb-6 pt-1 text-center">
          <div className="flex justify-center">
            <LottieIcon file={lottieFile} className="w-24 h-24" loop={transaction.status !== 'COMPLETE'} />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-1">{statusHeadline}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{transaction.title}</p>

          <div className="mt-4 py-3 px-4 rounded-2xl bg-[#f4f6f8] dark:bg-[#0b1116]">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {transaction.type === 'CREDIT' ? 'Credited Amount' : 'Paid Amount'}
            </p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white tabular-nums mt-0.5">
              {formatNpr(transaction.amount)}
            </p>
            {transaction.cashback > 0 && (
              <p className="text-xs font-semibold text-[#219600] dark:text-[#74d359] mt-1">
                + {formatNpr(transaction.cashback)} cashback credited
              </p>
            )}
          </div>

          <div className="mt-4 text-left divide-y divide-gray-100 dark:divide-gray-800 text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-gray-500 dark:text-gray-400">Counterparty</span>
              <span className="font-semibold text-gray-900 dark:text-white text-right">
                {transaction.counterparty} · {transaction.counterpartyId}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-gray-500 dark:text-gray-400">Date & Time</span>
              <span className="font-medium text-gray-900 dark:text-white tabular-nums">
                {formatDateTime(transaction.timestamp)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-gray-500 dark:text-gray-400">Channel</span>
              <span className="font-medium text-gray-900 dark:text-white">
                {transaction.channel}
                {transaction.isOfflineSms ? ' (SMS Offline)' : ''}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-gray-500 dark:text-gray-400">Charge</span>
              <span className="font-medium text-gray-900 dark:text-white tabular-nums">
                {formatNpr(transaction.charge)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-gray-500 dark:text-gray-400">Remarks</span>
              <span className="font-medium text-gray-900 dark:text-white text-right">{transaction.remarks}</span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-gray-500 dark:text-gray-400">Wallet Balance After</span>
              <span className="font-bold text-gray-900 dark:text-white tabular-nums">
                {formatNpr(transaction.balanceAfter)}
              </span>
            </div>
          </div>

          {/* PFM Category Tagger */}
          <div className="mt-4 text-left">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5">
              <Tag className="w-3.5 h-3.5 text-[#29bb00]" />
              Tag Expense Category (PFM)
            </label>
            <select
              value={activeCategory}
              onChange={(e) => handleTagChange(e.target.value as PfmCategory)}
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0b1116] px-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#29bb00]"
            >
              {PFM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => downloadTransactionReceipt(transaction, userName, userId)}
              className="h-11 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold text-sm text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" />
              Receipt
            </button>
            <button
              type="button"
              onClick={handleCopyRef}
              className="h-11 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold text-sm text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-center gap-2 transition"
            >
              {copied ? <Check className="w-4 h-4 text-[#29bb00]" /> : <Share2 className="w-4 h-4" />}
              {copied ? 'Copied' : 'Share Ref'}
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-3 w-full h-12 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-sm transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
