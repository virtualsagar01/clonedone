import { useState, useEffect } from 'react';
import { Lock, X, Delete, ShieldCheck } from 'lucide-react';
import { LottieIcon } from './LottieIcon';

interface MpinModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  amountLabel?: string;
  biometricEnabled?: boolean;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: (auth: { mpin?: string; biometric?: boolean }) => void;
}

export function MpinModal({
  open,
  title = 'Confirm with MPIN',
  subtitle = 'Enter your 4-digit eSewa MPIN (Demo: 1234)',
  amountLabel,
  biometricEnabled = true,
  loading = false,
  error = null,
  onClose,
  onConfirm,
}: MpinModalProps) {
  const [pin, setPin] = useState('');
  const [bioScanning, setBioScanning] = useState(false);

  useEffect(() => {
    if (!open) {
      setPin('');
      setBioScanning(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (loading) return;
      if (/^\d$/.test(e.key) && pin.length < 4) {
        const next = pin + e.key;
        setPin(next);
        if (next.length === 4) {
          onConfirm({ mpin: next });
        }
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, pin, loading, onClose, onConfirm]);

  if (!open) return null;

  const handleDigit = (d: string) => {
    if (loading || pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 4) {
      onConfirm({ mpin: next });
    }
  };

  const handleBiometric = () => {
    if (loading || !biometricEnabled) return;
    setBioScanning(true);
    setTimeout(() => {
      setBioScanning(false);
      onConfirm({ biometric: true });
    }, 650);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full sm:max-w-md bg-white dark:bg-[#131b22] rounded-t-3xl sm:rounded-2xl border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#e7f8e3] dark:bg-[#29bb00]/15 text-[#219600] dark:text-[#74d359] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white leading-tight">{title}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Close MPIN dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {amountLabel && (
            <div className="rounded-xl bg-[#f4f6f8] dark:bg-[#0b1116] px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Authorizing Amount</span>
              <span className="text-lg font-bold text-gray-900 dark:text-white tabular-nums">{amountLabel}</span>
            </div>
          )}

          {/* 4-dot PIN display */}
          <div className="flex justify-center gap-4 py-1">
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <div
                  key={idx}
                  className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center transition-colors ${
                    filled
                      ? 'border-[#29bb00] bg-[#e7f8e3] dark:bg-[#29bb00]/20'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#0b1116]'
                  }`}
                >
                  <div
                    className={`w-3 h-3 rounded-full transition-transform ${
                      filled ? 'bg-[#219600] dark:bg-[#74d359] scale-100' : 'scale-0'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {error && (
            <p className="text-center text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
          )}

          {/* Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={loading}
                onClick={() => handleDigit(digit)}
                className="h-12 rounded-xl bg-gray-100 hover:bg-gray-200 active:scale-95 dark:bg-gray-800/80 dark:hover:bg-gray-700 text-lg font-bold text-gray-900 dark:text-white tabular-nums transition"
              >
                {digit}
              </button>
            ))}

            {biometricEnabled ? (
              <button
                type="button"
                disabled={loading || bioScanning}
                onClick={handleBiometric}
                className="h-12 rounded-xl bg-[#e7f8e3] hover:bg-[#d5f4cd] dark:bg-[#29bb00]/15 dark:hover:bg-[#29bb00]/25 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#219600] dark:text-[#74d359] transition"
                title="Biometric Quick Verify"
              >
                <LottieIcon file="fingerprint_ripple.json" className="w-8 h-8" />
                <span>{bioScanning ? 'Verifying...' : 'Biometric'}</span>
              </button>
            ) : (
              <div />
            )}

            <button
              type="button"
              disabled={loading}
              onClick={() => handleDigit('0')}
              className="h-12 rounded-xl bg-gray-100 hover:bg-gray-200 active:scale-95 dark:bg-gray-800/80 dark:hover:bg-gray-700 text-lg font-bold text-gray-900 dark:text-white tabular-nums transition"
            >
              0
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => setPin((p) => p.slice(0, -1))}
              className="h-12 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800/80 dark:hover:bg-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-200 transition"
              aria-label="Backspace"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
            <ShieldCheck className="w-3.5 h-3.5 text-[#29bb00]" />
            <span>256-bit encrypted authorization · Demo MPIN: 1234</span>
          </div>
        </div>
      </div>
    </div>
  );
}
