import { AlertCircle, RefreshCw } from "lucide-react";

export function ErrorPanel({ title = "Something went wrong", message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50/80 p-5 sm:flex-row sm:items-start sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-urgency-red" aria-hidden="true" />
        <div>
          <h3 className="text-sm font-semibold text-red-950">{title}</h3>
          {message && <p className="mt-1 text-sm text-red-900/85">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary shrink-0 border-red-200 bg-white text-red-900 hover:bg-red-100">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
