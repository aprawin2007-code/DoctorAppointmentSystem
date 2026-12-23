import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const STYLE_MAP = {
  success: {
    border: 'border-l-4 border-l-emerald-500',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
  },
  error: {
    border: 'border-l-4 border-l-rose-500',
    icon: AlertCircle,
    iconColor: 'text-rose-600',
  },
  info: {
    border: 'border-l-4 border-l-sky-500',
    icon: Info,
    iconColor: 'text-sky-600',
  },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full px-4 sm:px-0">
      {toasts.map((toast) => {
        const cfg = STYLE_MAP[toast.type] || STYLE_MAP.info;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className={`animate-fade-up flex items-start gap-3 bg-white rounded-xl p-4 shadow-elevated ring-1 ring-slate-200/80 ${cfg.border}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
            <p className="text-sm font-medium text-slate-800 flex-1">{toast.message}</p>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
