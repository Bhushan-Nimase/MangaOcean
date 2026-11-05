// Small stroke icons (24x24). They inherit the surrounding text colour.
const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

const icon = (paths, extra) =>
  function Icon({ filled, ...p }) {
    return (
      <svg {...base} {...extra} {...p} fill={extra?.fill ?? (filled ? 'currentColor' : 'none')}>
        {paths}
      </svg>
    )
  }

export const SunIcon = icon(
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </>,
)
export const MoonIcon = icon(<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />)
export const HeartIcon = icon(<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />)
export const BookmarkIcon = icon(<path d="M6 3h12v18l-6-4-6 4z" />)
export const FilterIcon = icon(<path d="M3 5h18M6 12h12M10 19h4" />)
export const SearchIcon = icon(
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </>,
)
export const LockIcon = icon(
  <>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>,
)
export const CheckIcon = icon(<path d="M5 12.5l4.5 4.5L19 7.5" />)
export const CloseIcon = icon(<path d="M6 6l12 12M18 6L6 18" />)
export const PlayIcon = icon(<path d="M7 4.5v15l12-7.5z" />, { stroke: 'none', fill: 'currentColor' })
export const ChevronIcon = ({ dir = 'right', ...p }) => (
  <svg {...base} {...p}>
    <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : dir === 'down' ? 'M5 9l7 7 7-7' : 'M9 5l7 7-7 7'} />
  </svg>
)
export const ClockIcon = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </>,
)
export const SortIcon = icon(<path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" />)
export const HomeIcon = icon(<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />)
export const GridIcon = icon(
  <>
    <rect x="4" y="4" width="7" height="7" rx="1" />
    <rect x="13" y="4" width="7" height="7" rx="1" />
    <rect x="4" y="13" width="7" height="7" rx="1" />
    <rect x="13" y="13" width="7" height="7" rx="1" />
  </>,
)
export const LibraryIcon = icon(<path d="M5 4h4v16H5zM11 4h4v16h-4zM17.5 5.5l3 .8-3.6 13.7-3-.8z" />)
export const UserIcon = icon(
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6" />
  </>,
)
export const FullscreenIcon = icon(<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />)
export const ExitFullscreenIcon = icon(<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />)
export const WidthIcon = icon(<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" />)
export const RowsIcon = icon(<path d="M5 4h14v6H5zM5 14h14v6H5z" />)
export const PageIcon = icon(<path d="M7 3h10v18H7z" />)
