import { motion, useScroll, useSpring } from 'framer-motion'
import { CalendarPlus, Clock, MapPin, Shirt } from 'lucide-react'
import { useRef } from 'react'
import EventIcon from './EventIcon'
import { cx, dayjs, downloadIcs, fmtTime, mapsUrl } from '../lib/utils'

/** Linha do tempo vertical; o filete dourado se desenha conforme a rolagem */
export default function Timeline({ events, honoree }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 60%'] })
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })

  return (
    <div ref={ref} className="relative mx-auto max-w-5xl">
      {/* trilho */}
      <div className="absolute bottom-0 left-7 top-0 w-px bg-accent/25 md:left-1/2" />
      <motion.div style={{ scaleY: progress }} className="gold-bg absolute bottom-0 left-7 top-0 w-[3px] -translate-x-px origin-top rounded md:left-1/2" />

      <ol className="space-y-14 md:space-y-20">
        {events.map((ev, i) => (
          <TimelineItem key={ev.id} ev={ev} index={i} honoree={honoree} right={i % 2 === 1} />
        ))}
      </ol>
    </div>
  )
}

function TimelineItem({ ev, index, honoree, right }) {
  const d = ev.date ? dayjs(ev.date) : null
  return (
    <li className="relative grid grid-cols-[3.5rem_1fr] gap-5 md:grid-cols-2 md:gap-16">
      {/* nó */}
      <motion.div
        initial={{ scale: 0, rotate: -90 }}
        whileInView={{ scale: 1, rotate: 0 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ type: 'spring', stiffness: 220, damping: 16 }}
        className="relative z-10 col-start-1 row-start-1 grid h-14 w-14 place-items-center rounded-full border-[3px] border-surface bg-primary text-surface shadow-[0_0_0_2px_var(--accent),0_10px_25px_-8px_var(--primary)] md:absolute md:left-1/2 md:top-6 md:-translate-x-1/2"
      >
        <EventIcon name={ev.icon} size={24} strokeWidth={1.6} />
      </motion.div>

      {/* data grande do lado oposto (desktop) */}
      <motion.div
        initial={{ opacity: 0, x: right ? 40 : -40 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className={cx('hidden flex-col justify-center md:flex', right ? 'md:col-start-1 md:row-start-1 md:items-end md:text-right' : 'md:col-start-2 md:row-start-1')}
      >
        {d ? (
          <>
            <span className="font-caps text-7xl font-semibold leading-none text-primary">{d.format('DD')}</span>
            <span className="font-caps text-lg tracking-[0.35em] text-accent">{d.format('MMMM').toUpperCase()}</span>
            <span className="mt-1 text-sm text-ink/55 first-letter:uppercase">{d.format('dddd · YYYY')}</span>
          </>
        ) : (
          <span className="font-caps text-xl tracking-[0.25em] text-ink/40">DATA A DEFINIR</span>
        )}
      </motion.div>

      {/* cartão */}
      <motion.article
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        whileHover={{ y: -4 }}
        className={cx('glass relative col-start-2 row-start-1 overflow-hidden rounded-2xl p-6 sm:p-7', right ? 'md:col-start-2' : 'md:col-start-1')}
      >
        <div className="gold-bg absolute inset-x-0 top-0 h-1" />
        <p className="font-caps text-xs tracking-[0.3em] text-accent">{String(index + 1).padStart(2, '0')} · ETAPA</p>
        <h3 className="mt-1 font-display text-3xl font-semibold text-primary sm:text-4xl">{ev.name}</h3>
        {d && <p className="mt-1 text-sm text-ink/60 first-letter:uppercase md:hidden">{d.format('dddd, D [de] MMMM [de] YYYY')}</p>}

        <ul className="mt-4 space-y-2.5 text-sm text-ink/80">
          {fmtTime(ev.date) && (
            <li className="flex items-center gap-2.5">
              <Clock size={16} className="text-accent" /> {fmtTime(ev.date)}
            </li>
          )}
          {(ev.venue || ev.address) && (
            <li className="flex items-start gap-2.5">
              <MapPin size={16} className="mt-0.5 shrink-0 text-accent" />
              <span>
                {ev.venue && <strong className="block font-semibold text-ink">{ev.venue}</strong>}
                {ev.address}
              </span>
            </li>
          )}
          {ev.dressCode && (
            <li className="flex items-center gap-2.5">
              <Shirt size={16} className="text-accent" /> Traje: {ev.dressCode}
            </li>
          )}
        </ul>
        {ev.notes && <p className="mt-3 text-sm leading-relaxed text-ink/60">{ev.notes}</p>}

        <div className="mt-5 flex flex-wrap gap-2">
          {(ev.venue || ev.address) && (
            <a href={mapsUrl(ev)} target="_blank" rel="noreferrer" className="btn btn-ghost px-4 py-2 text-sm">
              <MapPin size={15} /> Como chegar
            </a>
          )}
          {ev.date && (
            <button onClick={() => downloadIcs(ev, honoree)} className="btn btn-ghost px-4 py-2 text-sm">
              <CalendarPlus size={15} /> Salvar na agenda
            </button>
          )}
        </div>
      </motion.article>
    </li>
  )
}
