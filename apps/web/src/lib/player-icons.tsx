const ICON_CLASS = 'size-5 shrink-0'

export function PlayIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className={ICON_CLASS}>
      <path d="M7 4.5v15l12.5-7.5z" />
    </svg>
  )
}

export function PauseIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className={ICON_CLASS}>
      <path d="M6 4.5h4.25v15H6zM13.75 4.5H18v15h-4.25z" />
    </svg>
  )
}

export function RestartIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={ICON_CLASS}>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" strokeLinecap="square" />
      <path d="M4.5 3.5v4.5H9" strokeLinecap="square" />
    </svg>
  )
}

export function TrailIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={ICON_CLASS}>
      <path d="M3 18c4-1 6-4 8-8s4-5 6-5" strokeDasharray="2.5 2.5" />
      <circle cx="19" cy="5" r="2.25" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function LinkIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={ICON_CLASS}>
      <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" strokeLinecap="round" />
      <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" strokeLinecap="round" />
    </svg>
  )
}
