import React from 'react';

interface SlotProgressProps {
  members: number;
  maxSize: number;
  showLabel?: boolean;
}

const SlotProgress: React.FC<SlotProgressProps> = ({ members, maxSize, showLabel = true }) => {
  const safeMax = Math.max(maxSize, 1);
  const percent = Math.min(100, Math.round((members / safeMax) * 100));
  const full = members >= safeMax;

  return (
    <div className="w-full">
      {showLabel && (
        <div className="mb-1 flex items-center justify-between">
          <span className="mono text-[11px] uppercase tracking-wider text-muted">Roster</span>
          <span className={`mono text-[11px] ${full ? 'text-peach' : 'text-primary'}`}>
            {members}/{maxSize} {full ? 'full' : 'open'}
          </span>
        </div>
      )}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-panel-2">
        <div
          className={`h-full rounded-full transition-all duration-500 ${full ? 'bg-peach' : 'bg-primary'}`}
          style={{ width: `${percent}%` }}
          role="progressbar"
          aria-valuenow={members}
          aria-valuemin={0}
          aria-valuemax={safeMax}
        />
      </div>
    </div>
  );
};

export default SlotProgress;
