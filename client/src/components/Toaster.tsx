import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToastStore } from '../store/toastStore';

const icons = {
  success: <CheckCircle2 size={15} className="text-primary" />,
  error: <AlertCircle size={15} className="text-dusty-rose" />,
  info: <Info size={15} className="text-secondary" />,
};

const Toaster: React.FC = () => {
  const { toasts, dismiss } = useToastStore();

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[110] flex w-full max-w-xs flex-col gap-2" aria-live="polite">
      {toasts.map((item) => (
        <div key={item.id} className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-edge bg-panel-2 p-3 shadow-lg">
          <span className="mt-0.5 shrink-0">{icons[item.type]}</span>
          <p className="flex-1 text-xs text-fg">{item.message}</p>
          <button type="button" onClick={() => dismiss(item.id)} aria-label="Dismiss" className="text-muted hover:text-fg">
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
};

export default Toaster;
