import React, { useEffect, useState } from 'react';

interface CountdownProps {
  date: string;
  className?: string;
}

function formatRemaining(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (days > 0) return `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`;
  if (hours > 0) return `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  return `${String(minutes).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

const Countdown: React.FC<CountdownProps> = ({ date, className = '' }) => {
  const target = new Date(date).getTime();
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (Number.isNaN(target)) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [target]);

  if (Number.isNaN(target)) return null;

  const remaining = target - now;
  const label = remaining <= 0 ? 'Started' : formatRemaining(remaining);

  return (
    <span className={`mono text-xs ${remaining <= 0 ? 'text-muted' : 'text-primary'} ${className}`}>
      {label}
    </span>
  );
};

export default Countdown;
