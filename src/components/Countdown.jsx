import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'

const diff = (target) => {
  const ms = Math.max(0, new Date(target).getTime() - Date.now())
  return {
    dias: Math.floor(ms / 864e5),
    horas: Math.floor((ms / 36e5) % 24),
    min: Math.floor((ms / 6e4) % 60),
    seg: Math.floor((ms / 1e3) % 60),
    done: ms === 0,
  }
}

function Digit({ value, label }) {
  const v = String(value).padStart(2, '0')
  return (
    <div className="flex w-[4.3rem] flex-col items-center rounded-md border border-accent/40 bg-bg/60 py-3 sm:w-20">
      <div className="relative h-10 overflow-hidden sm:h-12">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={v}
            initial={{ y: '100%', opacity: 0, filter: 'blur(6px)' }}
            animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
            exit={{ y: '-100%', opacity: 0, filter: 'blur(6px)' }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="block font-caps text-3xl font-semibold tabular-nums text-primary sm:text-4xl"
          >
            {v}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-1 font-caps text-[0.6rem] tracking-[0.25em] text-accent">{label}</span>
    </div>
  )
}

export default function Countdown({ target, label }) {
  const [t, setT] = useState(() => diff(target))
  useEffect(() => {
    const id = setInterval(() => setT(diff(target)), 1000)
    return () => clearInterval(id)
  }, [target])

  if (t.done) return <p className="font-display text-2xl italic text-accent">Chegou o grande dia! 🎓</p>

  return (
    <div className="flex flex-col items-center gap-3">
      {label && <span className="text-xs uppercase tracking-[0.25em] text-ink/55">{label}</span>}
      <div className="flex gap-2 sm:gap-3">
        <Digit value={t.dias} label="dias" />
        <Digit value={t.horas} label="horas" />
        <Digit value={t.min} label="min" />
        <Digit value={t.seg} label="seg" />
      </div>
    </div>
  )
}
