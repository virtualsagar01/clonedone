import { useState } from 'react';
import { Lock, Delete, ShieldCheck } from 'lucide-react';
import { LottieIcon } from './LottieIcon';
import { apiRequest } from '../lib/api';
import type { WalletUser } from '../types/esewa';

interface LockScreenProps {
  user: WalletUser;
  onUnlock: () => void;
}

export function LockScreen({ user, onUnlock }: LockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const attemptUnlock = async (auth: { mpin?: string; biometric?: boolean }) => {
    setLoading(true);
    setError(null);
    try {
      await apiRequest('/api/auth/verify-mpin', {
        method: 'POST',
        body: JSON.stringify(auth),
      });
      onUnlock();
    } catch (err) {
      setError((err as Error).message);
      setPin('');
    } finally {
      setLoading(false);
    }
  };

  const pressDigit = (d: string) => {
    if (loading || pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 4) {
      attemptUnlock({ mpin: next });
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] dark:bg-[#0b1116] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-[#131b22] rounded-3xl border border-gray-200 dark:border-gray-800 shadow-xl p-7 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#29bb00] text-white font-extrabold text-2xl flex items-center justify-center shadow-md">
          eS
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-4">{user.name}</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums mt-0.5">
          {user.esewaId} · Enter MPIN to unlock (Demo: 1234)
        </p>

        <div className="flex justify-center gap-3.5 my-6">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center transition ${
                i < pin.length
                  ? 'border-[#29bb00] bg-[#e7f8e3] dark:bg-[#29bb00]/20'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-[#0b1116]'
              }`}
            >
              <div
                className={`w-3 h-3 rounded-full ${
                  i < pin.length ? 'bg-[#219600] dark:bg-[#74d359]' : 'opacity-0'
                }`}
              />
            </div>
          ))}
        </div>

        {error && <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-3">{error}</p>}

        <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              disabled={loading}
              onClick={() => pressDigit(d)}
              className="h-12 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-lg font-bold text-gray-900 dark:text-white tabular-nums"
            >
              {d}
            </button>
          ))}

          <button
            type="button"
            disabled={loading}
            onClick={() => attemptUnlock({ biometric: true })}
            className="h-12 rounded-xl bg-[#e7f8e3] hover:bg-[#d2f2cb] dark:bg-[#29bb00]/15 flex items-center justify-center text-[#219600] dark:text-[#74d359]"
            title="Unlock with Biometric"
          >
            <LottieIcon file="fingerprint_ripple.json" className="w-8 h-8" />
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => pressDigit('0')}
            className="h-12 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-lg font-bold text-gray-900 dark:text-white tabular-nums"
          >
            0
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => setPin((p) => p.slice(0, -1))}
            className="h-12 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-200"
            aria-label="Backspace"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
          <Lock className="w-3.5 h-3.5 text-[#29bb00]" />
          <span>Session locked</span>
          <span>·</span>
          <ShieldCheck className="w-3.5 h-3.5 text-[#29bb00]" />
          <span>MPIN 1234</span>
        </div>
      </div>
    </div>
  );
}
