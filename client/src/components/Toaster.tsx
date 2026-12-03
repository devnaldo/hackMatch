import React from 'react';
import { X } from 'lucide-react';
import { useToastStore } from '../store/toastStore';

const Toaster: React.FC = () => {
  const { toasts, dismiss } = useToastStore();

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[110] flex w-full max-w-sm flex-col gap-2" aria-live="polite">
      {toasts.map((item) => (
        <div
          key={item.id}
          className={`card pointer-events-auto flex items-start gap-3 p-3 ${
            item.type === 'error' ? 'border-danger' : ''
          }`}
        >
          <p className={`flex-1 text-sm ${item.type === 'error' ? 'text-danger' : 'text-fg'}`}>{item.message}</p>
          <button type="button" onClick={() => dismiss(item.id)} aria-label="Dismiss" className="text-muted hover:text-fg">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};

export default Toaster;
