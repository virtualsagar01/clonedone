import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Shield,
  Send,
  Landmark,
  HandCoins,
  Gift,
  Lock,
  WifiOff,
  AlertCircle,
} from 'lucide-react';
import type { BootstrapPayload, StatementTransaction } from '../types/esewa';
import { apiRequest, formatDateTime, formatNpr } from '../lib/api';
import { MpinModal } from '../components/MpinModal';
import { LottieIcon } from '../components/LottieIcon';

const PURPOSES = [
  'Personal Transfer',
  'Family Support',
  'Bill Share',
  'Rent & Utilities',
  'Marketplace Purchase',
  'Business Payment',
];

const NEPAL_BANKS = [
  'Nabil Bank Ltd.',
  'Global IME Bank Ltd.',
  'NIC Asia Bank Ltd.',
  'Himalayan Bank Ltd.',
  'Prabhu Bank Ltd.',
  'Siddhartha Bank Ltd.',
  'Nepal Investment Mega Bank',
];

interface SendMoneyViewProps {
  data: BootstrapPayload;
  initialSubTab?: 'p2p' | 'bank' | 'requests' | 'escrow' | 'gift';
  prefillRecipientId?: string;
  onBack: () => void;
  onStoreUpdate: (store: BootstrapPayload) => void;
  onTransactionComplete: (txn: StatementTransaction) => void;
}

