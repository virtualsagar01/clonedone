import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Camera,
  QrCode,
  Star,
  Wifi,
  Trash2,
  Copy,
  Check,
  Download,
  Tag,
  ArrowLeft,
  SmartphoneNfc,
  RefreshCw,
} from 'lucide-react';
import type { BootstrapPayload, PfmCategory, StatementTransaction } from '../types/esewa';
import { apiRequest, formatNpr } from '../lib/api';
import { LottieIcon } from '../components/LottieIcon';
import { MpinModal } from '../components/MpinModal';

interface ParsedQrMerchant {
  merchantName: string;
  merchantCode: string;
  network: 'FONEPAY' | 'ESEWA' | 'NPCI_UPI';
  location: string;
  category: PfmCategory;
  fixedAmount: number | null;
  isCrossBorder: boolean;
  currency: string;
  fxRate: number;
  amountInr: number | null;
  rawPayload: string;
}

const SAMPLE_QRS = [
  {
    label: 'Himalayan Java Coffee',
    sub: 'Fonepay Static QR · Durbar Marg',
    payload: JSON.stringify({
      network: 'FONEPAY',
      merchantName: 'Himalayan Java Coffee',
      merchantCode: 'FP-409128',
      location: 'Durbar Marg, Kathmandu',
      category: 'Food & Dining',
    }),
  },
  {
    label: 'Bhat-Bhateni Supermarket',
    sub: 'eSewa Dynamic QR · NPR 1,850',
    payload: JSON.stringify({
      network: 'ESEWA',
      merchantName: 'Bhat-Bhateni Supermarket',
      merchantCode: 'ESW-BBSM-04',
      location: 'Maharajgunj, Kathmandu',
      category: 'Shopping',
      amount: 1850,
    }),
  },
  {
    label: 'Delhi Metro Store (Cross-Border)',
    sub: 'NPCI UPI QR · INR 500 → NPR 800',
    payload: JSON.stringify({
      network: 'NPCI_UPI',
      merchantName: 'Delhi Metro Store',
      merchantCode: 'UPI-DMRC-102',
      location: 'New Delhi, India',
      category: 'Transport & Travel',
      amountInr: 500,
    }),
  },
  {
    label: 'Aarav Shrestha (Personal)',
    sub: 'eSewa P2P QR · 9849001122',
    payload: JSON.stringify({
      network: 'ESEWA',
      merchantName: 'Aarav Shrestha',
      merchantCode: '9849001122',
      location: 'Lalitpur, Nepal',
      category: 'Transfers',
    }),
  },
];

interface QrScanPayViewProps {
  data: BootstrapPayload;
  initialTab?: 'scan' | 'favorites' | 'myqr' | 'offline';
  onStoreUpdate: (store: BootstrapPayload) => void;
  onTransactionComplete: (txn: StatementTransaction) => void;
}

