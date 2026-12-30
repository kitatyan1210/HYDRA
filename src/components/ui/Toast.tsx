import React from 'react';

export interface Toast {
  id: string;
  message: string;
  tone: 'cyan' | 'gold' | 'red' | 'green';
}

export interface ToastContextType {
  toasts: Toast[];
  addToast: (message: string, tone?: Toast['tone']) => void;
  removeToast: (id: string) => void;
}

export const ToastContext = React.createContext<ToastContextType>({
  toasts: [],
  addToast: () => {},
  removeToast: () => {},
});

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const addToast = (message: string, tone: Toast['tone'] = 'cyan') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-center gap-3 px-4 py-3 min-w-[280px] border rounded-[4px] bg-surface shadow-lg pointer-events-auto transition-all duration-300 border-tone`}
            style={{
              borderColor:
                toast.tone === 'cyan'
                  ? 'rgba(82,216,255,0.45)'
                  : toast.tone === 'gold'
                  ? 'rgba(255,184,77,0.55)'
                  : toast.tone === 'red'
                  ? 'rgba(255,100,124,0.55)'
                  : 'rgba(87,230,173,0.45)',
            }}
          >
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 border text-[10px] font-bold`}
              style={{
                borderColor:
                  toast.tone === 'cyan'
                    ? 'var(--cyan)'
                    : toast.tone === 'gold'
                    ? 'var(--gold)'
                    : toast.tone === 'red'
                    ? 'var(--red)'
                    : 'var(--green)',
                color:
                  toast.tone === 'cyan'
                    ? 'var(--cyan)'
                    : toast.tone === 'gold'
                    ? 'var(--gold)'
                    : toast.tone === 'red'
                    ? 'var(--red)'
                    : 'var(--green)',
              }}
            >
              ✓
            </div>
            <div className="flex-1 min-w-0">
              <strong className="text-[10px] font-heading block">{toast.message}</strong>
              <small className="text-[8px] text-muted font-heading tracking-wider uppercase">
                H.Y.D.R.A / LOCAL
              </small>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
