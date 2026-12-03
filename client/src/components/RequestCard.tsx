import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { TeamRequest } from '../types';
import Avatar from './Avatar';

interface RequestCardProps {
  request: TeamRequest;
  onRespond?: (requestId: string, action: 'accept' | 'reject') => Promise<void>;
}

const RequestCard: React.FC<RequestCardProps> = ({ request, onRespond }) => {
  const [pending, setPending] = useState<'accept' | 'reject' | null>(null);

  const respond = async (action: 'accept' | 'reject') => {
    if (!onRespond) return;
    setPending(action);
    try {
      await onRespond(request._id, action);
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        {request.sender && <Avatar user={request.sender} size={36} />}
        <div className="min-w-0 flex-1">
          <p className="text-sm text-fg">
            <Link to={`/profile/${request.sender?._id}`} className="font-medium hover:text-accent-text">
              {request.sender?.name || 'A student'}
            </Link>{' '}
            wants to join{' '}
            <Link to={`/teams/${request.team?._id}`} className="font-medium hover:text-accent-text">
              {request.team?.teamName || 'your team'}
            </Link>
            .
          </p>
          {request.message && <p className="mt-1 text-sm text-muted">“{request.message}”</p>}
        </div>
      </div>

      {onRespond && request.status === 'pending' && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => respond('accept')}
            disabled={pending !== null}
            className="btn btn-primary !h-8 !px-3 !text-xs"
          >
            {pending === 'accept' ? 'Accepting…' : 'Accept'}
          </button>
          <button
            type="button"
            onClick={() => respond('reject')}
            disabled={pending !== null}
            className="btn btn-secondary !h-8 !px-3 !text-xs"
          >
            {pending === 'reject' ? 'Declining…' : 'Decline'}
          </button>
        </div>
      )}

      {request.status !== 'pending' && (
        <p className="mt-3 font-mono text-xs capitalize text-muted">{request.status}</p>
      )}
    </div>
  );
};

export default RequestCard;
