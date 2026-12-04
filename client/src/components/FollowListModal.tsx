import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import api from '../api';
import { ApiResponse, Pagination as PaginationInfo, User } from '../types';
import Avatar from './Avatar';
import Pagination from './Pagination';

interface FollowListModalProps {
  userId: string;
  kind: 'followers' | 'following';
  onClose: () => void;
}

const FollowListModal: React.FC<FollowListModalProps> = ({ userId, kind, onClose }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<ApiResponse<{ users: User[]; pagination: PaginationInfo }>>(
        `/users/${userId}/${kind}`,
        { params: { page, limit: 12 } }
      );
      setUsers(response.data.data.users);
      setPagination(response.data.data.pagination);
    } catch {
      setUsers([]);
      setError('Could not load this list.');
    } finally {
      setLoading(false);
    }
  }, [userId, kind, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const title = kind === 'followers' ? 'Followers' : 'Following';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="follow-list-title"
        className="card w-full max-w-md overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 id="follow-list-title" className="text-sm font-semibold text-fg">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="flex min-h-9 min-w-9 items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-fg"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {loading ? (
            <div className="space-y-2 p-2">
              {[0, 1, 2].map((index) => (
                <div key={index} className="skeleton h-11 w-full" />
              ))}
            </div>
          ) : error ? (
            <p role="alert" className="p-4 text-sm text-danger">
              {error}
            </p>
          ) : users.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">
              {kind === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {users.map((person) => (
                <li key={person._id}>
                  <Link
                    to={`/profile/${person._id}`}
                    onClick={onClose}
                    className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-subtle"
                  >
                    <Avatar user={person} size={34} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-fg">{person.name}</span>
                      <span className="block truncate text-xs text-muted">{person.college}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {pagination && pagination.pages > 1 && (
          <div className="border-t border-line px-3 py-2">
            <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
          </div>
        )}
      </div>
    </div>
  );
};

export default FollowListModal;
