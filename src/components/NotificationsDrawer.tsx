import { X, CheckCheck, BellRing } from 'lucide-react';
import type { WalletNotification } from '../types/esewa';
import { formatDateTime } from '../lib/api';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: WalletNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
}

export function NotificationsDrawer({
  open,
  notifications,
  onClose,
  onMarkAllRead,
}: NotificationsDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-[#131b22] h-full border-l border-gray-200 dark:border-gray-800 flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-[#29bb00]" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Notifications</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="h-9 px-3 rounded-lg text-xs font-semibold text-[#219600] dark:text-[#74d359] hover:bg-[#e7f8e3] dark:hover:bg-[#29bb00]/15 flex items-center gap-1"
            >
              <CheckCheck className="w-4 h-4" />
              Mark read
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Close notifications"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800">
          {notifications.length === 0 ? (
            <div className="p-10 text-center text-sm text-gray-500 dark:text-gray-400">
              You are all caught up.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 transition ${
                  n.read ? 'opacity-75' : 'bg-[#e7f8e3]/40 dark:bg-[#29bb00]/10'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h4 className="text-sm font-bold text-gray-900 dark:text-white">{n.title}</h4>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-[#29bb00] mt-1.5 shrink-0" />}
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">{n.body}</p>
                <p className="text-[11px] text-gray-400 mt-2 tabular-nums">
                  {n.category} · {formatDateTime(n.createdAt)}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
