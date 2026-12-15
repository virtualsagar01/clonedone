import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Smartphone,
  Zap,
  Droplets,
  Tv,
  Plane,
  Bus,
  PieChart,
  PiggyBank,
  HandCoins,
  Users,
  Shield,
  LifeBuoy,
  Search,
  CheckCircle2,
} from 'lucide-react';
import type {
  BootstrapPayload,
  PfmCategory,
  ServicesSubView,
  StatementTransaction,
} from '../types/esewa';
import { apiRequest, formatDateTime, formatNpr } from '../lib/api';
import { MpinModal } from '../components/MpinModal';

interface NeaCounter {
  name: string;
  code: string;
}

interface KhanepaniCounter {
  name: string;
  productCode: string;
  value: string;
}

interface ServicesHubViewProps {
  data: BootstrapPayload;
  subView: ServicesSubView;
  onChangeSubView: (sub: ServicesSubView) => void;
  onStoreUpdate: (store: BootstrapPayload) => void;
  onTransactionComplete: (txn: StatementTransaction) => void;
  onOpenGift: () => void;
}

export function ServicesHubView({
  data,
  subView,
  onChangeSubView,
  onStoreUpdate,
  onTransactionComplete,
  onOpenGift,
}: ServicesHubViewProps) {
  // Real counters from recovered /public/data/
  const [neaCounters, setNeaCounters] = useState<NeaCounter[]>([]);
  const [khanepaniCounters, setKhanepaniCounters] = useState<KhanepaniCounter[]>([]);
  const [counterQuery, setCounterQuery] = useState('');

  // Topup state
  const [mobileNo, setMobileNo] = useState(data.user.esewaId);
  const [topupAmount, setTopupAmount] = useState('500');
  const [saveShortcut, setSaveShortcut] = useState(false);

  // NEA / Khanepani / ISP state
  const [selectedNea, setSelectedNea] = useState<NeaCounter>({ name: 'RATNAPARK', code: '225' });
  const [neaScNo, setNeaScNo] = useState('012.04.881');
  const [neaCustId, setNeaCustId] = useState('104921');
  const [selectedKp, setSelectedKp] = useState<KhanepaniCounter>({
    name: 'Aabu Khaireni khanepani',
    productCode: 'NP-ES-AABUKHAIRENI',
    value: '61:NP-ES-AABUKHAIRENI',
  });
  const [kpCode, setKpCode] = useState('KP-20419');
  const [ispProvider, setIspProvider] = useState('WorldLink Communications');
  const [ispUsername, setIspUsername] = useState('sagar_wlink99');
  const [billInquiry, setBillInquiry] = useState<{
    consumerName: string;
    dueMonth: string;
    totalDue: number;
    unitsConsumed?: number;
    rebateOrFine?: number;
  } | null>(null);
  const [billError, setBillError] = useState<string | null>(null);

  // Travel state
  const [travelMode, setTravelMode] = useState<'AIRLINES' | 'BUS'>('AIRLINES');
  const [airlineRoute, setAirlineRoute] = useState('KTM → PKR (Buddha Air U4-607)');
  const [airlineFare, setAirlineFare] = useState(4850);
  const [passengerName, setPassengerName] = useState(data.user.name);
  const [busRoute, setBusRoute] = useState('Kathmandu → Pokhara Tourist Deluxe');
  const [selectedSeats, setSelectedSeats] = useState<string[]>(['A2']);

  // PFM state
  const [pfmTitle, setPfmTitle] = useState('');
  const [pfmAmt, setPfmAmt] = useState('');
  const [pfmType, setPfmType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [pfmCat, setPfmCat] = useState<PfmCategory>('Food & Dining');

  // Savings state
  const [savName, setSavName] = useState('Emergency Travel Vault');
  const [savTarget, setSavTarget] = useState('30000');
  const [savDeposit, setSavDeposit] = useState('1500');

  // FinHub state
  const [loanAmt, setLoanAmt] = useState(15000);
  const [loanTenure, setLoanTenure] = useState(6);

  // PayCircle state
  const [splitTitle, setSplitTitle] = useState('');
  const [splitTotal, setSplitTotal] = useState('');
  const [splitFriends, setSplitFriends] = useState<string[]>([data.friends[0]?.id ?? '']);

  // Support state
  const [supSubject, setSupSubject] = useState('');
  const [supCat, setSupCat] = useState('Transaction Issue');
  const [supTxnCode, setSupTxnCode] = useState('');
  const [supDesc, setSupDesc] = useState('');
  const [faqQuery, setFaqQuery] = useState('');

  // MPIN execution queue
  const [mpinOpen, setMpinOpen] = useState(false);
  const [mpinError, setMpinError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingPay, setPendingPay] = useState<
    | {
        endpoint: '/api/services/pay';
        body: Record<string, unknown>;
        amountLabel: string;
      }
    | {
        endpoint: '/api/savings/action';
        body: Record<string, unknown>;
        amountLabel: string;
      }
    | {
        endpoint: '/api/finhub/action';
        body: Record<string, unknown>;
        amountLabel: string;
      }
    | {
        endpoint: '/api/paycircle/action';
        body: Record<string, unknown>;
        amountLabel: string;
      }
    | null
  >(null);

  useEffect(() => {
    if (subView === 'nea' && neaCounters.length === 0) {
      fetch('/data/nea_counters.json')
        .then((r) => r.json())
        .then((arr: NeaCounter[]) => setNeaCounters(arr))
        .catch(() => {});
    }
    if (subView === 'khanepani' && khanepaniCounters.length === 0) {
      fetch('/data/khanepani_counters.json')
        .then((r) => r.json())
        .then((arr: KhanepaniCounter[]) => setKhanepaniCounters(arr))
        .catch(() => {});
    }
    setBillInquiry(null);
    setBillError(null);
    setCounterQuery('');
  }, [subView, neaCounters.length, khanepaniCounters.length]);

  const detectedCarrier = useMemo(() => {
    if (/^98[456]/.test(mobileNo)) return 'Nepal Telecom (NTC)';
    if (/^98[012]/.test(mobileNo)) return 'Ncell Axiata';
    if (/^961|^988/.test(mobileNo)) return 'Smart Telecom';
    return 'Nepal Mobile Operator';
  }, [mobileNo]);

  const filteredNea = useMemo(() => {
    if (!counterQuery.trim()) return neaCounters.slice(0, 40);
    const q = counterQuery.toLowerCase();
    return neaCounters.filter((c) => c.name.toLowerCase().includes(q) || c.code.includes(q)).slice(0, 40);
  }, [neaCounters, counterQuery]);

  const filteredKp = useMemo(() => {
    if (!counterQuery.trim()) return khanepaniCounters.slice(0, 40);
    const q = counterQuery.toLowerCase();
    return khanepaniCounters.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 40);
  }, [khanepaniCounters, counterQuery]);

  // PFM Aggregations
  const pfmStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    const byCat: Record<string, number> = {};
    for (const s of data.statements) {
      if (s.type === 'CREDIT') income += s.amount;
      else {
        expense += s.amount;
        byCat[s.pfmCategory] = (byCat[s.pfmCategory] || 0) + s.amount;
      }
    }
    for (const e of data.pfmEntries) {
      if (e.type === 'INCOME') income += e.amount;
      else {
        expense += e.amount;
        byCat[e.category] = (byCat[e.category] || 0) + e.amount;
      }
    }
    const categories = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    return { income, expense, categories };
  }, [data.statements, data.pfmEntries]);

  const triggerMpin = (
    endpoint: '/api/services/pay' | '/api/savings/action' | '/api/finhub/action' | '/api/paycircle/action',
    body: Record<string, unknown>,
    amount: number
  ) => {
    setMpinError(null);
    setPendingPay({ endpoint, body, amountLabel: formatNpr(amount) });
    setMpinOpen(true);
  };

  const handleConfirmMpin = async (auth: { mpin?: string; biometric?: boolean }) => {
    if (!pendingPay) return;
    setSubmitting(true);
    setMpinError(null);
    try {
      const res = await apiRequest<{ transaction?: StatementTransaction; store: BootstrapPayload }>(
        pendingPay.endpoint,
        { method: 'POST', body: JSON.stringify({ ...pendingPay.body, ...auth }) }
      );
      onStoreUpdate(res.store);
      setMpinOpen(false);
      if (res.transaction) {
        onTransactionComplete(res.transaction);
      }
    } catch (err) {
      setMpinError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBillInquiry = async (serviceType: 'NEA' | 'KHANEPANI' | 'ISP') => {
    setBillError(null);
    try {
      const payload =
        serviceType === 'NEA'
          ? { serviceType, counterName: selectedNea.name, identifier: neaScNo, customerId: neaCustId }
          : serviceType === 'KHANEPANI'
            ? { serviceType, counterName: selectedKp.name, identifier: kpCode }
            : { serviceType, counterName: ispProvider, identifier: ispUsername };
      const res = await apiRequest<NonNullable<typeof billInquiry>>('/api/services/bill-inquiry', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setBillInquiry(res);
    } catch (err) {
      setBillError((err as Error).message);
    }
  };

  const catalogCards: { id: ServicesSubView; title: string; sub: string; icon: typeof Smartphone }[] = [
    { id: 'topup', title: 'Mobile Topup & Packs', sub: 'NTC, Ncell, Smart · 2% cashback', icon: Smartphone },
    { id: 'nea', title: 'NEA Electricity', sub: 'Search 700+ NEA counters & pay', icon: Zap },
    { id: 'khanepani', title: 'Khanepani Water', sub: 'Search 650+ water boards & pay', icon: Droplets },
    { id: 'isp', title: 'Internet & TV', sub: 'WorldLink, Vianet, DishHome', icon: Tv },
    { id: 'travel', title: 'Airlines & BusSewa', sub: 'Domestic flights & bus seat picker', icon: Plane },
    { id: 'pfm', title: 'Finance Manager (PFM)', sub: 'Income, expense, budget & cash log', icon: PieChart },
    { id: 'savings', title: 'eSewa Savings (SAYP)', sub: 'Goal vaults earning 7.5% p.a.', icon: PiggyBank },
    { id: 'finhub', title: 'FinHub Instant Loans', sub: 'EMI calculator & instant credit', icon: HandCoins },
    { id: 'paycircle', title: 'PayCircle Social', sub: 'Split bills, settle & send gifts', icon: Users },
    { id: 'support', title: 'Help & Support Desk', sub: 'FAQs & transaction ticket desk', icon: LifeBuoy },
  ];

  const faqs = [
    {
      q: 'What is the demo MPIN and Bank Linking OTP?',
      a: 'Use MPIN 1234 (or tap Biometric) for all transactions, and OTP 123456 when linking a new bank account.',
    },
    {
      q: 'How does Secured Escrow Transfer work?',
      a: 'Enabling Secured Escrow moves funds to your Lien balance instead of releasing immediately. Open Send Money → Escrow to release or dispute/refund.',
    },
    {
      q: 'How do Offline NFC and CP-QR payments work?',
      a: 'Offline Pay lets you authorize up to NPR 5,000 via NFC HCE tap or a 30-second rotating TOTP QR code when network connectivity is limited.',
    },
    {
      q: 'Which QR promo codes are active?',
      a: 'Try ESEWA50 (NPR 50 instant discount above NPR 200), CASHBACK10 (10% cashback), or FONEPAY5 (5% cashback) during QR checkout.',
    },
  ].filter(
    (f) =>
      !faqQuery.trim() ||
      f.q.toLowerCase().includes(faqQuery.toLowerCase()) ||
      f.a.toLowerCase().includes(faqQuery.toLowerCase())
  );

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {subView !== 'hub' && (
            <button
              type="button"
              onClick={() => onChangeSubView('hub')}
              className="w-10 h-10 rounded-xl bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 flex items-center justify-center"
              aria-label="Back to Services Hub"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {subView === 'hub'
                ? 'Super-App Services'
                : catalogCards.find((c) => c.id === subView)?.title || 'Service'}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
              Wallet Available: {formatNpr(data.balances.available, data.balances.balanceVisible)}
            </p>
          </div>
        </div>
      </div>

      {/* HUB */}
      {subView === 'hub' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {catalogCards.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onChangeSubView(c.id)}
                  className="p-5 rounded-2xl bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 hover:border-[#29bb00] text-left flex items-start gap-3.5 transition"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#e7f8e3] dark:bg-[#29bb00]/15 text-[#219600] dark:text-[#74d359] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">{c.title}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{c.sub}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Insurance & Gov Quick Pay Strip */}
          <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Shield className="w-5 h-5 text-[#29bb00]" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Government & Insurance Quick Pay</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: 'Bluebook Renewal (Bagmati)', id: 'BA-2-PA-8841', amount: 2800 },
                { label: 'Traffic Violation Fine', id: 'CHIT-992014', amount: 500 },
                { label: 'Nepal Life Insurance Premium', id: 'NLIC-440219', amount: 4500 },
              ].map((g) => (
                <div
                  key={g.id}
                  className="p-3.5 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">{g.label}</p>
                    <p className="text-[11px] text-gray-500 tabular-nums">
                      {g.id} · {formatNpr(g.amount)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      triggerMpin(
                        '/api/services/pay',
                        {
                          serviceType: 'GOV',
                          title: g.label,
                          subtitle: `Ref ${g.id}`,
                          counterparty: g.label,
                          counterpartyId: g.id,
                          amount: g.amount,
                          pfmCategory: 'Utilities & Bills',
                        },
                        g.amount
                      )
                    }
                    className="h-9 px-3 rounded-lg bg-[#29bb00] text-white text-xs font-bold shrink-0"
                  >
                    Pay
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TOPUP */}
      {subView === 'topup' && (
        <div className="max-w-xl bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">
              Mobile Number
            </label>
            <input
              type="text"
              value={mobileNo}
              onChange={(e) => setMobileNo(e.target.value)}
              className="w-full h-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-4 text-sm font-bold tabular-nums"
            />
            <p className="text-xs font-semibold text-[#219600] dark:text-[#74d359] mt-1">
              Detected Operator: {detectedCarrier} (2% instant cashback)
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1.5">
              Select Amount or Data Pack
            </label>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {[
                { label: 'NPR 100', amt: 100 },
                { label: 'NPR 200', amt: 200 },
                { label: 'NPR 500', amt: 500 },
                { label: '7-Day 10GB · 199', amt: 199 },
                { label: '28-Day 30GB · 599', amt: 599 },
                { label: 'Unlimited 1D · 49', amt: 49 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setTopupAmount(String(p.amt))}
                  className={`p-2.5 rounded-xl border text-xs font-bold tabular-nums ${
                    topupAmount === String(p.amt)
                      ? 'border-[#29bb00] bg-[#e7f8e3] text-[#219600]'
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <input
              type="number"
              value={topupAmount}
              onChange={(e) => setTopupAmount(e.target.value)}
              className="w-full h-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-4 text-lg font-extrabold tabular-nums"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={saveShortcut}
              onChange={(e) => setSaveShortcut(e.target.checked)}
              className="w-4 h-4 accent-[#29bb00]"
            />
            Save to Quick Shortcuts
          </label>

          <button
            type="button"
            onClick={() =>
              triggerMpin(
                '/api/services/pay',
                {
                  serviceType: 'TOPUP',
                  title: `Topup · ${mobileNo}`,
                  subtitle: `${detectedCarrier} · +2% Cashback`,
                  counterparty: detectedCarrier,
                  counterpartyId: mobileNo,
                  amount: Number(topupAmount),
                  savePayment: saveShortcut,
                },
                Number(topupAmount)
              )
            }
            className="w-full h-12 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-sm"
          >
            Recharge {formatNpr(Number(topupAmount || 0))}
          </button>
        </div>
      )}

      {/* NEA ELECTRICITY */}
      {subView === 'nea' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                Select NEA Counter ({neaCounters.length} loaded)
              </h3>
              <span className="text-xs font-bold text-[#219600]">
                {selectedNea.name} ({selectedNea.code})
              </span>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={counterQuery}
                onChange={(e) => setCounterQuery(e.target.value)}
                placeholder="Search Ratnapark, Pokhara, Biratnagar..."
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] text-xs"
              />
            </div>
            <div className="max-h-64 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800 border border-gray-100 dark:border-gray-800 rounded-xl">
              {filteredNea.map((c) => (
                <button
                  key={`${c.code}-${c.name}`}
                  type="button"
                  onClick={() => setSelectedNea(c)}
                  className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between ${
                    selectedNea.code === c.code
                      ? 'bg-[#e7f8e3] dark:bg-[#29bb00]/20 font-bold text-[#219600] dark:text-[#74d359]'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                  }`}
                >
                  <span>{c.name}</span>
                  <span className="font-mono text-gray-400">#{c.code}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">NEA Bill Inquiry</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">SC Number</label>
                <input
                  type="text"
                  value={neaScNo}
                  onChange={(e) => setNeaScNo(e.target.value)}
                  className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">Consumer ID</label>
                <input
                  type="text"
                  value={neaCustId}
                  onChange={(e) => setNeaCustId(e.target.value)}
                  className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm tabular-nums"
                />
              </div>
            </div>
            {billError && <p className="text-xs text-red-500">{billError}</p>}
            <button
              type="button"
              onClick={() => handleBillInquiry('NEA')}
              className="w-full h-11 rounded-xl border border-[#29bb00] text-[#219600] dark:text-[#74d359] font-bold text-xs"
            >
              Check Electricity Bill
            </button>

            {billInquiry && (
              <div className="p-4 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Consumer</span>
                  <span className="font-bold">{billInquiry.consumerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Month & Units</span>
                  <span className="font-bold tabular-nums">
                    {billInquiry.dueMonth} · {billInquiry.unitsConsumed} kWh
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-gray-200 dark:border-gray-800">
                  <span className="font-bold">Total Payable</span>
                  <span className="font-extrabold text-[#219600] tabular-nums">
                    {formatNpr(billInquiry.totalDue)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    triggerMpin(
                      '/api/services/pay',
                      {
                        serviceType: 'NEA',
                        title: `NEA Electricity · ${selectedNea.name}`,
                        subtitle: `SC ${neaScNo} · Cons ${neaCustId}`,
                        counterparty: 'Nepal Electricity Authority',
                        counterpartyId: `NEA-${selectedNea.code}`,
                        amount: billInquiry.totalDue,
                        savePayment: true,
                      },
                      billInquiry.totalDue
                    )
                  }
                  className="w-full h-11 mt-2 rounded-xl bg-[#29bb00] text-white font-bold text-sm"
                >
                  Pay NEA Bill Now
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* KHANEPANI WATER */}
      {subView === 'khanepani' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Select Khanepani Board ({khanepaniCounters.length} loaded)
            </h3>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={counterQuery}
                onChange={(e) => setCounterQuery(e.target.value)}
                placeholder="Search Khanepani counter..."
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] text-xs"
              />
            </div>
            <div className="max-h-64 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800 border border-gray-100 dark:border-gray-800 rounded-xl">
              {filteredKp.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setSelectedKp(c)}
                  className={`w-full px-3.5 py-2.5 text-left text-xs ${
                    selectedKp.value === c.value
                      ? 'bg-[#e7f8e3] dark:bg-[#29bb00]/20 font-bold text-[#219600] dark:text-[#74d359]'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">{selectedKp.name}</h3>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Customer Code</label>
              <input
                type="text"
                value={kpCode}
                onChange={(e) => setKpCode(e.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm tabular-nums"
              />
            </div>
            <button
              type="button"
              onClick={() => handleBillInquiry('KHANEPANI')}
              className="w-full h-11 rounded-xl border border-[#29bb00] text-[#219600] font-bold text-xs"
            >
              Fetch Water Bill
            </button>
            {billInquiry && (
              <div className="p-4 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Customer</span>
                  <span className="font-bold">{billInquiry.consumerName}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="font-bold">Due Amount</span>
                  <span className="font-extrabold text-[#219600] tabular-nums">
                    {formatNpr(billInquiry.totalDue)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    triggerMpin(
                      '/api/services/pay',
                      {
                        serviceType: 'KHANEPANI',
                        title: `Khanepani · ${selectedKp.name}`,
                        subtitle: `Code ${kpCode}`,
                        counterparty: selectedKp.name,
                        counterpartyId: kpCode,
                        amount: billInquiry.totalDue,
                      },
                      billInquiry.totalDue
                    )
                  }
                  className="w-full h-11 mt-2 rounded-xl bg-[#29bb00] text-white font-bold text-sm"
                >
                  Pay Water Bill
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ISP & TV */}
      {subView === 'isp' && (
        <div className="max-w-xl bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 space-y-4">
          <select
            value={ispProvider}
            onChange={(e) => setIspProvider(e.target.value)}
            className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm font-semibold"
          >
            {['WorldLink Communications', 'Vianet Fiber', 'Subisu Cablenet', 'DishHome FiberNet', 'ClearTV'].map(
              (p) => (
                <option key={p} value={p}>{p}</option>
              )
            )}
          </select>
          <input
            type="text"
            value={ispUsername}
            onChange={(e) => setIspUsername(e.target.value)}
            placeholder="Subscriber Username / CAS ID"
            className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
          />
          <button
            type="button"
            onClick={() => handleBillInquiry('ISP')}
            className="w-full h-11 rounded-xl border border-[#29bb00] text-[#219600] font-bold text-xs"
          >
            Verify Subscription
          </button>
          {billInquiry && (
            <div className="p-4 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Subscriber</span>
                <span className="font-bold">{billInquiry.consumerName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-bold">Renewal Total</span>
                <span className="font-extrabold text-[#219600] tabular-nums">{formatNpr(billInquiry.totalDue)}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerMpin(
                    '/api/services/pay',
                    {
                      serviceType: 'ISP',
                      title: `${ispProvider} Renewal`,
                      subtitle: `ID: ${ispUsername}`,
                      counterparty: ispProvider,
                      counterpartyId: ispUsername,
                      amount: billInquiry.totalDue,
                    },
                    billInquiry.totalDue
                  )
                }
                className="w-full h-11 mt-2 rounded-xl bg-[#29bb00] text-white font-bold text-sm"
              >
                Renew Now
              </button>
            </div>
          )}
        </div>
      )}

      {/* TRAVEL (AIRLINES & BUSSEWA) */}
      {subView === 'travel' && (
        <div className="max-w-2xl bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTravelMode('AIRLINES')}
              className={`h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                travelMode === 'AIRLINES' ? 'bg-[#29bb00] text-white' : 'bg-gray-100 dark:bg-gray-800'
              }`}
            >
              <Plane className="w-4 h-4" />
              Airlines
            </button>
            <button
              type="button"
              onClick={() => setTravelMode('BUS')}
              className={`h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                travelMode === 'BUS' ? 'bg-[#29bb00] text-white' : 'bg-gray-100 dark:bg-gray-800'
              }`}
            >
              <Bus className="w-4 h-4" />
              BusSewa Seat Picker
            </button>
          </div>

          {travelMode === 'AIRLINES' ? (
            <div className="space-y-3">
              {[
                { label: 'KTM → PKR (Buddha Air U4-607)', fare: 4850 },
                { label: 'KTM → BWA (Yeti Airlines YT-893)', fare: 4400 },
                { label: 'KTM → BIR (Shree Airlines S9-221)', fare: 5200 },
              ].map((f) => (
                <button
                  key={f.label}
                  type="button"
                  onClick={() => {
                    setAirlineRoute(f.label);
                    setAirlineFare(f.fare);
                  }}
                  className={`w-full p-3.5 rounded-xl border flex justify-between items-center text-sm ${
                    airlineRoute === f.label
                      ? 'border-[#29bb00] bg-[#e7f8e3]/50 dark:bg-[#29bb00]/10 font-bold'
                      : 'border-gray-200 dark:border-gray-800'
                  }`}
                >
                  <span>{f.label}</span>
                  <span className="tabular-nums text-[#219600]">{formatNpr(f.fare)}</span>
                </button>
              ))}
              <input
                type="text"
                value={passengerName}
                onChange={(e) => setPassengerName(e.target.value)}
                placeholder="Passenger Full Name"
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  triggerMpin(
                    '/api/services/pay',
                    {
                      serviceType: 'AIRLINES',
                      title: airlineRoute,
                      subtitle: `Passenger: ${passengerName}`,
                      counterparty: 'Domestic Airlines eSewa',
                      counterpartyId: `PNR-${Math.floor(10000 + Math.random() * 89999)}`,
                      amount: airlineFare,
                    },
                    airlineFare
                  )
                }
                className="w-full h-12 rounded-xl bg-[#29bb00] text-white font-bold text-sm"
              >
                Book Ticket · {formatNpr(airlineFare)}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <select
                value={busRoute}
                onChange={(e) => setBusRoute(e.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm font-semibold"
              >
                <option>Kathmandu → Pokhara Tourist Deluxe</option>
                <option>Kathmandu → Chitwan Sauraha Sofa Bus</option>
                <option>Kathmandu → Ilam Night AC</option>
              </select>
              <div>
                <p className="text-xs font-bold text-gray-500 mb-2">Tap Seats (NPR 1,200 / seat)</p>
                <div className="grid grid-cols-4 gap-2 max-w-xs">
                  {['A1', 'A2', 'B1', 'B2', 'A3', 'A4', 'B3', 'B4', 'A5', 'A6', 'B5', 'B6'].map((seat) => {
                    const booked = seat === 'A1' || seat === 'B3';
                    const chosen = selectedSeats.includes(seat);
                    return (
                      <button
                        key={seat}
                        type="button"
                        disabled={booked}
                        onClick={() =>
                          setSelectedSeats((prev) =>
                            prev.includes(seat) ? prev.filter((s) => s !== seat) : [...prev, seat]
                          )
                        }
                        className={`h-10 rounded-lg text-xs font-bold ${
                          booked
                            ? 'bg-gray-200 dark:bg-gray-800 text-gray-400 cursor-not-allowed'
                            : chosen
                              ? 'bg-[#29bb00] text-white'
                              : 'border border-gray-200 dark:border-gray-700'
                        }`}
                      >
                        {seat}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                disabled={selectedSeats.length === 0}
                onClick={() => {
                  const total = selectedSeats.length * 1200;
                  triggerMpin(
                    '/api/services/pay',
                    {
                      serviceType: 'BUS',
                      title: `BusSewa · ${busRoute}`,
                      subtitle: `Seats: ${selectedSeats.join(', ')}`,
                      counterparty: 'BusSewa Nepal',
                      counterpartyId: `BUS-${selectedSeats.join('')}`,
                      amount: total,
                    },
                    total
                  );
                }}
                className="w-full h-12 rounded-xl bg-[#29bb00] disabled:opacity-50 text-white font-bold text-sm"
              >
                Confirm {selectedSeats.length} Seat(s) · {formatNpr(selectedSeats.length * 1200)}
              </button>
            </div>
          )}
        </div>
      )}

      {/* PFM */}
      {subView === 'pfm' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Personal Finance Overview</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10">
                <p className="text-xs text-emerald-700 dark:text-emerald-300">Total Inflow</p>
                <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
                  {formatNpr(pfmStats.income)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800">
                <p className="text-xs text-gray-500">Total Spend</p>
                <p className="text-xl font-extrabold text-gray-900 dark:text-white tabular-nums mt-0.5">
                  {formatNpr(pfmStats.expense)}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-bold text-gray-500 uppercase">Spending by Category</p>
              {pfmStats.categories.map(([cat, amt]) => {
                const pct = Math.min(100, Math.round((amt / Math.max(1, pfmStats.expense)) * 100));
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{cat}</span>
                      <span className="tabular-nums">{formatNpr(amt)} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                      <div className="h-full bg-[#29bb00]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3 h-fit">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">Log Cash Income / Expense</h3>
            <div className="flex gap-2">
              {(['EXPENSE', 'INCOME'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPfmType(t)}
                  className={`flex-1 h-9 rounded-xl text-xs font-bold ${
                    pfmType === t ? 'bg-[#29bb00] text-white' : 'bg-gray-100 dark:bg-gray-800'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={pfmTitle}
              onChange={(e) => setPfmTitle(e.target.value)}
              placeholder="Description (e.g. Cash Grocery)"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
            />
            <input
              type="number"
              value={pfmAmt}
              onChange={(e) => setPfmAmt(e.target.value)}
              placeholder="Amount (NPR)"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm font-bold tabular-nums"
            />
            <select
              value={pfmCat}
              onChange={(e) => setPfmCat(e.target.value as PfmCategory)}
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
            >
              {(['Food & Dining', 'Transport & Travel', 'Shopping', 'Utilities & Bills', 'Income & Loads', 'Other'] as PfmCategory[]).map(
                (c) => (
                  <option key={c} value={c}>{c}</option>
                )
              )}
            </select>
            <button
              type="button"
              onClick={async () => {
                const res = await apiRequest<{ pfmEntries: BootstrapPayload['pfmEntries'] }>('/api/pfm/entries', {
                  method: 'POST',
                  body: JSON.stringify({ title: pfmTitle, amount: Number(pfmAmt), type: pfmType, category: pfmCat }),
                });
                onStoreUpdate({ ...data, pfmEntries: res.pfmEntries });
                setPfmTitle('');
                setPfmAmt('');
              }}
              className="w-full h-11 rounded-xl bg-[#29bb00] text-white font-bold text-xs"
            >
              Save PFM Entry
            </button>
          </div>
        </div>
      )}

      {/* SAVINGS (SAYP) */}
      {subView === 'savings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-3">
            {data.savingsGoals.map((g) => {
              const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
              return (
                <div
                  key={g.id}
                  className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-base font-bold text-gray-900 dark:text-white">{g.name}</h4>
                      <p className="text-xs text-gray-500 tabular-nums">
                        {g.interestRate}% p.a. · Next auto-debit {g.nextDebitDate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        triggerMpin(
                          '/api/savings/action',
                          { action: 'DEPOSIT', goalId: g.id, depositAmount: 1000 },
                          1000
                        )
                      }
                      className="h-9 px-3 rounded-xl bg-[#29bb00] text-white text-xs font-bold"
                    >
                      + Deposit NPR 1,000
                    </button>
                  </div>
                  <div className="flex justify-between text-xs font-bold tabular-nums">
                    <span>Saved: {formatNpr(g.currentAmount)}</span>
                    <span>Goal: {formatNpr(g.targetAmount)} ({pct}%)</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div className="h-full bg-[#29bb00]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3 h-fit">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">Start New SAYP Goal Vault</h3>
            <input
              type="text"
              value={savName}
              onChange={(e) => setSavName(e.target.value)}
              placeholder="Goal Name"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
            />
            <input
              type="number"
              value={savTarget}
              onChange={(e) => setSavTarget(e.target.value)}
              placeholder="Target Amount (NPR)"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm tabular-nums"
            />
            <input
              type="number"
              value={savDeposit}
              onChange={(e) => setSavDeposit(e.target.value)}
              placeholder="Initial Deposit (NPR)"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm font-bold tabular-nums"
            />
            <button
              type="button"
              onClick={() =>
                triggerMpin(
                  '/api/savings/action',
                  {
                    action: 'CREATE',
                    name: savName,
                    targetAmount: Number(savTarget),
                    depositAmount: Number(savDeposit),
                  },
                  Number(savDeposit)
                )
              }
              className="w-full h-11 rounded-xl bg-[#29bb00] text-white font-bold text-xs"
            >
              Enroll & Deposit Now
            </button>
          </div>
        </div>
      )}

      {/* FINHUB LOANS */}
      {subView === 'finhub' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              FinHub Instant Credit (Up to NPR 50,000)
            </h3>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Loan Principal</span>
                <span className="tabular-nums text-[#219600]">{formatNpr(loanAmt)}</span>
              </div>
              <input
                type="range"
                min={1000}
                max={50000}
                step={1000}
                value={loanAmt}
                onChange={(e) => setLoanAmt(Number(e.target.value))}
                className="w-full accent-[#29bb00]"
              />
            </div>
            <div className="flex gap-2">
              {[3, 6, 9, 12].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLoanTenure(m)}
                  className={`flex-1 h-9 rounded-xl text-xs font-bold ${
                    loanTenure === m ? 'bg-[#29bb00] text-white' : 'bg-gray-100 dark:bg-gray-800'
                  }`}
                >
                  {m} Months
                </button>
              ))}
            </div>
            <div className="p-3.5 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] flex justify-between text-xs">
              <span>Estimated Monthly EMI (13.5% p.a.)</span>
              <span className="font-extrabold tabular-nums">
                {formatNpr(Math.round((loanAmt * 1.07) / loanTenure))}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                triggerMpin(
                  '/api/finhub/action',
                  { action: 'APPLY', amount: loanAmt, tenureMonths: loanTenure },
                  loanAmt
                )
              }
              className="w-full h-12 rounded-xl bg-[#29bb00] text-white font-bold text-sm"
            >
              Disburse Loan to Wallet
            </button>
          </div>

          <div className="lg:col-span-6 space-y-3">
            {data.loans.map((loan) => (
              <div
                key={loan.id}
                className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">{loan.productName}</p>
                  <p className="text-xs text-gray-500 tabular-nums">
                    {loan.partnerBank} · Outstanding {formatNpr(loan.outstanding)} · {loan.status}
                  </p>
                </div>
                {loan.status === 'ACTIVE' && (
                  <button
                    type="button"
                    onClick={() =>
                      triggerMpin(
                        '/api/finhub/action',
                        { action: 'REPAY', loanId: loan.id, amount: loan.monthlyEmi },
                        Math.min(loan.outstanding, loan.monthlyEmi)
                      )
                    }
                    className="h-10 px-3.5 rounded-xl bg-[#29bb00] text-white text-xs font-bold shrink-0"
                  >
                    Pay EMI {formatNpr(Math.min(loan.outstanding, loan.monthlyEmi))}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PAYCIRCLE */}
      {subView === 'paycircle' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Split a Bill</h3>
              <button
                type="button"
                onClick={onOpenGift}
                className="text-xs font-bold text-[#219600] underline"
              >
                Send Digital Dakshina →
              </button>
            </div>
            <input
              type="text"
              value={splitTitle}
              onChange={(e) => setSplitTitle(e.target.value)}
              placeholder="Expense Title (e.g. Momos & Coffee)"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
            />
            <input
              type="number"
              value={splitTotal}
              onChange={(e) => setSplitTotal(e.target.value)}
              placeholder="Total Amount (NPR)"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm font-bold tabular-nums"
            />
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-gray-500">Select Friends to Split With</p>
              {data.friends.map((f) => {
                const checked = splitFriends.includes(f.id);
                return (
                  <label key={f.id} className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSplitFriends((prev) =>
                          prev.includes(f.id) ? prev.filter((id) => id !== f.id) : [...prev, f.id]
                        )
                      }
                      className="w-4 h-4 accent-[#29bb00]"
                    />
                    <span>{f.name} ({f.esewaId})</span>
                  </label>
                );
              })}
            </div>
            <button
              type="button"
              onClick={async () => {
                const res = await apiRequest<{ store: BootstrapPayload }>('/api/paycircle/action', {
                  method: 'POST',
                  body: JSON.stringify({
                    action: 'CREATE_SPLIT',
                    title: splitTitle,
                    totalAmount: Number(splitTotal),
                    friendIds: splitFriends,
                  }),
                });
                onStoreUpdate(res.store);
                setSplitTitle('');
                setSplitTotal('');
              }}
              className="w-full h-11 rounded-xl bg-[#29bb00] text-white font-bold text-xs"
            >
              Create Split & Send Requests
            </button>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {data.splitBills.map((bill) => {
              const myPart = bill.participants.find((p) => p.esewaId === data.user.esewaId);
              return (
                <div
                  key={bill.id}
                  className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-2.5"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-sm font-bold text-gray-900 dark:text-white">{bill.title}</h4>
                      <p className="text-xs text-gray-500 tabular-nums">
                        Paid by {bill.paidBy} · Total {formatNpr(bill.totalAmount)} · Share{' '}
                        {formatNpr(bill.perPerson)}
                      </p>
                    </div>
                    {myPart && !myPart.settled ? (
                      <button
                        type="button"
                        onClick={() =>
                          triggerMpin(
                            '/api/paycircle/action',
                            { action: 'SETTLE_SPLIT', billId: bill.id },
                            bill.perPerson
                          )
                        }
                        className="h-9 px-3.5 rounded-xl bg-[#29bb00] text-white text-xs font-bold"
                      >
                        Settle {formatNpr(bill.perPerson)}
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Settled
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUPPORT & HELP DESK */}
      {subView === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Help Center & FAQs</h3>
              <input
                type="text"
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder="Search help topics (MPIN, Escrow, Offline, Promo)..."
                className="w-full h-10 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-xs"
              />
              <div className="space-y-2.5">
                {faqs.map((f) => (
                  <div key={f.q} className="p-3.5 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116]">
                    <p className="text-xs font-bold text-gray-900 dark:text-white">{f.q}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{f.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Create Support Ticket</h3>
              <input
                type="text"
                value={supSubject}
                onChange={(e) => setSupSubject(e.target.value)}
                placeholder="Issue Subject"
                className="w-full h-10 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={supCat}
                  onChange={(e) => setSupCat(e.target.value)}
                  className="h-10 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-xs"
                >
                  <option>Transaction Issue</option>
                  <option>Bank Load / Refund</option>
                  <option>Cashback & Rewards</option>
                  <option>KYC & Limits</option>
                </select>
                <input
                  type="text"
                  value={supTxnCode}
                  onChange={(e) => setSupTxnCode(e.target.value)}
                  placeholder="Ref Code (optional)"
                  className="h-10 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-xs font-mono"
                />
              </div>
              <textarea
                rows={3}
                value={supDesc}
                onChange={(e) => setSupDesc(e.target.value)}
                placeholder="Describe your issue..."
                className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] p-3 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  const res = await apiRequest<{ supportTickets: BootstrapPayload['supportTickets'] }>(
                    '/api/support/tickets',
                    {
                      method: 'POST',
                      body: JSON.stringify({
                        subject: supSubject,
                        category: supCat,
                        txnCode: supTxnCode,
                        description: supDesc,
                      }),
                    }
                  );
                  onStoreUpdate({ ...data, supportTickets: res.supportTickets });
                  setSupSubject('');
                  setSupTxnCode('');
                  setSupDesc('');
                }}
                className="w-full h-11 rounded-xl bg-[#29bb00] text-white font-bold text-xs"
              >
                Submit Support Ticket
              </button>
            </div>

            <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-2.5">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Ticket History</h3>
              {data.supportTickets.map((t) => (
                <div key={t.id} className="p-3 rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] text-xs">
                  <div className="flex justify-between font-bold">
                    <span>{t.id} · {t.subject}</span>
                    <span className="text-[#219600]">{t.status}</span>
                  </div>
                  <p className="text-gray-500 mt-1">{t.description}</p>
                  <p className="text-[11px] text-gray-400 mt-1 tabular-nums">{formatDateTime(t.createdAt)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <MpinModal
        open={mpinOpen}
        loading={submitting}
        error={mpinError}
        biometricEnabled={data.user.biometricEnabled}
        amountLabel={pendingPay?.amountLabel}
        onClose={() => setMpinOpen(false)}
        onConfirm={handleConfirmMpin}
      />
    </div>
  );
}
