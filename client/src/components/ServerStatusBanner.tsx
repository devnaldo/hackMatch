import React, { useEffect, useRef } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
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
        // keep waiting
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
      className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-3 border-b border-edge bg-panel-2 px-4 py-2 text-xs text-fg"
    >
      <WifiOff size={14} className="text-primary" />
      <span>Server is waking up — this page will reload automatically.</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-1 rounded border border-edge px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-primary hover:bg-panel"
      >
        <RefreshCw size={11} /> Reload now
      </button>
    </div>
  );
};

export default ServerStatusBanner;
