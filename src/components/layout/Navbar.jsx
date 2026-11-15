import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Menu } from 'lucide-react';
import { notificationApi } from '../../api/automation';
import { useAuth } from '../../hooks/useAuth';
import { formatDateTime } from '../../utils/helpers';

export function Navbar({ sidebarCollapsed, pageTitle, onMenuClick }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showNotifs, setShowNotifs] = useState(false);

  const { data: countData } = useQuery({
    queryKey: ['notif-count'],
    queryFn: () => notificationApi.getUnreadCount(),
    refetchInterval: 30000,
  });

  const { data: notifsData } = useQuery({
    queryKey: ['notifs'],
    queryFn: () => notificationApi.getUnread(),
    enabled: showNotifs,
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => notificationApi.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notif-count'] });
      qc.invalidateQueries({ queryKey: ['notifs'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notif-count'] });
      qc.invalidateQueries({ queryKey: ['notifs'] });
    },
  });

  const unreadCount = countData?.data?.data || 0;
  const notifications = notifsData?.data?.data || [];

  return (
    <header
      className={`fixed top-0 right-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 shadow-sm backdrop-blur-sm transition-all duration-300 md:px-6 ${
        sidebarCollapsed ? 'left-0 md:left-20' : 'left-0 md:left-64'
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 md:hidden"
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>

        <div className="flex items-center gap-2.5">
          <span className="hidden h-2.5 w-2.5 rounded-full bg-emerald-500 sm:inline-block" />
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
              BITS ERP
            </p>
            <h1 className="text-sm font-semibold text-slate-800 md:text-base">
              {pageTitle}
            </h1>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-4">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifs((value) => !value)}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-slate-300 hover:bg-slate-100"
            aria-label="Toggle notifications"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 top-12 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <p className="text-sm font-semibold text-slate-800">Notifications</p>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllMutation.mutate()}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="flex h-24 items-center justify-center px-4 text-sm text-slate-400">
                    No unread notifications
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => markReadMutation.mutate(notification.id)}
                      className="flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50"
                    >
                      <span className={`mt-1.5 h-2.5 w-2.5 rounded-full ${notification.isRead ? 'bg-slate-300' : 'bg-blue-500'}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-slate-800">{notification.title}</span>
                        <span className="mt-1 block text-xs text-slate-500 line-clamp-2">{notification.message}</span>
                        <span className="mt-1 block text-[11px] text-slate-400">{formatDateTime(notification.createdAt)}</span>
                      </span>
                    </button>
                  ))
                )}
              </div>

              <div className="border-t border-slate-100 px-4 py-2">
                <button
                  type="button"
                  onClick={() => setShowNotifs(false)}
                  className="text-xs text-slate-400 hover:text-slate-600"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>

        <span className="hidden rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-700 sm:inline-flex">
          {user?.role?.replace('_', ' ')}
        </span>

        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-2 py-1.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-sm font-semibold text-white">
            {user?.email?.[0]?.toUpperCase()}
          </div>
          <div className="hidden text-left sm:block">
            <p className="text-[10px] uppercase tracking-[0.18em] text-slate-400">User</p>
            <p className="text-xs font-medium text-slate-700">{user?.email}</p>
          </div>
        </div>
      </div>
    </header>
  );
}