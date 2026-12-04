import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useNotificationStore } from '../store/notificationStore';
import { formatRelativeTime } from '../utils/format';

const NotificationBell: React.FC = () => {
  const { notifications, unreadCount, loading, markAllRead, markRead, refresh } = useNotificationStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      void refresh();
      const first = containerRef.current?.querySelector<HTMLElement>('[data-notification-item]');
      first?.focus();
    }
  }, [open, refresh]);

  const badge = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line text-muted hover:bg-subtle hover:text-fg"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="notification-panel"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-semibold text-accent-fg"
          >
            {badge}
          </span>
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {unreadCount === 0 ? 'No unread notifications' : `${unreadCount} unread notifications`}
      </span>

      {open && (
        <div
          id="notification-panel"
          role="dialog"
          aria-label="Notifications"
          className="card absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-fg">Notifications</p>
            <button
              type="button"
              onClick={() => void markAllRead()}
              disabled={unreadCount === 0}
              className="text-xs font-medium text-accent-text hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
            >
              Mark all read
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="space-y-2 p-4">
                <div className="skeleton h-4 w-3/4" />
                <div className="skeleton h-4 w-1/2" />
              </div>
            ) : notifications.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">You are all caught up.</p>
            ) : (
              <ul>
                {notifications.map((notification) => {
                  const content = (
                    <span className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          notification.isRead ? 'bg-transparent' : 'bg-accent'
                        }`}
                      />
                      <span className="min-w-0">
                        <span className={`block text-sm ${notification.isRead ? 'text-muted' : 'font-medium text-fg'}`}>
                          {notification.text}
                        </span>
                        {notification.createdAt && (
                          <span className="mt-0.5 block text-xs text-muted">
                            {formatRelativeTime(notification.createdAt)}
                          </span>
                        )}
                      </span>
                    </span>
                  );

                  return (
                    <li key={notification._id} className="border-b border-line last:border-0">
                      {notification.link ? (
                        <Link
                          to={notification.link}
                          data-notification-item
                          onClick={() => {
                            setOpen(false);
                            if (!notification.isRead) void markRead(notification._id);
                          }}
                          className="block px-4 py-3 hover:bg-subtle"
                        >
                          {content}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          data-notification-item
                          onClick={() => {
                            if (!notification.isRead) void markRead(notification._id);
                          }}
                          className="block w-full px-4 py-3 text-left hover:bg-subtle"
                        >
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="border-t border-line p-2">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center justify-center rounded-lg text-sm font-medium text-accent-text hover:bg-subtle"
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
