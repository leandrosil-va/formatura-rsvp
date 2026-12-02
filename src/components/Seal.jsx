import { motion } from 'framer-motion'
import { useId } from 'react'

/** Contorno serrilhado de selo (n dentes) */
function scallopPath(cx, cy, rOuter, rInner, teeth) {
  const pts = []
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner
    const a = (Math.PI * i) / teeth - Math.PI / 2
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`)
  }
  return `M${pts.join('L')}Z`
}

/**
 * Selo/brasão dourado estilo diploma: borda serrilhada, texto circular girando,
 * monograma no centro e fitas opcionais.
 */
export default function Seal({ initials = 'AB', year = '', text = '', size = 150, ribbons = true, spin = true }) {
  const id = useId().replace(/:/g, '')
  const ring = `${text ? `${text} · ` : ''}TURMA ${year} · `.toUpperCase()
  const ringText = ring.repeat(Math.max(1, Math.ceil(60 / ring.length)))

  return (
    <div className="relative" style={{ width: size, height: size * (ribbons ? 1.22 : 1) }}>
      {ribbons && (
        <svg viewBox="0 0 200 120" className="absolute left-1/2 -translate-x-1/2" style={{ top: size * 0.62, width: size * 0.72 }}>
          <defs>
            <linearGradient id={`rb${id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--primary)" />
              <stop offset="1" stopColor="color-mix(in srgb, var(--primary) 70%, black)" />
            </linearGradient>
          </defs>
          <path d="M60 0 L30 115 L52 98 L68 120 L95 10Z" fill={`url(#rb${id})`} />
          <path d="M140 0 L170 115 L148 98 L132 120 L105 10Z" fill={`url(#rb${id})`} />
        </svg>
      )}
      <svg viewBox="0 0 200 200" width={size} height={size} className="relative drop-shadow-[0_10px_18px_rgba(0,0,0,0.18)]">
        <defs>
          <radialGradient id={`g${id}`} cx="35%" cy="30%" r="80%">
            <stop offset="0" stopColor="color-mix(in srgb, var(--accent) 35%, white)" />
            <stop offset="0.45" stopColor="var(--accent)" />
            <stop offset="1" stopColor="color-mix(in srgb, var(--accent) 60%, black)" />
          </radialGradient>
          <linearGradient id={`s${id}`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="color-mix(in srgb, var(--accent) 60%, black)" />
            <stop offset="0.5" stopColor="color-mix(in srgb, var(--accent) 30%, white)" />
            <stop offset="1" stopColor="color-mix(in srgb, var(--accent) 60%, black)" />
          </linearGradient>
          <path id={`c${id}`} d="M100,100 m-66,0 a66,66 0 1,1 132,0 a66,66 0 1,1 -132,0" />
        </defs>
        <path d={scallopPath(100, 100, 98, 90, 36)} fill={`url(#g${id})`} />
        <circle cx="100" cy="100" r="82" fill="none" stroke={`url(#s${id})`} strokeWidth="2" />
        <circle cx="100" cy="100" r="52" fill="none" stroke={`url(#s${id})`} strokeWidth="1.5" />
        <circle cx="100" cy="100" r="48" fill="color-mix(in srgb, var(--accent) 85%, black)" opacity="0.25" />
        <motion.g
          style={{ transformOrigin: '100px 100px' }}
          animate={spin ? { rotate: 360 } : undefined}
          transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
        >
          <text fontFamily="Cinzel, serif" fontSize="11.5" fontWeight="600" letterSpacing="2.2" fill="color-mix(in srgb, var(--accent) 35%, black)">
            <textPath href={`#c${id}`} textLength="410" lengthAdjust="spacing">
              {ringText.slice(0, 60)}
            </textPath>
          </text>
        </motion.g>
        {/* Louros */}
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(100 100) scale(${side} 1)`} fill="color-mix(in srgb, var(--accent) 40%, black)" opacity="0.55">
            {[0, 1, 2, 3, 4].map((i) => (
              <ellipse key={i} cx={-38 + i * 1.5} cy={22 - i * 11} rx="3" ry="7" transform={`rotate(${-35 + i * 14} ${-38 + i * 1.5} ${22 - i * 11})`} />
            ))}
          </g>
        ))}
        <text x="100" y="108" textAnchor="middle" fontFamily="Cinzel, serif" fontWeight="700" fontSize={initials.length > 2 ? 26 : 34} fill="color-mix(in srgb, var(--accent) 25%, white)" stroke="color-mix(in srgb, var(--accent) 50%, black)" strokeWidth="0.6">
          {initials}
        </text>
        <text x="100" y="128" textAnchor="middle" fontFamily="Cinzel, serif" fontSize="10" letterSpacing="2" fill="color-mix(in srgb, var(--accent) 30%, black)">
          {year}
        </text>
      </svg>
    </div>
  )
}
