export default function SpineChip({ status, className = '' }) {
  const norm = String(status || '').toLowerCase()

  let colorClasses = 'bg-[#1E2230] text-[#F2EDE4] border-[#000000]'
  let dotColor = 'bg-[#3FB27F]'
  let label = status || 'Ongoing'

  if (norm === 'ongoing' || norm === '0') {
    colorClasses = 'bg-[#171921] text-[#3FB27F] border-[#000000]'
    dotColor = 'bg-[#3FB27F]'
    label = 'ONGOING'
  } else if (norm === 'completed' || norm === '1') {
    colorClasses = 'bg-[#171921] text-[#F2EDE4] border-[#000000]'
    dotColor = 'bg-[#F2EDE4]'
    label = 'COMPLETED'
  } else if (norm === 'hiatus' || norm === '2') {
    colorClasses = 'bg-[#171921] text-[#E8B44A] border-[#000000]'
    dotColor = 'bg-[#E8B44A]'
    label = 'HIATUS'
  } else if (norm === 'cancelled' || norm === '3') {
    colorClasses = 'bg-[#171921] text-[#E8452C] border-[#000000]'
    dotColor = 'bg-[#E8452C]'
    label = 'CANCELLED'
  }

  return (
    <span
      className={`spine-chip ${colorClasses} ${className}`}
      title={`Status: ${label}`}
    >
      <span className={`w-1.5 h-1.5 rounded-none shrink-0 ${dotColor}`} />
      <span>{label}</span>
    </span>
  )
}

