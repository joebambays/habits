import React, { useEffect } from 'react';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'warning' | 'info' | 'damage';
}

interface ToastProps {
  toasts: ToastMessage[];
  onRemoveToast: (id: string) => void;
}

export default function Toast({ toasts, onRemoveToast }: ToastProps) {
  return (
    <div className="absolute top-44 left-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem 
          key={toast.id} 
          toast={toast} 
          onClose={() => onRemoveToast(toast.id)} 
        />
      ))}
    </div>
  );
}

function ToastItem({ toast, onClose, key }: { toast: ToastMessage; onClose: () => void; key?: string }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 3500);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgStyles = {
    success: 'bg-green-950/95 border-[#D4AF37] text-green-200 shadow-[0_0_15px_rgba(34,197,94,0.3)]',
    damage: 'bg-red-950/95 border-[#ba1a1a] text-red-200 shadow-[0_0_15px_rgba(186,26,26,0.3)]',
    warning: 'bg-amber-950/95 border-amber-500 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.3)]',
    info: 'bg-[#002366]/95 border-[#D4AF37] text-sky-200 shadow-[0_0_15px_rgba(212,175,55,0.3)]'
  }[toast.type];

  const iconName = {
    success: 'stars',
    damage: 'skull',
    warning: 'warning',
    info: 'auto_awesome'
  }[toast.type];

  return (
    <div 
      className={`pointer-events-auto flex items-center justify-between gap-3 p-3 border-2 rounded-lg ${bgStyles} transition-all duration-300 transform translate-y-0 scale-100 font-sans text-xs font-bold`}
      role="alert"
    >
      <div className="flex items-center gap-2">
        <span 
          className="material-symbols-outlined text-sm shrink-0" 
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          {iconName}
        </span>
        <p className="leading-snug">{toast.text}</p>
      </div>
      <button 
        onClick={onClose}
        className="text-white/60 hover:text-white cursor-pointer w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/10 active:scale-90"
        aria-label="Dismiss Alert"
      >
        <span className="material-symbols-outlined text-sm">close</span>
      </button>
    </div>
  );
}
