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
          ? 'border-[#E8452C]'
          : isSuccess
            ? 'border-[#3FB27F]'
            : isWarning
              ? 'border-[#E8B44A]'
              : 'border-[#1E2230]'

        const accentBar = isError
          ? 'bg-[#E8452C]'
          : isSuccess
            ? 'bg-[#3FB27F]'
            : isWarning
              ? 'bg-[#E8B44A]'
              : 'bg-[#F2EDE4]'

        return (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 p-3 bg-[#171921] text-[#F2EDE4] border-2 ${borderColor} shadow-[4px_4px_0_#000] font-sans text-sm animate-in fade-in slide-in-from-bottom-2 duration-150`}
          >
            <span className={`w-1.5 self-stretch shrink-0 ${accentBar}`} />
            <div className="flex-1 min-w-0">
              <div className="font-mono text-[10px] uppercase font-bold tracking-wider text-[#8A8F9C] mb-0.5">
                {item.type}
              </div>
              <p className="text-xs sm:text-sm font-medium leading-snug break-words">
                {item.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              className="shrink-0 text-[#8A8F9C] hover:text-[#F2EDE4] text-xs font-mono px-1 py-0.5 border border-transparent hover:border-[#8A8F9C]"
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