export function QrScanPayView({
  data,
  initialTab = 'scan',
  onStoreUpdate,
  onTransactionComplete,
}: QrScanPayViewProps) {
  const [tab, setTab] = useState<'scan' | 'favorites' | 'myqr' | 'offline'>(initialTab);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [rawInput, setRawInput] = useState('');
  const [merchant, setMerchant] = useState<ParsedQrMerchant | null>(null);

  // ScanAndPayV2 Checkout state
  const [payAmount, setPayAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discount: number;
    cashback: number;
    description: string;
  } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [pfmCat, setPfmCat] = useState<PfmCategory>('Shopping');
  const [saveFav, setSaveFav] = useState(false);

  // My QR generator state
  const [myQrAmount, setMyQrAmount] = useState('');
  const [myQrDataUrl, setMyQrDataUrl] = useState('');
  const [copiedQr, setCopiedQr] = useState(false);

  // Offline Pay state
  const [offlineMode, setOfflineMode] = useState<'NFC' | 'CPQR'>('NFC');
  const [offlineMerchant, setOfflineMerchant] = useState('Sajha Mart Offline POS');
  const [offlineAmount, setOfflineAmount] = useState('450');
  const [nfcSuccessAnim, setNfcSuccessAnim] = useState(false);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [totpSeconds, setTotpSeconds] = useState(30);
  const [totpCode, setTotpCode] = useState('849201');
  const [cpQrDataUrl, setCpQrDataUrl] = useState('');

  // MPIN Modal
  const [mpinOpen, setMpinOpen] = useState(false);
  const [mpinError, setMpinError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (tab !== 'scan' || merchant) {
      stopCamera();
    }
  }, [tab, merchant]);

  // Generate My QR
  useEffect(() => {
    const payload = JSON.stringify({
      network: 'ESEWA',
      merchantName: data.user.name,
      merchantCode: data.user.esewaId,
      location: 'Kathmandu, Nepal',
      ...(Number(myQrAmount) > 0 ? { amount: Number(myQrAmount) } : {}),
    });
    QRCode.toDataURL(payload, { width: 260, margin: 2, color: { dark: '#111827', light: '#ffffff' } })
      .then(setMyQrDataUrl)
      .catch(() => {});
  }, [data.user.name, data.user.esewaId, myQrAmount]);

  // Offline CP-QR TOTP countdown & rotation
  useEffect(() => {
    if (tab !== 'offline') return;
    const generateTotp = () => {
      const token = String(Math.floor(100000 + Math.random() * 900000));
      setTotpCode(token);
      const cpPayload = JSON.stringify({
        type: 'ESEWA_OFFLINE_CPQR',
        esewaId: data.user.esewaId,
        totp: token,
        maxAmount: data.limits.offlinePerTxn,
        ts: Date.now(),
      });
      QRCode.toDataURL(cpPayload, { width: 220, margin: 2 })
        .then(setCpQrDataUrl)
        .catch(() => {});
    };
    generateTotp();
    const timer = setInterval(() => {
      setTotpSeconds((prev) => {
        if (prev <= 1) {
          generateTotp();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [tab, data.user.esewaId, data.limits.offlinePerTxn]);

  const validateQrPayload = async (payload: string) => {
    setCameraError(null);
    try {
      const parsed = await apiRequest<ParsedQrMerchant>('/api/qr/validate', {
        method: 'POST',
        body: JSON.stringify({ payload }),
      });
      setMerchant(parsed);
      setPayAmount(parsed.fixedAmount ? String(parsed.fixedAmount) : '');
      setPfmCat(parsed.category || 'Shopping');
      setAppliedPromo(null);
      setPromoInput('');
      setPromoError(null);
      stopCamera();
    } catch (err) {
      setCameraError((err as Error).message);
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API unavailable in this browser. Use a sample QR or paste a payload below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      // Optional native BarcodeDetector polling if supported by browser
      const win = window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
        };
      };
      if (win.BarcodeDetector) {
        const detector = new win.BarcodeDetector({ formats: ['qr_code'] });
        const scanLoop = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              validateQrPayload(codes[0].rawValue);
              return;
            }
          } catch {
            // ignore frame detection error
          }
          if (streamRef.current) {
            requestAnimationFrame(scanLoop);
          }
        };
        requestAnimationFrame(scanLoop);
      }
    } catch {
      setCameraError('Camera permission denied or unavailable. Select a sample QR or paste payload below.');
    }
  };

  const handleApplyPromo = async () => {
    setPromoError(null);
    try {
      const res = await apiRequest<{
        code: string;
        discount: number;
        cashback: number;
        description: string;
      }>('/api/qr/promo', {
        method: 'POST',
        body: JSON.stringify({ code: promoInput, amount: Number(payAmount || 0) }),
      });
      setAppliedPromo(res);
    } catch (err) {
      setPromoError((err as Error).message);
      setAppliedPromo(null);
    }
  };

  const handleConfirmQrPay = async (auth: { mpin?: string; biometric?: boolean }) => {
    if (!merchant) return;
    setSubmitting(true);
    setMpinError(null);
    try {
      const res = await apiRequest<{ transaction: StatementTransaction; store: BootstrapPayload }>(
        '/api/qr/pay',
        {
          method: 'POST',
          body: JSON.stringify({
            merchantName: merchant.merchantName,
            merchantCode: merchant.merchantCode,
            network: merchant.network,
            amount: Number(payAmount),
            discount: appliedPromo?.discount ?? 0,
            cashback: appliedPromo?.cashback ?? 0,
            remarks: remarks || `QR Payment to ${merchant.merchantName}`,
            pfmCategory: pfmCat,
            saveFavorite: saveFav,
            rawPayload: merchant.rawPayload,
            ...auth,
          }),
        }
      );
      onStoreUpdate(res.store);
      setMpinOpen(false);
      setMerchant(null);
      setPayAmount('');
      setRemarks('');
      onTransactionComplete(res.transaction);
    } catch (err) {
      setMpinError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteFavorite = async (id: string) => {
    const res = await apiRequest<{ favoriteQrs: BootstrapPayload['favoriteQrs'] }>(
      `/api/qr/favorites/${id}`,
      { method: 'DELETE' }
    );
    onStoreUpdate({ ...data, favoriteQrs: res.favoriteQrs });
  };

  const handleOfflineSimulate = async () => {
    setOfflineError(null);
    try {
      const res = await apiRequest<{ transaction: StatementTransaction; store: BootstrapPayload }>(
        '/api/offline-pay/simulate-tap',
        {
          method: 'POST',
          body: JSON.stringify({
            mode: offlineMode,
            merchantName: offlineMerchant,
            amount: Number(offlineAmount),
          }),
        }
      );
      if (offlineMode === 'NFC') {
        setNfcSuccessAnim(true);
        setTimeout(() => {
          setNfcSuccessAnim(false);
          onStoreUpdate(res.store);
          onTransactionComplete(res.transaction);
        }, 1200);
      } else {
        onStoreUpdate(res.store);
        onTransactionComplete(res.transaction);
      }
    } catch (err) {
      setOfflineError((err as Error).message);
    }
  };

  const gross = Number(payAmount || 0);
  const netPayable = Math.max(0, gross - (appliedPromo?.discount ?? 0));

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Scan & Pay · QR & Offline</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Fonepay, eSewa QR, NPCI UPI Cross-Border, NFC HCE & Offline CP-QR
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-white dark:bg-[#131b22] p-1 rounded-2xl border border-gray-200 dark:border-gray-800">
          {[
            { id: 'scan' as const, label: 'Scan & Pay', icon: Camera },
            { id: 'favorites' as const, label: `Favorites (${data.favoriteQrs.length})`, icon: Star },
            { id: 'myqr' as const, label: 'My QR', icon: QrCode },
            { id: 'offline' as const, label: 'Offline NFC/QR', icon: Wifi },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id !== 'scan') setMerchant(null);
                }}
                className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                  tab === item.id
                    ? 'bg-[#29bb00] text-white'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Scan & Pay */}
      {tab === 'scan' && !merchant && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Camera Viewfinder */}
          <div className="lg:col-span-6 bg-[#111827] text-white rounded-3xl overflow-hidden border border-gray-800 flex flex-col">
            <div className="relative aspect-[4/3] bg-black flex items-center justify-center overflow-hidden">
              {cameraActive ? (
                <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-6 space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-[#29bb00]/20 text-[#74d359] flex items-center justify-center">
                    <Camera className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-bold">Camera QR Viewfinder</p>
                  <p className="text-xs text-gray-400 max-w-xs mx-auto">
                    Activate device camera to scan Fonepay or eSewa QRs, or pick a demo merchant QR on the right.
                  </p>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="h-11 px-5 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-xs transition"
                  >
                    Enable Camera Scanner
                  </button>
                </div>
              )}

              {/* Viewfinder corners */}
              <div className="pointer-events-none absolute inset-10 border-2 border-[#29bb00]/70 rounded-2xl" />
            </div>

            <div className="p-4 bg-[#131b22] space-y-2.5">
              {cameraError && <p className="text-xs text-amber-400">{cameraError}</p>}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                  placeholder="Or paste raw QR string / JSON payload..."
                  className="flex-1 h-10 rounded-xl bg-[#0b1116] border border-gray-700 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#29bb00]"
                />
                <button
                  type="button"
                  onClick={() => validateQrPayload(rawInput)}
                  className="h-10 px-4 rounded-xl bg-[#29bb00] text-xs font-bold text-white"
                >
                  Parse
                </button>
              </div>
            </div>
          </div>

          {/* Sample QR Deck */}
          <div className="lg:col-span-6 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 space-y-3">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Quick Scan Test QRs</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Simulate scanning Fonepay, eSewa Dynamic, P2P, or NPCI Cross-Border QRs
              </p>
            </div>
            <div className="space-y-2.5">
              {SAMPLE_QRS.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => validateQrPayload(q.payload)}
                  className="w-full p-3.5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-[#f9fafb] dark:bg-[#0b1116] hover:border-[#29bb00] flex items-center justify-between gap-3 text-left transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#e7f8e3] dark:bg-[#29bb00]/15 text-[#219600] dark:text-[#74d359] flex items-center justify-center shrink-0">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{q.label}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{q.sub}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#219600] dark:text-[#74d359]">Scan →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ScanAndPayV2 Checkout */}
      {tab === 'scan' && merchant && (
        <div className="max-w-2xl bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMerchant(null)}
              className="h-9 px-3 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              Scan Another
            </button>
            <span className="text-xs font-bold text-[#219600] dark:text-[#74d359]">
              {merchant.network} VERIFIED
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#f4f6f8] dark:bg-[#0b1116]">
            <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">{merchant.merchantName}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums mt-0.5">
              ID: {merchant.merchantCode} · {merchant.location}
            </p>
            {merchant.isCrossBorder && merchant.amountInr && (
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mt-1.5 tabular-nums">
                Cross-Border FX: INR {merchant.amountInr.toFixed(2)} × {merchant.fxRate} = NPR{' '}
                {(merchant.amountInr * merchant.fxRate).toFixed(2)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">
              Amount (NPR)
            </label>
            <input
              type="number"
              value={payAmount}
              readOnly={Boolean(merchant.fixedAmount)}
              onChange={(e) => setPayAmount(e.target.value)}
              placeholder="Enter payable amount"
              className="w-full h-14 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-4 text-2xl font-extrabold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#29bb00]"
            />
          </div>

          {/* Promo Code */}
          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">
              Promo Code (Try ESEWA50 or CASHBACK10)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Enter promo code"
                className="flex-1 h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm uppercase font-mono"
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                className="h-11 px-4 rounded-xl border border-[#29bb00] text-[#219600] dark:text-[#74d359] text-xs font-bold"
              >
                Apply
              </button>
            </div>
            {promoError && <p className="text-xs text-red-500 mt-1">{promoError}</p>}
            {appliedPromo && (
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5" />
                {appliedPromo.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Remarks</label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Optional note"
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">PFM Category</label>
              <select
                value={pfmCat}
                onChange={(e) => setPfmCat(e.target.value as PfmCategory)}
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
              >
                {(['Food & Dining', 'Shopping', 'Transport & Travel', 'Utilities & Bills', 'Transfers', 'Other'] as PfmCategory[]).map(
                  (c) => (
                    <option key={c} value={c}>{c}</option>
                  )
                )}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input
              type="checkbox"
              checked={saveFav}
              onChange={(e) => setSaveFav(e.target.checked)}
              className="w-4 h-4 accent-[#29bb00]"
            />
            <span>Save merchant to Favorite QRs</span>
          </label>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Net Payable</p>
              <p className="text-xl font-extrabold text-gray-900 dark:text-white tabular-nums">
                {formatNpr(netPayable)}
              </p>
            </div>
            <button
              type="button"
              disabled={gross < 10}
              onClick={() => {
                setMpinError(null);
                setMpinOpen(true);
              }}
              className="h-12 px-7 rounded-xl bg-[#29bb00] hover:bg-[#219600] disabled:opacity-50 text-white font-bold text-sm"
            >
              Pay Now
            </button>
          </div>
        </div>
      )}

      {/* 2. Favorite QRs */}
      {tab === 'favorites' && (
        <div className="bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-5">
          {data.favoriteQrs.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="flex justify-center">
                <LottieIcon file="lottie_empty_fav_qr.json" className="w-32 h-32" />
              </div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">No Favorite QRs Saved</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Save frequently visited merchants during QR checkout for one-tap payments.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.favoriteQrs.map((fav) => (
                <div
                  key={fav.id}
                  className="p-4 rounded-2xl border border-gray-100 dark:border-gray-800 bg-[#f9fafb] dark:bg-[#0b1116] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{fav.merchantName}</p>
                    <p className="text-xs text-gray-500 tabular-nums">
                      {fav.network} · {fav.merchantCode}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTab('scan');
                        validateQrPayload(fav.payload);
                      }}
                      className="h-9 px-3 rounded-xl bg-[#29bb00] text-white text-xs font-bold"
                    >
                      Pay
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFavorite(fav.id)}
                      className="w-9 h-9 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-500 hover:text-red-500"
                      aria-label="Remove favorite QR"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. My QR Generator */}
      {tab === 'myqr' && (
        <div className="max-w-lg mx-auto bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-3xl p-6 text-center space-y-4">
          <div>
            <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">{data.user.name}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
              eSewa ID: {data.user.esewaId} · {data.user.tier}
            </p>
          </div>

          <div className="inline-block p-4 rounded-2xl bg-white border border-gray-200 shadow-sm">
            {myQrDataUrl && <img src={myQrDataUrl} alt="My eSewa QR Code" className="w-56 h-56 mx-auto" />}
          </div>

          <div className="max-w-xs mx-auto">
            <label className="block text-xs font-bold text-gray-500 mb-1">
              Specify Request Amount (Optional)
            </label>
            <input
              type="number"
              value={myQrAmount}
              onChange={(e) => setMyQrAmount(e.target.value)}
              placeholder="Any amount (NPR)"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-center text-sm font-bold tabular-nums"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(data.user.esewaId);
                setCopiedQr(true);
                setTimeout(() => setCopiedQr(false), 1600);
              }}
              className="h-11 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              {copiedQr ? <Check className="w-4 h-4 text-[#29bb00]" /> : <Copy className="w-4 h-4" />}
              {copiedQr ? 'Copied ID' : 'Copy eSewa ID'}
            </button>
            <a
              href={myQrDataUrl}
              download={`eSewa-QR-${data.user.esewaId}.png`}
              className="h-11 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Save QR PNG
            </a>
          </div>
        </div>
      )}

      {/* 4. Offline Pay (NFC HCE + Consumer-Presented TOTP QR) */}
      {tab === 'offline' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 text-center space-y-4">
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setOfflineMode('NFC')}
                className={`h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                  offlineMode === 'NFC'
                    ? 'bg-[#29bb00] text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                }`}
              >
                <SmartphoneNfc className="w-4 h-4" />
                NFC Tap-to-Pay
              </button>
              <button
                type="button"
                onClick={() => setOfflineMode('CPQR')}
                className={`h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                  offlineMode === 'CPQR'
                    ? 'bg-[#29bb00] text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                }`}
              >
                <QrCode className="w-4 h-4" />
                Offline CP-QR (TOTP)
              </button>
            </div>

            {offlineMode === 'NFC' ? (
              <div className="py-2 space-y-2">
                <div className="flex justify-center">
                  <LottieIcon
                    file={nfcSuccessAnim ? 'offline_pay_nfc_tap_success.json' : 'offline_pay_nfc.json'}
                    className="w-44 h-44"
                  />
                </div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                  {nfcSuccessAnim ? 'NFC Tap Authorized!' : 'Hold Near Fonepay NFC Terminal'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  HCE Card Token Active · Per-txn offline cap {formatNpr(data.limits.offlinePerTxn)}
                </p>
              </div>
            ) : (
              <div className="py-2 space-y-3">
                <div className="flex justify-center">
                  <LottieIcon file="offline_pay_qr.json" className="w-16 h-16" />
                </div>
                {cpQrDataUrl && (
                  <div className="inline-block p-3 rounded-2xl bg-white border border-gray-200">
                    <img src={cpQrDataUrl} alt="Offline TOTP CP-QR" className="w-44 h-44" />
                  </div>
                )}
                <div className="flex items-center justify-center gap-2 text-xs text-gray-500 tabular-nums">
                  <RefreshCw className="w-3.5 h-3.5 text-[#29bb00]" />
                  <span>
                    TOTP <strong className="font-mono text-gray-900 dark:text-white">{totpCode}</strong> rotates in{' '}
                    {totpSeconds}s
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-[#131b22] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Simulate Offline POS Terminal Charge
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Test an offline {offlineMode === 'NFC' ? 'NFC tap' : 'merchant CP-QR scan'} debit that syncs immediately into your wallet ledger.
            </p>
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">
                POS Merchant Name
              </label>
              <input
                type="text"
                value={offlineMerchant}
                onChange={(e) => setOfflineMerchant(e.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">
                Amount (Max {formatNpr(data.limits.offlinePerTxn)})
              </label>
              <input
                type="number"
                value={offlineAmount}
                onChange={(e) => setOfflineAmount(e.target.value)}
                className="w-full h-12 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f6f8] dark:bg-[#0b1116] px-3 text-lg font-bold tabular-nums"
              />
            </div>
            {offlineError && <p className="text-xs font-medium text-red-600">{offlineError}</p>}
            <button
              type="button"
              onClick={handleOfflineSimulate}
              className="w-full h-12 rounded-xl bg-[#29bb00] hover:bg-[#219600] text-white font-bold text-sm"
            >
              {offlineMode === 'NFC' ? 'Simulate NFC Terminal Tap' : 'Simulate Merchant Scan'}
            </button>
          </div>
        </div>
      )}

      <MpinModal
        open={mpinOpen}
        loading={submitting}
        error={mpinError}
        biometricEnabled={data.user.biometricEnabled}
        amountLabel={formatNpr(netPayable)}
        onClose={() => setMpinOpen(false)}
        onConfirm={handleConfirmQrPay}
      />
    </div>
  );
}
