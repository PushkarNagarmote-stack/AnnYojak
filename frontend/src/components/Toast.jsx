import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

const TONE_META = {
  success: {
    wrapper: "border-forest-700/25 bg-surface text-ink",
    icon: CheckCircle2,
    iconClass: "text-leaf-600",
  },
  info: {
    wrapper: "border-amber-600/25 bg-surface text-ink",
    icon: Info,
    iconClass: "text-urgency-amber",
  },
  error: {
    wrapper: "border-red-300 bg-red-50 text-red-950",
    icon: AlertCircle,
    iconClass: "text-urgency-red",
  },
};

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts?.length) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-20 right-4 z-50 flex w-full max-w-sm flex-col gap-2 sm:bottom-5 sm:right-5"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const meta = TONE_META[toast.tone] || TONE_META.success;
        const Icon = meta.icon;

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${meta.wrapper}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${meta.iconClass}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              {toast.title && <p className="text-sm font-semibold">{toast.title}</p>}
              {toast.message && <p className="mt-0.5 text-xs leading-5 opacity-85">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-md p-1 opacity-60 transition-opacity hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
