/** Arabesco de canto para moldura de diploma */
export function Corner({ className = '', style }) {
  return (
    <svg viewBox="0 0 80 80" className={className} style={style} fill="none" stroke="var(--accent)" strokeWidth="1.2" strokeLinecap="round">
      <path d="M4 76 V20 Q4 4 20 4 H76" />
      <path d="M12 76 V26 Q12 12 26 12 H76" opacity=".6" />
      <path d="M22 40 Q22 22 40 22" opacity=".9" />
      <path d="M30 30 q8 -14 20 -6 q-10 2 -8 12 q-6 -10 -12 -6z" fill="var(--accent)" fillOpacity=".25" />
      <circle cx="20" cy="20" r="3" fill="var(--accent)" />
    </svg>
  )
}

/** Quatro cantos posicionados (use dentro de um container relative) */
export function DiplomaCorners({ size = 56, inset = 14 }) {
  const base = { position: 'absolute', width: size, height: size, pointerEvents: 'none' }
  return (
    <>
      <Corner style={{ ...base, top: inset, left: inset }} />
      <Corner style={{ ...base, top: inset, right: inset, transform: 'scaleX(-1)' }} />
      <Corner style={{ ...base, bottom: inset, left: inset, transform: 'scaleY(-1)' }} />
      <Corner style={{ ...base, bottom: inset, right: inset, transform: 'scale(-1,-1)' }} />
    </>
  )
}

/** Divisor ornamental com losango central */
export function Divider({ className = '' }) {
  return (
    <div className={`ornament ${className}`}>
      <svg width="34" height="12" viewBox="0 0 34 12" fill="var(--accent)">
        <path d="M17 0 L23 6 L17 12 L11 6Z" />
        <circle cx="4" cy="6" r="1.6" />
        <circle cx="30" cy="6" r="1.6" />
      </svg>
    </div>
  )
}
