export default function SkeletonCard({ count = 1 }) {
  const items = Array.from({ length: count }, (_, i) => i)

  return (
    <>
      {items.map((key) => (
        <div
          key={key}
          className="flex flex-col border-2 border-[var(--border)] bg-[var(--surface)] shadow-[2px_2px_0_var(--border)] overflow-hidden"
        >
          {/* Cover ratio 2:3 */}
          <div className="relative aspect-[2/3] w-full print-skeleton" />

          {/* Metadata placeholder */}
          <div className="p-3 flex flex-col gap-2">
            <div className="h-4 w-3/4 print-skeleton" />
            <div className="flex items-center justify-between gap-2 mt-1">
              <div className="h-3 w-1/3 print-skeleton" />
              <div className="h-3 w-1/4 print-skeleton" />
            </div>
          </div>
        </div>
      ))}
    </>
  )
}

