import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useNotificationStore } from '../store/notificationStore';
import { ApiResponse, NotificationItem, Pagination as PaginationInfo } from '../types';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { formatRelativeTime } from '../utils/format';

const PAGE_SIZE = 15;

const NotificationsPage: React.FC = () => {
  const { markAllRead, markRead, refresh } = useNotificationStore();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<ApiResponse<{ notifications: NotificationItem[]; pagination: PaginationInfo }>>(
        '/notifications',
        { params: { page, limit: PAGE_SIZE } }
      );
      setNotifications(response.data.data.notifications);
      setPagination(response.data.data.pagination);
    } catch {
      setNotifications([]);
      setError('Could not load notifications. Try again in a moment.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onMarkOne = (notification: NotificationItem) => {
    if (notification.isRead) return;
    setNotifications((current) =>
      current.map((item) => (item._id === notification._id ? { ...item, isRead: true } : item))
    );
    void markRead(notification._id);
  };

  const onMarkAll = async () => {
    setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
    await markAllRead();
    void load();
  };

  const unreadOnPage = notifications.some((notification) => !notification.isRead);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">Notifications</h1>
          <p className="mt-1 text-sm text-muted">Join requests, follows, and new team chat messages.</p>
        </div>
        <button
          type="button"
          onClick={() => void onMarkAll()}
          disabled={!unreadOnPage}
          className="btn btn-secondary"
        >
          Mark all read
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-danger bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div aria-live="polite" className="sr-only">
        {error ? error : `${notifications.length} notifications shown`}
      </div>

      {loading ? (
        <div className="mt-8 space-y-3">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="card p-4">
              <div className="skeleton h-4 w-2/3" />
              <div className="mt-2 skeleton h-3 w-24" />
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="No notifications yet" description="Activity from your teams and follows will appear here." />
        </div>
      ) : (
        <>
          <ul className="mt-8 space-y-2">
            {notifications.map((notification) => {
              const body = (
                <span className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                      notification.isRead ? 'bg-line' : 'bg-accent'
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${notification.isRead ? 'text-muted' : 'font-medium text-fg'}`}>
                      {notification.text}
                    </span>
                    <span className="mt-1 flex items-center gap-2 text-xs text-muted">
                      {formatRelativeTime(notification.createdAt)}
                      {notification.count > 1 && (
                        <span className="tag !py-0">{notification.count} updates</span>
                      )}
                    </span>
                  </span>
                  {!notification.isRead && <span className="tag">New</span>}
                </span>
              );

              return (
                <li key={notification._id}>
                  {notification.link ? (
                    <Link
                      to={notification.link}
                      onClick={() => onMarkOne(notification)}
                      className="card block p-4 hover:border-line-hover hover:bg-subtle"
                    >
                      {body}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onMarkOne(notification)}
                      className="card block w-full p-4 text-left hover:border-line-hover hover:bg-subtle"
                    >
                      {body}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {pagination && <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />}
        </>
      )}
    </div>
  );
};

export default NotificationsPage;
