import { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Globe,
  Landmark,
  CreditCard,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import type { BootstrapPayload, StatementTransaction } from '../types/esewa';
import { apiRequest, formatNpr } from '../lib/api';
import { MpinModal } from '../components/MpinModal';

const PARTNER_BANKS = [
  { name: 'Nabil Bank Ltd.', code: 'NABIL' },
  { name: 'Global IME Bank Ltd.', code: 'GBIME' },
  { name: 'NIC Asia Bank Ltd.', code: 'NICA' },
  { name: 'Himalayan Bank Ltd.', code: 'HBL' },
  { name: 'Prabhu Bank Ltd.', code: 'PRVU' },
  { name: 'Siddhartha Bank Ltd.', code: 'SBL' },
];

interface LoadMoneyViewProps {
  data: BootstrapPayload;
  onBack: () => void;
  onStoreUpdate: (store: BootstrapPayload) => void;
  onTransactionComplete: (txn: StatementTransaction) => void;
}

export function LoadMoneyView({
  data,
  onBack,
  onStoreUpdate,
  onTransactionComplete,
}: LoadMoneyViewProps) {
  const [method, setMethod] = useState<'LINKED_BANK' | 'EBANKING' | 'COUNTER_DEPOSIT' | 'CARD_LOAD'>(
    'LINKED_BANK'
  );
  const [selectedBankId, setSelectedBankId] = useState(data.linkedBanks[0]?.id ?? '');
  const [gatewayBank, setGatewayBank] = useState(PARTNER_BANKS[0].name);
  const [amount, setAmount] = useState('2500');
  const [remarks, setRemarks] = useState('');
  const [cardType, setCardType] = useState<'DOMESTIC' | 'INTERNATIONAL'>('DOMESTIC');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('08/28');
  const [cardCvv, setCardCvv] = useState('774');
  const [error, setError] = useState<string | null>(null);

  // Link New Bank State
  const [showLinkBank, setShowLinkBank] = useState(false);
  const [linkBankChoice, setLinkBankChoice] = useState(PARTNER_BANKS[2]);
  const [linkAccountNo, setLinkAccountNo] = useState('');
  const [linkOtp, setLinkOtp] = useState('123456');
  const [linkError, setLinkError] = useState<string | null>(null);

  // MPIN modal
  const [mpinOpen, setMpinOpen] = useState(false);
  const [mpinError, setMpinError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedLinkedBank = data.linkedBanks.find((b) => b.id === selectedBankId) ?? data.linkedBanks[0];
  const numAmount = Number(amount || 0);
  const cardFee =
    method === 'CARD_LOAD' ? Math.round(numAmount * (cardType === 'INTERNATIONAL' ? 0.025 : 0.012) * 100) / 100 : 0;

  const executeLoad = async (auth?: { mpin?: string; biometric?: boolean }) => {
    setSubmitting(true);
    setError(null);
    setMpinError(null);
    try {
      const cleanCard = cardNumber.replace(/\D/g, '');
      const res = await apiRequest<{ transaction: StatementTransaction; store: BootstrapPayload }>(
        '/api/load-money/execute',
        {
          method: 'POST',
          body: JSON.stringify({
            method,
            bankName: method === 'LINKED_BANK' ? selectedLinkedBank?.bankName : gatewayBank,
            accountMasked: selectedLinkedBank?.accountNumberMasked,
            amount: numAmount,
            cardType,
            cardLast4: cleanCard.slice(-4) || '4242',
            remarks: remarks || `Wallet load (${method})`,
            ...(auth || {}),
          }),
        }
      );
      onStoreUpdate(res.store);
      setMpinOpen(false);
      onTransactionComplete(res.transaction);
    } catch (err) {
      const msg = (err as Error).message;
      if (mpinOpen) setMpinError(msg);
      else setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLinkNewBank = async () => {
    setLinkError(null);
    try {
      const res = await apiRequest<{ linkedBanks: BootstrapPayload['linkedBanks'] }>('/api/banks/link', {
        method: 'POST',
        body: JSON.stringify({
          bankName: linkBankChoice.name,
          shortCode: linkBankChoice.code,
          accountNumber: linkAccountNo,
          otp: linkOtp,
        }),
      });
      onStoreUpdate({ ...data, linkedBanks: res.linkedBanks });
      setSelectedBankId(res.linkedBanks[res.linkedBanks.length - 1]?.id ?? '');
      setShowLinkBank(false);
      setLinkAccountNo('');
    } catch (err) {
      setLinkError((err as Error).message);
    }
  };

  const handleUnlinkBank = async (id: string) => {
    const res = await apiRequest<{ linkedBanks: BootstrapPayload['linkedBanks'] }>(`/api/banks/${id}`, {
      method: 'DELETE',
    });
    onStoreUpdate({ ...data, linkedBanks: res.linkedBanks });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 flex items-center justify-center"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Load Money to Wallet</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
              Current Balance: {formatNpr(data.balances.available, data.balances.balanceVisible)}
            </p>
          </div>
        </div>
      </div>

      {/* 4 Method Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { id: 'LINKED_BANK' as const, title: 'Linked Bank', sub: 'Instant Direct Debit · Free', icon: Building2 },
          { id: 'EBANKING' as const, title: 'eBanking / Mobile', sub: 'Bank Gateway · Free', icon: Globe },
          { id: 'COUNTER_DEPOSIT' as const, title: 'Counter Deposit', sub: 'Cash Points & Voucher', icon: Landmark },
          { id: 'CARD_LOAD' as const, title: 'Card Load', sub: 'Domestic & Intl Visa/MC', icon: CreditCard },
        ].map((item) => {
          const Icon = item.icon;
          const active = method === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMethod(item.id);
                setError(null);
              }}
              className={`p-4 rounded-2xl border text-left transition ${
                active
                  ? 'border-[#29bb00] bg-[#e7f8e3]/60 dark:bg-[#29bb00]/15'
                  : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-[#131b22] hover:border-gray-300'
              }`}
            >
              <Icon className={`w-5 h-5 mb-2 ${active ? 'text-[#219600] dark:text-[#74d359]' : 'text-gray-500'}`} />
              <p className="text-sm font-bold text-gray-900 dark:text-white">{item.title}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{item.sub}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:p-6 space-y-4">
          {method === 'LINKED_BANK' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                  Select Linked Bank Account
                </label>
                <button
                  type="button"
                  onClick={() => setShowLinkBank(!showLinkBank)}
                  className="text-xs font-bold text-[#219600] dark:text-[#74d359] flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Link Bank
                </button>
              </div>

              {showLinkBank && (
                <div className="p-4 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] border border-gray-200 dark:border-gray-800 space-y-3">
                  <p className="text-xs font-bold text-gray-900 dark:text-white">Link New Bank Account</p>
                  <select
                    value={linkBankChoice.code}
                    onChange={(e) => {
                      const b = PARTNER_BANKS.find((pb) => pb.code === e.target.value);
                      if (b) setLinkBankChoice(b);
                    }}
                    className="w-full h-10 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#131b22] px-3 text-sm"
                  >
                    {PARTNER_BANKS.map((b) => (
                      <option key={b.code} value={b.code}>{b.name}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={linkAccountNo}
                    onChange={(e) => setLinkAccountNo(e.target.value)}
                    placeholder="Account number (min 8 digits)"
                    className="w-full h-10 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#131b22] px-3 text-sm tabular-nums"
                  />
                  <input
                    type="text"
                    value={linkOtp}
                    onChange={(e) => setLinkOtp(e.target.value)}
                    placeholder="Bank OTP (Demo: 123456)"
                    className="w-full h-10 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#131b22] px-3 text-sm tabular-nums"
                  />
                  {linkError && <p className="text-xs text-red-500">{linkError}</p>}
                  <button
                    type="button"
                    onClick={handleLinkNewBank}
                    className="h-10 px-4 rounded-xl bg-[#29bb00] text-white text-xs font-bold"
                  >
                    Verify OTP & Link
                  </button>
                </div>
              )}

              <div className="space-y-2">
                {data.linkedBanks.map((b) => (
                  <div
                    key={b.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer ${
                      (selectedLinkedBank?.id === b.id)
                        ? 'border-[#29bb00] bg-[#e7f8e3]/40 dark:bg-[#29bb00]/10'
                        : 'border-gray-200 dark:border-gray-800'
                    }`}
                    onClick={() => setSelectedBankId(b.id)}
                  >
                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{b.bankName}</p>
                      <p className="text-xs text-gray-500 tabular-nums">
                        {b.accountNumberMasked} · {b.accountHolder}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedLinkedBank?.id === b.id && <CheckCircle2 className="w-4 h-4 text-[#29bb00]" />}
                      {data.linkedBanks.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnlinkBank(b.id);
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-500"
                          aria-label="Unlink bank"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(method === 'EBANKING' || method === 'COUNTER_DEPOSIT') && (
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                {method === 'EBANKING' ? 'Select eBanking / Mobile Banking Partner' : 'Select Cash Point / Bank Counter'}
              </label>
              <select
                value={gatewayBank}
                onChange={(e) => setGatewayBank(e.target.value)}
                className="w-full h-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm font-semibold"
              >
                {PARTNER_BANKS.map((b) => (
                  <option key={b.code} value={b.name}>{b.name}</option>
                ))}
              </select>
            </div>
          )}

          {method === 'CARD_LOAD' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCardType('DOMESTIC')}
                  className={`flex-1 h-10 rounded-xl text-xs font-bold border ${
                    cardType === 'DOMESTIC'
                      ? 'border-[#29bb00] bg-[#e7f8e3] text-[#219600]'
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                >
                  Domestic Card (1.2% fee)
                </button>
                <button
                  type="button"
                  onClick={() => setCardType('INTERNATIONAL')}
                  className={`flex-1 h-10 rounded-xl text-xs font-bold border ${
                    cardType === 'INTERNATIONAL'
                      ? 'border-[#29bb00] bg-[#e7f8e3] text-[#219600]'
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                >
                  Intl Visa/MC (2.5% fee)
                </button>
              </div>
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="Card Number"
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm tabular-nums"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(e.target.value)}
                  placeholder="MM/YY"
                  className="h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm tabular-nums"
                />
                <input
                  type="password"
                  value={cardCvv}
                  onChange={(e) => setCardCvv(e.target.value)}
                  placeholder="CVV"
                  className="h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm tabular-nums"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
              Amount to Load (NPR)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-14 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-4 text-2xl font-extrabold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#29bb00]"
            />
            <div className="flex flex-wrap gap-2 mt-2.5">
              {[1000, 2500, 5000, 10000, 25000].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setAmount(String(v))}
                  className="h-9 px-3 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-bold tabular-nums hover:border-[#29bb00]"
                >
                  NPR {v.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Remarks</label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional note"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
            />
          </div>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              if (numAmount < 100) {
                setError('Minimum load amount is NPR 100.');
                return;
              }
              if (method === 'LINKED_BANK' || method === 'CARD_LOAD') {
                setMpinError(null);
                setMpinOpen(true);
              } else {
                executeLoad();
              }
            }}
            className="w-full h-12 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-sm"
          >
            {method === 'EBANKING'
              ? 'Authorize & Credit Wallet'
              : method === 'COUNTER_DEPOSIT'
                ? 'Verify Counter Voucher & Credit'
                : 'Proceed to Load Money'}
          </button>
        </div>

        {/* Summary panel */}
        <div className="lg:col-span-5 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3 h-fit">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Load Breakdown</h3>
          <div className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
            <div className="py-2.5 flex justify-between">
              <span className="text-gray-500">Load Method</span>
              <span className="font-semibold">{method.replace('_', ' ')}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-gray-500">Gross Amount</span>
              <span className="font-bold tabular-nums">{formatNpr(numAmount)}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-gray-500">Gateway Charge</span>
              <span className="font-semibold tabular-nums">{formatNpr(cardFee)}</span>
            </div>
            <div className="py-3 flex justify-between text-base">
              <span className="font-bold">Net Wallet Credit</span>
              <span className="font-extrabold text-[#219600] dark:text-[#74d359] tabular-nums">
                {formatNpr(Math.max(0, numAmount - cardFee))}
              </span>
            </div>
          </div>
        </div>
      </div>

      <MpinModal
        open={mpinOpen}
        loading={submitting}
        error={mpinError}
        biometricEnabled={data.user.biometricEnabled}
        amountLabel={formatNpr(numAmount)}
        onClose={() => setMpinOpen(false)}
        onConfirm={(auth) => executeLoad(auth)}
      />
    </div>
  );
}
