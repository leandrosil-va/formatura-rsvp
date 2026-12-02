import { motion } from 'framer-motion'
import { GraduationCap } from 'lucide-react'

export default function Loader({ label = 'Carregando' }) {
  return (
    <div className="fixed inset-0 grid place-items-center bg-bg">
      <div className="flex flex-col items-center gap-4">
        <motion.div
          animate={{ y: [0, -14, 0], rotate: [0, -8, 8, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          className="text-primary"
        >
          <GraduationCap size={56} strokeWidth={1.4} />
        </motion.div>
        <motion.div
          className="h-0.5 w-32 origin-left rounded bg-primary"
          animate={{ scaleX: [0, 1, 0], originX: [0, 0, 1] }}
          transition={{ duration: 1.6, repeat: Infinity }}
        />
        <span className="text-xs uppercase tracking-[0.3em] text-ink/50">{label}</span>
      </div>
    </div>
  )
}