export function SendMoneyView({
  data,
  initialSubTab = 'p2p',
  prefillRecipientId = '',
  onBack,
  onStoreUpdate,
  onTransactionComplete,
}: SendMoneyViewProps) {
  const [subTab, setSubTab] = useState<'p2p' | 'bank' | 'requests' | 'escrow' | 'gift'>(initialSubTab);

  // 5-step P2P Wizard State
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [recipientId, setRecipientId] = useState(prefillRecipientId);
  const [validatedRecipient, setValidatedRecipient] = useState<{
    recipientId: string;
    name: string;
    kycStatus: string;
  } | null>(null);
  const [amount, setAmount] = useState('');
  const [secured, setSecured] = useState(false);
  const [purpose, setPurpose] = useState(PURPOSES[0]);
  const [remarks, setRemarks] = useState('');
  const [savePayment, setSavePayment] = useState(false);
  const [validating, setValidating] = useState(false);
  const [p2pError, setP2pError] = useState<string | null>(null);

  // Bank Transfer State
  const [bankName, setBankName] = useState(NEPAL_BANKS[0]);
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [bankAmount, setBankAmount] = useState('');
  const [bankRemarks, setBankRemarks] = useState('');
  const [bankError, setBankError] = useState<string | null>(null);

  // Request Money State
  const [reqPartyId, setReqPartyId] = useState('');
  const [reqAmount, setReqAmount] = useState('');
  const [reqRemarks, setReqRemarks] = useState('');
  const [reqMessage, setReqMessage] = useState<string | null>(null);

  // Digital Dakshina Gift State
  const [giftRecipientId, setGiftRecipientId] = useState(data.friends[0]?.esewaId ?? '');
  const [giftRecipientName, setGiftRecipientName] = useState(data.friends[0]?.name ?? '');
  const [giftAmount, setGiftAmount] = useState('1005');
  const [giftRemarks, setGiftRemarks] = useState('Shubha Ashirwad & Best Wishes!');

  // MPIN modal pending action
  const [mpinOpen, setMpinOpen] = useState(false);
  const [mpinError, setMpinError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingAction, setPendingAction] = useState<
    | { kind: 'P2P' }
    | { kind: 'BANK' }
    | { kind: 'PAY_REQUEST'; requestId: string; amount: number }
    | { kind: 'ESCROW_ACTION'; escrowId: string; action: 'RELEASE' | 'REFUND'; amount: number }
    | { kind: 'GIFT' }
    | null
  >(null);

  const activeEscrows = data.securedTransfers.filter((s) => s.status === 'HELD_IN_ESCROW');

  const handleValidateRecipient = async (idToCheck?: string) => {
    const target = (idToCheck ?? recipientId).trim();
    setP2pError(null);
    setValidating(true);
    try {
      const res = await apiRequest<{ recipientId: string; name: string; kycStatus: string }>(
        '/api/transfer/validate',
        { method: 'POST', body: JSON.stringify({ recipientId: target }) }
      );
      setRecipientId(res.recipientId);
      setValidatedRecipient(res);
      setStep(2);
    } catch (err) {
      setP2pError((err as Error).message);
    } finally {
      setValidating(false);
    }
  };

  const handleProceedStep2 = () => {
    setP2pError(null);
    const num = Number(amount);
    if (!Number.isFinite(num) || num < 10) {
      setP2pError('Minimum transfer amount is NPR 10.');
      return;
    }
    if (num > data.limits.p2pPerTxn) {
      setP2pError(`Exceeds per-transaction limit of ${formatNpr(data.limits.p2pPerTxn)}.`);
      return;
    }
    if (num > data.balances.available) {
      setP2pError('Insufficient available wallet balance.');
      return;
    }
    setStep(3);
  };

  const handleConfirmMpin = async (auth: { mpin?: string; biometric?: boolean }) => {
    if (!pendingAction) return;
    setSubmitting(true);
    setMpinError(null);
    try {
      if (pendingAction.kind === 'P2P') {
        const res = await apiRequest<{ transaction: StatementTransaction; store: BootstrapPayload }>(
          '/api/transfer/send',
          {
            method: 'POST',
            body: JSON.stringify({
              recipientId: validatedRecipient?.recipientId,
              recipientName: validatedRecipient?.name,
              amount: Number(amount),
              purpose,
              remarks: remarks || purpose,
              secured,
              smsMode: data.preferences.smsModeEnabled,
              savePayment,
              ...auth,
            }),
          }
        );
        onStoreUpdate(res.store);
        setMpinOpen(false);
        setStep(1);
        setAmount('');
        setRemarks('');
        setValidatedRecipient(null);
        onTransactionComplete(res.transaction);
      } else if (pendingAction.kind === 'BANK') {
        const res = await apiRequest<{ transaction: StatementTransaction; store: BootstrapPayload }>(
          '/api/transfer/bank',
          {
            method: 'POST',
            body: JSON.stringify({
              bankName,
              accountNumber,
              accountName,
              amount: Number(bankAmount),
              remarks: bankRemarks || 'Bank Transfer',
              ...auth,
            }),
          }
        );
        onStoreUpdate(res.store);
        setMpinOpen(false);
        setAccountNumber('');
        setAccountName('');
        setBankAmount('');
        onTransactionComplete(res.transaction);
      } else if (pendingAction.kind === 'PAY_REQUEST') {
        const res = await apiRequest<{ transaction: StatementTransaction; store: BootstrapPayload }>(
          '/api/transfer/request',
          {
            method: 'POST',
            body: JSON.stringify({
              action: 'PAY',
              requestId: pendingAction.requestId,
              ...auth,
            }),
          }
        );
        onStoreUpdate(res.store);
        setMpinOpen(false);
        onTransactionComplete(res.transaction);
      } else if (pendingAction.kind === 'ESCROW_ACTION') {
        const res = await apiRequest<{ store: BootstrapPayload }>(
          `/api/transfer/secured/${pendingAction.escrowId}/action`,
          {
            method: 'POST',
            body: JSON.stringify({ action: pendingAction.action, ...auth }),
          }
        );
        onStoreUpdate(res.store);
        setMpinOpen(false);
      } else if (pendingAction.kind === 'GIFT') {
        const res = await apiRequest<{ transaction: StatementTransaction; store: BootstrapPayload }>(
          '/api/paycircle/action',
          {
            method: 'POST',
            body: JSON.stringify({
              action: 'SEND_GIFT',
              recipientId: giftRecipientId,
              recipientName: giftRecipientName,
              amount: Number(giftAmount),
              message: giftRemarks,
              ...auth,
            }),
          }
        );
        onStoreUpdate(res.store);
        setMpinOpen(false);
        onTransactionComplete(res.transaction);
      }
    } catch (err) {
      setMpinError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRequest = async () => {
    setReqMessage(null);
    try {
      const res = await apiRequest<{ store: BootstrapPayload }>('/api/transfer/request', {
        method: 'POST',
        body: JSON.stringify({
          action: 'CREATE',
          partyId: reqPartyId,
          amount: Number(reqAmount),
          remarks: reqRemarks,
        }),
      });
      onStoreUpdate(res.store);
      setReqPartyId('');
      setReqAmount('');
      setReqRemarks('');
      setReqMessage('Payment request sent.');
    } catch (err) {
      setReqMessage((err as Error).message);
    }
  };

  const handleDeclineRequest = async (requestId: string) => {
    const res = await apiRequest<{ store: BootstrapPayload }>('/api/transfer/request', {
      method: 'POST',
      body: JSON.stringify({ action: 'DECLINE', requestId }),
    });
    onStoreUpdate(res.store);
  };

  return (
    <div className="space-y-5">
      {/* Header & Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-800"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Send & Transfer Money</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
              Available: {formatNpr(data.balances.available, data.balances.balanceVisible)}
            </p>
          </div>
        </div>

        {/* Sub-tab Segmented Bar */}
        <div className="flex flex-wrap gap-1.5 bg-white dark:bg-[#131b22] p-1 rounded-2xl border border-gray-200 dark:border-gray-800">
          {[
            { id: 'p2p' as const, label: 'eSewa ID', icon: Send },
            { id: 'bank' as const, label: 'Bank', icon: Landmark },
            { id: 'requests' as const, label: 'Requests', icon: HandCoins },
            { id: 'escrow' as const, label: `Escrow (${activeEscrows.length})`, icon: Lock },
            { id: 'gift' as const, label: 'Dakshina', icon: Gift },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                  active
                    ? 'bg-[#29bb00] text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. P2P 5-Step Flow */}
      {subTab === 'p2p' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:p-6">
            {/* Step Progress */}
            <div className="flex items-center justify-between mb-6">
              {['Recipient', 'Amount', 'Purpose', 'Confirm'].map((label, idx) => {
                const n = idx + 1;
                const done = step > n;
                const current = step === n;
                return (
                  <div key={label} className="flex-1 flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                        done || current
                          ? 'bg-[#29bb00] text-white'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                      }`}
                    >
                      {done ? <CheckCircle2 className="w-4 h-4" /> : n}
                    </div>
                    <span
                      className={`text-xs font-semibold hidden sm:inline ${
                        current ? 'text-gray-900 dark:text-white' : 'text-gray-400'
                      }`}
                    >
                      {label}
                    </span>
                    {n < 4 && <div className="flex-1 h-0.5 bg-gray-100 dark:bg-gray-800 mr-2" />}
                  </div>
                );
              })}
            </div>

            {data.preferences.smsModeEnabled && (
              <div className="mb-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>SMS Mode active: this transfer will dispatch via BALTXN SMS shortcode 32121.</span>
              </div>
            )}

            {p2pError && (
              <div className="mb-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-4 py-2.5 text-xs font-medium text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{p2pError}</span>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Recipient eSewa ID / Mobile Number
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={recipientId}
                      onChange={(e) => setRecipientId(e.target.value)}
                      placeholder="e.g. 9849001122"
                      className="flex-1 h-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-4 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#29bb00]"
                    />
                    <button
                      type="button"
                      disabled={validating}
                      onClick={() => handleValidateRecipient()}
                      className="h-12 px-5 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-sm transition shrink-0"
                    >
                      {validating ? 'Checking...' : 'Next'}
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">
                    Quick Contacts
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {data.friends.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleValidateRecipient(f.esewaId)}
                        className="p-3 rounded-xl border border-gray-100 dark:border-gray-800 hover:border-[#29bb00] bg-[#f9fafb] dark:bg-[#0b1116] flex items-center gap-3 text-left transition"
                      >
                        <div className="w-9 h-9 rounded-full bg-[#e7f8e3] dark:bg-[#29bb00]/20 text-[#219600] dark:text-[#74d359] text-xs font-bold flex items-center justify-center">
                          {f.initials}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{f.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">{f.esewaId}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && validatedRecipient && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#e7f8e3]/60 dark:bg-[#29bb00]/10 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{validatedRecipient.name}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-300 tabular-nums">
                      {validatedRecipient.recipientId} · KYC {validatedRecipient.kycStatus}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-bold text-[#219600] dark:text-[#74d359] underline"
                  >
                    Change
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Amount (NPR)
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-14 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-4 text-2xl font-extrabold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#29bb00]"
                  />
                  <div className="flex flex-wrap gap-2 mt-2.5">
                    {[500, 1000, 2500, 5000, 10000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmount(String(preset))}
                        className="h-9 px-3 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-bold tabular-nums hover:border-[#29bb00] hover:text-[#219600]"
                      >
                        NPR {preset.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Secured Escrow Toggle */}
                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={secured}
                    onChange={(e) => setSecured(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-[#29bb00]"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">
                      <Shield className="w-4 h-4 text-[#29bb00]" />
                      <span>Secured Escrow Transfer</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Holds funds in your Lien balance until you confirm delivery. Can be released or refunded anytime.
                    </p>
                  </div>
                </label>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="h-12 px-5 rounded-xl border border-gray-200 dark:border-gray-700 font-bold text-sm"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleProceedStep2}
                    className="flex-1 h-12 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-sm"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Purpose of Transfer
                  </label>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full h-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#29bb00]"
                  >
                    {PURPOSES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                    Remarks (Optional)
                  </label>
                  <input
                    type="text"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Add a note for this transfer"
                    className="w-full h-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#29bb00]"
                  />
                </div>

                {!secured && (
                  <label className="flex items-center gap-2.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={savePayment}
                      onChange={(e) => setSavePayment(e.target.checked)}
                      className="w-4 h-4 accent-[#29bb00]"
                    />
                    <span>Save recipient to Quick Shortcuts</span>
                  </label>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="h-12 px-5 rounded-xl border border-gray-200 dark:border-gray-700 font-bold text-sm"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="flex-1 h-12 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-sm"
                  >
                    Review Transfer
                  </button>
                </div>
              </div>
            )}

            {step === 4 && validatedRecipient && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#f4f6f8] dark:bg-[#0b1116] p-4 divide-y divide-gray-200/70 dark:divide-gray-800 text-sm">
                  <div className="py-2 flex justify-between">
                    <span className="text-gray-500">Recipient</span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {validatedRecipient.name} ({validatedRecipient.recipientId})
                    </span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-gray-500">Transfer Type</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {secured ? 'Secured Escrow (Lien Hold)' : data.preferences.smsModeEnabled ? 'Offline SMS BALTXN' : 'Instant eSewa P2P'}
                    </span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-gray-500">Purpose</span>
                    <span className="font-medium text-gray-900 dark:text-white">{purpose}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-gray-500">Service Fee</span>
                    <span className="font-medium text-emerald-600 tabular-nums">NPR 0.00</span>
                  </div>
                  <div className="py-2.5 flex justify-between text-base">
                    <span className="font-bold text-gray-900 dark:text-white">Total Payable</span>
                    <span className="font-extrabold text-[#219600] dark:text-[#74d359] tabular-nums">
                      {formatNpr(Number(amount))}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="h-12 px-5 rounded-xl border border-gray-200 dark:border-gray-700 font-bold text-sm"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMpinError(null);
                      setPendingAction({ kind: 'P2P' });
                      setMpinOpen(true);
                    }}
                    className="flex-1 h-12 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-sm"
                  >
                    Confirm & Pay
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Limits Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">P2P Velocity Limits</h3>
              <div className="text-xs space-y-2 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-gray-500">Per Transaction Max</span>
                  <span className="font-bold">{formatNpr(data.limits.p2pPerTxn)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Daily Limit</span>
                  <span className="font-bold">{formatNpr(data.limits.p2pDailyMax)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Used Today</span>
                  <span className="font-bold text-amber-600">{formatNpr(data.limits.p2pDailyUsed)}</span>
                </div>
                <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden mt-1">
                  <div
                    className="h-full bg-[#29bb00]"
                    style={{
                      width: `${Math.min(100, (data.limits.p2pDailyUsed / data.limits.p2pDailyMax) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Bank Transfer */}
      {subTab === 'bank' && (
        <div className="max-w-2xl bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-gray-900 dark:text-white">Transfer to Bank Account (IPS)</h3>
          {bankError && <p className="text-xs text-red-600 font-medium">{bankError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Destination Bank</label>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm font-semibold"
              >
                {NEPAL_BANKS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Account Number</label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="e.g. 01100175001234"
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Account Holder Name</label>
              <input
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Full Name as per bank"
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Amount (NPR)</label>
              <input
                type="number"
                value={bankAmount}
                onChange={(e) => setBankAmount(e.target.value)}
                placeholder="Min NPR 100"
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm font-bold tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Remarks</label>
            <input
              type="text"
              value={bankRemarks}
              onChange={(e) => setBankRemarks(e.target.value)}
              placeholder="Salary, Rent, Settlement..."
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
            />
          </div>
          <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
            <span>Interbank IPS Fee</span>
            <span className="font-bold tabular-nums">
              {Number(bankAmount) > 5000 ? 'NPR 15.00' : 'NPR 10.00'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setBankError(null);
              if (!accountNumber.trim() || !accountName.trim() || Number(bankAmount) < 100) {
                setBankError('Enter account number, account name, and amount >= NPR 100.');
                return;
              }
              setMpinError(null);
              setPendingAction({ kind: 'BANK' });
              setMpinOpen(true);
            }}
            className="w-full h-12 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-sm"
          >
            Proceed Bank Transfer
          </button>
        </div>
      )}

      {/* 3. Requests */}
      {subTab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3.5">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Request Money</h3>
            <input
              type="text"
              value={reqPartyId}
              onChange={(e) => setReqPartyId(e.target.value)}
              placeholder="Friend eSewa ID (e.g. 9849001122)"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm tabular-nums"
            />
            <input
              type="number"
              value={reqAmount}
              onChange={(e) => setReqAmount(e.target.value)}
              placeholder="Amount (NPR)"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm font-bold tabular-nums"
            />
            <input
              type="text"
              value={reqRemarks}
              onChange={(e) => setReqRemarks(e.target.value)}
              placeholder="Reason (e.g. Lunch share)"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
            />
            {reqMessage && <p className="text-xs font-semibold text-[#219600]">{reqMessage}</p>}
            <button
              type="button"
              onClick={handleCreateRequest}
              className="w-full h-11 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-sm"
            >
              Send Request
            </button>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Payment Requests</h3>
            {data.moneyRequests.map((r) => (
              <div
                key={r.id}
                className="p-3.5 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">
                    {r.direction === 'INCOMING' ? `From ${r.partyName}` : `To ${r.partyName}`}
                  </p>
                  <p className="text-xs text-gray-500 tabular-nums">
                    {r.partyId} · {r.remarks} · {r.status}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold tabular-nums">{formatNpr(r.amount)}</span>
                  {r.direction === 'INCOMING' && r.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMpinError(null);
                          setPendingAction({ kind: 'PAY_REQUEST', requestId: r.id, amount: r.amount });
                          setMpinOpen(true);
                        }}
                        className="h-9 px-3 rounded-lg bg-[#29bb00] text-white text-xs font-bold"
                      >
                        Pay
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeclineRequest(r.id)}
                        className="h-9 px-3 rounded-lg border border-gray-300 dark:border-gray-700 text-xs font-semibold"
                      >
                        Decline
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Secured Escrow Management */}
      {subTab === 'escrow' && (
        <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-4">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Secured Escrow Transfers</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Funds held in your Lien balance. Release once delivery/service is verified, or dispute to refund.
            </p>
          </div>
          {data.securedTransfers.length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">No secured escrow transfers yet.</p>
          ) : (
            <div className="space-y-3">
              {data.securedTransfers.map((sec) => (
                <div
                  key={sec.id}
                  className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">
                      {sec.recipientName} · {sec.recipientId}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {sec.purpose} · {sec.remarks}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1 tabular-nums">
                      Status: {sec.status} · Created {formatDateTime(sec.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-base font-extrabold tabular-nums mr-2">{formatNpr(sec.amount)}</span>
                    {sec.status === 'HELD_IN_ESCROW' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setMpinError(null);
                            setPendingAction({
                              kind: 'ESCROW_ACTION',
                              escrowId: sec.id,
                              action: 'RELEASE',
                              amount: sec.amount,
                            });
                            setMpinOpen(true);
                          }}
                          className="h-10 px-3.5 rounded-xl bg-[#29bb00] text-white text-xs font-bold"
                        >
                          Release
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMpinError(null);
                            setPendingAction({
                              kind: 'ESCROW_ACTION',
                              escrowId: sec.id,
                              action: 'REFUND',
                              amount: sec.amount,
                            });
                            setMpinOpen(true);
                          }}
                          className="h-10 px-3.5 rounded-xl border border-red-300 text-red-600 dark:border-red-500/40 dark:text-red-400 text-xs font-bold"
                        >
                          Dispute & Refund
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. Digital Dakshina / Gift */}
      {subTab === 'gift' && (
        <div className="max-w-xl bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-4">
            <LottieIcon file="send_gift.json" className="w-20 h-20 shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Digital Dakshina & Gift</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Send festive blessings or gift envelopes directly to any eSewa wallet.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Recipient</label>
              <select
                value={giftRecipientId}
                onChange={(e) => {
                  const f = data.friends.find((fr) => fr.esewaId === e.target.value);
                  setGiftRecipientId(e.target.value);
                  setGiftRecipientName(f?.name ?? e.target.value);
                }}
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm font-semibold"
              >
                {data.friends.map((f) => (
                  <option key={f.id} value={f.esewaId}>
                    {f.name} ({f.esewaId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Auspicious Amount (NPR)</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {['505', '1005', '2105', '5005'].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setGiftAmount(v)}
                    className={`h-9 px-3 rounded-lg text-xs font-bold tabular-nums border ${
                      giftAmount === v
                        ? 'border-[#29bb00] bg-[#e7f8e3] text-[#219600]'
                        : 'border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    NPR {v}
                  </button>
                ))}
              </div>
              <input
                type="number"
                value={giftAmount}
                onChange={(e) => setGiftAmount(e.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm font-bold tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Blessing Message</label>
              <input
                type="text"
                value={giftRemarks}
                onChange={(e) => setGiftRemarks(e.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setMpinError(null);
                setPendingAction({ kind: 'GIFT' });
                setMpinOpen(true);
              }}
              className="w-full h-12 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-sm"
            >
              Send Digital Dakshina
            </button>
          </div>
        </div>
      )}

      <MpinModal
        open={mpinOpen}
        loading={submitting}
        error={mpinError}
        biometricEnabled={data.user.biometricEnabled}
        amountLabel={
          pendingAction?.kind === 'P2P'
            ? formatNpr(Number(amount || 0))
            : pendingAction?.kind === 'BANK'
              ? formatNpr(Number(bankAmount || 0))
              : pendingAction?.kind === 'GIFT'
                ? formatNpr(Number(giftAmount || 0))
                : pendingAction && 'amount' in pendingAction
                  ? formatNpr(pendingAction.amount)
                  : undefined
        }
        onClose={() => setMpinOpen(false)}
        onConfirm={handleConfirmMpin}
      />
    </div>
  );
}
