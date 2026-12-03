import React, { useEffect, useRef } from 'react';
import { RefreshCw } from 'lucide-react';
import { useServerStore } from '../store/serverStore';
import { API_BASE_URL } from '../api';

const ServerStatusBanner: React.FC = () => {
  const { waking, setWaking } = useServerStore();
  const reloadedRef = useRef(false);

  useEffect(() => {
    if (!waking) {
      reloadedRef.current = false;
      return;
    }

    let cancelled = false;
    const check = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/health`, { cache: 'no-store' });
        if (response.ok && !cancelled) {
          setWaking(false);
          if (!reloadedRef.current) {
            reloadedRef.current = true;
            window.location.reload();
          }
        }
      } catch {
        // Keep polling while the free instance boots.
      }
    };

    const timer = setInterval(check, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [waking, setWaking]);

  if (!waking) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-3 border-b border-line bg-subtle px-4 py-2 text-sm text-fg"
    >
      <span>Server is starting. This page will reload when it is ready.</span>
      <button type="button" onClick={() => window.location.reload()} className="btn btn-secondary !h-7 !px-2 !text-xs">
        <RefreshCw size={12} /> Reload
      </button>
    </div>
  );
};

export default ServerStatusBanner;
