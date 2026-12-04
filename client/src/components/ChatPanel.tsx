import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import api from '../api';
import { connectSocket, getSocket } from '../lib/socket';
import { ChatMessage } from '../types';
import Avatar from './Avatar';
import { formatClock } from '../utils/format';

interface ChatPanelProps {
  teamId: string;
}

const MAX_LENGTH = 1000;

interface AckResponse {
  ok: boolean;
  code?: string;
  error?: string;
}

const ChatPanel: React.FC<ChatPanelProps> = ({ teamId }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [connected, setConnected] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const listRef = useRef<HTMLDivElement>(null);
  const shouldStickToBottom = useRef(true);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const node = listRef.current;
    if (!node) return;
    node.scrollTo?.({ top: node.scrollHeight, behavior });
  }, []);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/teams/${teamId}/messages`, { params: { limit: 50 } });
      setMessages(response.data.data.messages);
      setHasMore(Boolean(response.data.data.hasMore));
      shouldStickToBottom.current = true;
    } catch (loadError) {
      const status = (loadError as { response?: { status?: number } }).response?.status;
      setError(status === 403 ? 'Only team members can read this chat.' : 'Could not load this chat.');
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (!loading && shouldStickToBottom.current) {
      scrollToBottom();
    }
  }, [messages, loading, scrollToBottom]);

  useEffect(() => {
    let active = true;
    let attached: Socket | null = null;

    const emitJoin = (socket: Socket) => {
      setConnected(true);
      socket.emit('chat:join', { teamId });
    };

    const onConnect = () => {
      if (attached) emitJoin(attached);
    };
    const onDisconnect = () => setConnected(false);

    const onNew = (payload: { teamId: string; message: ChatMessage }) => {
      if (payload.teamId !== teamId) return;
      setMessages((current) =>
        current.some((message) => message._id === payload.message._id)
          ? current
          : [...current, payload.message]
      );
    };

    const onError = (payload: { error?: string }) => {
      setError(payload.error || 'Could not send that message.');
    };

    const onRemoved = (payload: { teamId: string; reason?: string }) => {
      if (payload.teamId !== teamId) return;
      setError(payload.reason || 'This chat is no longer available.');
      setConnected(false);
    };

    connectSocket().then((socket) => {
      if (!active) return;
      if (!socket) {
        setSocketReady(false);
        return;
      }
      attached = socket;
      setSocketReady(true);

      socket.on('connect', onConnect);
      socket.on('disconnect', onDisconnect);
      socket.on('chat:new', onNew);
      socket.on('chat:error', onError);
      socket.on('chat:removed', onRemoved);

      if (socket.connected) {
        emitJoin(socket);
      } else {
        socket.connect();
      }
    });

    return () => {
      active = false;
      const socket = attached || getSocket();
      if (socket) {
        socket.emit('chat:leave', { teamId });
        socket.off('connect', onConnect);
        socket.off('disconnect', onDisconnect);
        socket.off('chat:new', onNew);
        socket.off('chat:error', onError);
        socket.off('chat:removed', onRemoved);
      }
    };
  }, [teamId]);

  const onScroll = () => {
    const node = listRef.current;
    if (!node) return;
    shouldStickToBottom.current = node.scrollHeight - node.scrollTop - node.clientHeight < 80;

    if (node.scrollTop > 40 || !hasMore || loadingOlder || messages.length === 0) return;

    const previousHeight = node.scrollHeight;
    setLoadingOlder(true);
    api
      .get(`/teams/${teamId}/messages`, { params: { limit: 50, before: messages[0]._id } })
      .then((response) => {
        const older = response.data.data.messages as ChatMessage[];
        setHasMore(Boolean(response.data.data.hasMore));
        setMessages((current) => {
          const seen = new Set(current.map((message) => message._id));
          return [...older.filter((message) => !seen.has(message._id)), ...current];
        });
        requestAnimationFrame(() => {
          if (listRef.current) {
            listRef.current.scrollTop = listRef.current.scrollHeight - previousHeight;
          }
        });
      })
      .catch(() => setNotice('Could not load older messages.'))
      .finally(() => setLoadingOlder(false));
  };

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content) {
      setError('Message cannot be empty.');
      return;
    }
    if (content.length > MAX_LENGTH) {
      setError(`Messages can be up to ${MAX_LENGTH} characters.`);
      return;
    }

    const socket = getSocket();
    if (!socket || !connected) {
      setError('You are offline. Reconnect before sending a message.');
      return;
    }

    setSending(true);
    setError('');
    socket.emit('chat:message', { teamId, content }, (response: AckResponse) => {
      setSending(false);
      if (!response?.ok) {
        setError(response?.error || 'Could not send that message.');
        return;
      }
      setDraft('');
      shouldStickToBottom.current = true;
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs text-muted">
        <p role="status" aria-live="polite">
          {!socketReady
            ? 'Connecting to chat…'
            : connected
              ? 'Live chat'
              : 'Offline, retrying…'}
        </p>
        <span className={`inline-flex items-center gap-1.5 ${connected ? 'text-success' : 'text-warning'}`}>
          <span className={`h-2 w-2 rounded-full ${connected ? 'bg-success' : 'bg-warning'}`} aria-hidden="true" />
          {connected ? 'Online' : 'Offline'}
        </span>
      </div>

      <div
        ref={listRef}
        onScroll={onScroll}
        className="h-80 space-y-3 overflow-y-auto rounded-lg border border-line bg-app p-3 sm:h-96"
        role="log"
        aria-label="Team chat messages"
        aria-live="polite"
      >
        {loading ? (
          <div className="space-y-3">
            <div className="skeleton h-10 w-2/3" />
            <div className="skeleton ml-auto h-10 w-1/2" />
            <div className="skeleton h-10 w-3/5" />
          </div>
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            No messages yet. Say hello to your team.
          </p>
        ) : (
          <>
            {loadingOlder && <p className="text-center text-xs text-muted">Loading older messages…</p>}
            {messages.map((message) => {
              const sender = message.sender;
              return (
                <div key={message._id} className="flex items-start gap-2">
                  {sender ? (
                    <Avatar user={sender} size={28} />
                  ) : (
                    <span className="h-7 w-7 shrink-0 rounded-full bg-subtle" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-medium text-fg">{sender?.name || 'Former member'}</span>
                      <span className="font-mono text-[11px] text-muted">{formatClock(message.createdAt)}</span>
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-muted">{message.content}</p>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-danger bg-danger-soft p-2 text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-muted">
          {notice}
        </p>
      )}

      <form onSubmit={send} className="space-y-2">
        <label htmlFor="chat-message" className="sr-only">
          Message your team
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="chat-message"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (error) setError('');
            }}
            maxLength={MAX_LENGTH}
            rows={1}
            className="input min-h-11 flex-1 resize-none py-2"
            placeholder={connected ? 'Write a message…' : 'Reconnecting…'}
            disabled={!socketReady}
          />
          <button type="submit" disabled={sending || !socketReady || !draft.trim()} className="btn btn-primary">
            {sending ? 'Sending…' : 'Send'}
          </button>
        </div>
        <div className="flex items-center justify-between text-xs text-muted">
          <span>Plain text only. Be kind.</span>
          <span className={draft.length > MAX_LENGTH - 100 ? 'text-warning' : ''}>
            {draft.length}/{MAX_LENGTH}
          </span>
        </div>
      </form>
    </div>
  );
};

export default ChatPanel;
