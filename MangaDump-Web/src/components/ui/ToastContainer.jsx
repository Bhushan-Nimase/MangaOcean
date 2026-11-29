import { useToasts } from '../../lib/ToastContext.jsx'

export default function ToastContainer() {
  const { toasts, removeToast } = useToasts()

  if (!toasts || toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((item) => {
        const isError = item.type === 'error'
        const isSuccess = item.type === 'success'
        const isWarning = item.type === 'warning'

        const borderColor = isError
          ? 'border-[var(--accent)]'
          : isSuccess
            ? 'border-[var(--accent)]'
            : isWarning
              ? 'border-[var(--border)]'
              : 'border-[var(--border)]'

        const accentBar = isError
          ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
          : isSuccess
            ? 'bg-[var(--surface)]'
            : isWarning
              ? 'bg-[var(--surface)]'
              : 'bg-[var(--text-primary)]'

        return (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 p-3 bg-[var(--surface)] text-[var(--text-primary)] border-2 ${borderColor} shadow-[2px_2px_0_var(--border)] font-sans text-sm animate-in fade-in slide-in-from-bottom-2 duration-150`}
          >
            <span className={`w-1.5 self-stretch shrink-0 ${accentBar}`} />
            <div className="flex-1 min-w-0">
              <div className="font-mono text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)] mb-0.5">
                {item.type}
              </div>
              <p className="text-xs sm:text-sm font-medium leading-snug break-words">
                {item.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              className="shrink-0 text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs font-mono px-1 py-0.5 border border-transparent hover:border-[var(--text-muted)]"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        )
      })}
    </div>
  )
}

