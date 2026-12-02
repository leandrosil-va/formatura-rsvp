import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

/** Carrossel arrastável de polaroids + lightbox */
export default function Gallery({ items }) {
  const track = useRef(null)
  const [width, setWidth] = useState(0)
  const [open, setOpen] = useState(null)

  useEffect(() => {
    const calc = () => track.current && setWidth(Math.max(0, track.current.scrollWidth - track.current.offsetWidth))
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [items])

  useEffect(() => {
    if (open === null) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % items.length)
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + items.length) % items.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, items.length])

  return (
    <>
      <div ref={track} className="overflow-hidden px-6 py-8">
        <motion.div drag="x" dragConstraints={{ left: -width, right: 0 }} dragElastic={0.08} className="flex w-max cursor-grab gap-8 active:cursor-grabbing">
          {items.map((g, i) => (
            <motion.figure
              key={g.url}
              initial={{ opacity: 0, y: 50, rotate: 0 }}
              whileInView={{ opacity: 1, y: 0, rotate: i % 2 ? 2.5 : -2.5 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: Math.min(i, 6) * 0.08 }}
              whileHover={{ rotate: 0, scale: 1.04, zIndex: 2 }}
              onTap={() => setOpen(i)}
              className="w-60 shrink-0 bg-surface p-3 pb-4 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.35)] sm:w-72"
            >
              <motion.img layoutId={`photo-${g.url}`} src={g.url} alt={g.caption} draggable={false} className="aspect-[4/5] w-full object-cover" />
              <figcaption className="mt-3 min-h-6 text-center font-script text-2xl leading-none text-primary">{g.caption}</figcaption>
            </motion.figure>
          ))}
        </motion.div>
      </div>

      <AnimatePresence>
        {open !== null && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)} className="fixed inset-0 z-[60] grid place-items-center bg-[color-mix(in_srgb,var(--text)_85%,transparent)] p-4 backdrop-blur-sm">
            <motion.figure onClick={(e) => e.stopPropagation()} className="relative max-h-full max-w-4xl bg-surface p-3 pb-5">
              <motion.img layoutId={`photo-${items[open].url}`} src={items[open].url} alt="" className="max-h-[78vh] w-auto object-contain" />
              {items[open].caption && <figcaption className="mt-3 text-center font-script text-3xl text-primary">{items[open].caption}</figcaption>}
              <button onClick={() => setOpen(null)} className="absolute -right-3 -top-3 grid h-10 w-10 place-items-center rounded-full bg-primary text-surface">
                <X size={18} />
              </button>
              {items.length > 1 && (
                <>
                  <button onClick={() => setOpen((open - 1 + items.length) % items.length)} className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-primary">
                    <ChevronLeft />
                  </button>
                  <button onClick={() => setOpen((open + 1) % items.length)} className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-primary">
                    <ChevronRight />
                  </button>
                </>
              )}
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
