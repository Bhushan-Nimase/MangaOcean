import { getMangaType } from '../../lib/format.js'

export default function TypeBadge({ type, genres = [], isAdult = false, className = '' }) {
  const resolvedType = type || getMangaType(genres)

  let badgeStyle = 'bg-[#171921] text-[#F2EDE4] border-[#000000]'
  if (resolvedType === 'MANHWA') {
    badgeStyle = 'bg-[#171921] text-[#E8B44A] border-[#000000]'
  } else if (resolvedType === 'MANHUA') {
    badgeStyle = 'bg-[#171921] text-[#3FB27F] border-[#000000]'
  } else {
    badgeStyle = 'bg-[#E8452C] text-[#F2EDE4] border-[#000000]'
  }

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className={`type-badge ${badgeStyle}`}>
        {resolvedType}
      </span>
      {isAdult && (
        <span className="type-badge bg-[#B3261E] text-[#F2EDE4] border-[#000000]">
          18+
        </span>
      )}
    </div>
  )
}

