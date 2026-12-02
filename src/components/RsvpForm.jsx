import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, CalendarPlus, Check, Loader2, Minus, Pencil, Plus, Send, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import EventIcon from './EventIcon'
import { DiplomaCorners } from './Flourish'
import { api } from '../lib/api'
import { celebrate } from '../lib/celebrate'
import { cx, downloadIcs, fmtDate, maskPhone } from '../lib/utils'

const slide = {
  enter: (dir) => ({ x: dir > 0 ? 80 : -80, opacity: 0, filter: 'blur(8px)' }),
  center: { x: 0, opacity: 1, filter: 'blur(0px)' },
  exit: (dir) => ({ x: dir > 0 ? -80 : 80, opacity: 0, filter: 'blur(8px)' }),
}

export default function RsvpForm({ config, invite, inviteToken, existing, onSaved }) {
  const events = useMemo(() => config.events.filter((e) => e.enabled), [config.events])
  const maxPeople = invite?.maxPeople ?? config.maxPeopleOpen

  const [step, setStep] = useState(existing ? 'done' : 0)
  const [dir, setDir] = useState(1)
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState(existing?.name || invite?.name || '')
  const [phone, setPhone] = useState(maskPhone(existing?.phone || invite?.phone || ''))
  const [message, setMessage] = useState(existing?.message || '')
  const [website, setWebsite] = useState('') // honeypot
  const [responses, setResponses] = useState(() =>
    Object.fromEntries(
      events.map((e) => [e.id, existing?.responses?.[e.id] || { attending: null, count: Math.min(maxPeople, invite ? maxPeople : 1) }]),
    ),
  )

  const go = (to) => {
    setDir(to > step ? 1 : -1)
    setStep(to)
  }

  const setResp = (id, patch) => setResponses((r) => ({ ...r, [id]: { ...r[id], ...patch } }))

  const phoneOk = !config.requirePhone || phone.replace(/\D/g, '').length >= 10
  const step0Ok = name.trim().length >= 2 && phoneOk
  const step1Ok = events.every((e) => typeof responses[e.id]?.attending === 'boolean')

  const submit = async () => {
    setLoading(true)
    try {
      const mine = JSON.parse(localStorage.getItem('rsvp_mine') || 'null')
      const payload = {
        name,
        phone,
        message,
        website,
        responses,
        ...(inviteToken ? { invite: inviteToken } : mine ? { id: mine.id, key: mine.key } : {}),
      }
      const res = await api.submitRsvp(payload)
      if (res.key) localStorage.setItem('rsvp_mine', JSON.stringify({ id: res.id, key: res.key }))
      onSaved?.(res.rsvp)
      setDir(1)
      setStep('done')
      if (Object.values(responses).some((r) => r.attending)) celebrate()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  const totalPeople = Object.values(responses).reduce((s, r) => s + (r.attending ? r.count : 0), 0)

  return (
    <div className="diploma relative mx-auto w-full max-w-2xl rounded-sm p-7 sm:p-12">
      <DiplomaCorners size={40} inset={14} />
      {step !== 'done' && (
        <div className="mb-8 flex items-center gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
              <motion.div
                className="gold-bg h-full"
                initial={false}
                animate={{ width: step >= i ? '100%' : '0%' }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              />
            </div>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div
          key={step}
          custom={dir}
          variants={slide}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {step === 0 && (
            <div className="space-y-5">
              <header>
                <h3 className="font-display text-4xl font-semibold text-primary">Quem é você?</h3>
                <p className="mt-1 text-ink/60">Assim eu sei quem vai estar comigo.</p>
              </header>
              <label className="block space-y-2">
                <span className="text-sm font-semibold text-ink/80">Nome completo</span>
                <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Maria da Silva" autoComplete="name" maxLength={120} />
              </label>
              <label className="block space-y-2">
                <span className="text-sm font-semibold text-ink/80">WhatsApp {config.requirePhone ? '' : '(opcional)'}</span>
                <input className="field" value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} placeholder="(11) 98765-4321" inputMode="tel" autoComplete="tel" />
              </label>
              {/* honeypot invisível para bots */}
              <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden />
              <div className="flex justify-end pt-2">
                <button className="btn btn-primary" disabled={!step0Ok} onClick={() => go(1)}>
                  Continuar <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <header>
                <h3 className="font-display text-4xl font-semibold text-primary">Você vai?</h3>
                <p className="mt-1 text-ink/60">
                  Responda para cada evento. {maxPeople > 1 ? `Até ${maxPeople} pessoas por evento, contando com você.` : 'Convite individual.'}
                </p>
              </header>
              <div className="space-y-3">
                {events.map((ev) => {
                  const r = responses[ev.id]
                  return (
                    <motion.div
                      layout
                      key={ev.id}
                      className={cx(
                        'rounded-2xl border p-4 transition-colors',
                        r.attending === true && 'border-accent bg-accent/10',
                        r.attending === false && 'border-ink/10 bg-ink/5 opacity-80',
                        r.attending === null && 'border-ink/10',
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
                          <EventIcon name={ev.icon} size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{ev.name}</p>
                          <p className="truncate text-xs first-letter:uppercase text-ink/55">{fmtDate(ev.date)}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setResp(ev.id, { attending: true })}
                            className={cx('btn px-4 py-2 text-sm', r.attending === true ? 'btn-primary' : 'btn-ghost')}
                          >
                            <Check size={16} /> Vou
                          </button>
                          <button
                            onClick={() => setResp(ev.id, { attending: false })}
                            className={cx('btn px-4 py-2 text-sm', r.attending === false ? 'bg-ink/75 text-surface' : 'btn-ghost')}
                          >
                            <X size={16} /> Não vou
                          </button>
                        </div>
                      </div>
                      <AnimatePresence initial={false}>
                        {r.attending && maxPeople > 1 && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-4 flex items-center justify-between rounded-xl bg-bg/40 px-4 py-3">
                              <span className="text-sm text-ink/75">Quantas pessoas (com você)?</span>
                              <div className="flex items-center gap-3">
                                <button className="btn btn-ghost h-9 w-9 p-0" disabled={r.count <= 1} onClick={() => setResp(ev.id, { count: r.count - 1 })}>
                                  <Minus size={16} />
                                </button>
                                <motion.span key={r.count} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-6 text-center font-display text-2xl text-primary tabular-nums">
                                  {r.count}
                                </motion.span>
                                <button className="btn btn-ghost h-9 w-9 p-0" disabled={r.count >= maxPeople} onClick={() => setResp(ev.id, { count: r.count + 1 })}>
                                  <Plus size={16} />
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )
                })}
              </div>
              <div className="flex justify-between pt-2">
                <button className="btn btn-ghost" onClick={() => go(0)}>
                  <ArrowLeft size={18} /> Voltar
                </button>
                <button className="btn btn-primary" disabled={!step1Ok} onClick={() => go(2)}>
                  Continuar <ArrowRight size={18} />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <header>
                <h3 className="font-display text-4xl font-semibold text-primary">Quase lá!</h3>
                <p className="mt-1 text-ink/60">Confira e, se quiser, deixe um recado. 💌</p>
              </header>
              <div className="space-y-2 rounded-2xl bg-bg/40 p-4 text-sm">
                <p className="font-semibold">{name}</p>
                {events.map((ev) => {
                  const r = responses[ev.id]
                  return (
                    <div key={ev.id} className="flex items-center justify-between border-t border-ink/10 pt-2">
                      <span className="text-ink/75">{ev.name}</span>
                      <span className={r.attending ? 'font-semibold text-primary' : 'text-ink/50'}>
                        {r.attending ? `Vou · ${r.count} ${r.count > 1 ? 'pessoas' : 'pessoa'}` : 'Não vou'}
                      </span>
                    </div>
                  )
                })}
              </div>
              <label className="block space-y-2">
                <span className="text-sm font-semibold text-ink/80">Recado para {config.honoree.split(' ')[0]} (opcional)</span>
                <textarea className="field min-h-28 resize-none" maxLength={600} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Parabéns! Estou muito orgulhoso(a)..." />
              </label>
              <div className="flex justify-between pt-2">
                <button className="btn btn-ghost" onClick={() => go(1)}>
                  <ArrowLeft size={18} /> Voltar
                </button>
                <button className="btn btn-primary" disabled={loading} onClick={submit}>
                  {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />} Confirmar
                </button>
              </div>
            </div>
          )}

          {step === 'done' && (
            <div className="space-y-6 text-center">
              <motion.div
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 12 }}
                className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-primary text-surface shadow-[0_0_0_4px_var(--surface),0_0_0_6px_var(--accent),0_20px_40px_-10px_var(--primary)]"
              >
                <Check size={40} strokeWidth={3} />
              </motion.div>
              <div>
                <h3 className="font-display text-4xl font-semibold text-primary">{totalPeople > 0 ? 'Presença confirmada!' : 'Resposta registrada'}</h3>
                <p className="mx-auto mt-2 max-w-md text-ink/70">
                  {totalPeople > 0 ? config.thankYouMessage : 'Que pena que não vai dar. Obrigado por avisar! 💛'}
                </p>
              </div>
              <div className="mx-auto max-w-sm space-y-2 text-left text-sm">
                {events.map((ev) => {
                  const r = responses[ev.id]
                  return (
                    <div key={ev.id} className="flex items-center justify-between gap-2 rounded-xl bg-bg/40 px-4 py-3">
                      <span>{ev.name}</span>
                      <span className="flex items-center gap-2">
                        <span className={r.attending ? 'font-semibold text-primary' : 'text-ink/50'}>
                          {r.attending ? `${r.count} ${r.count > 1 ? 'pessoas' : 'pessoa'}` : 'Não vou'}
                        </span>
                        {r.attending && ev.date && (
                          <button title="Adicionar à agenda" onClick={() => downloadIcs(ev, config.honoree)} className="text-ink/60 hover:text-primary">
                            <CalendarPlus size={16} />
                          </button>
                        )}
                      </span>
                    </div>
                  )
                })}
              </div>
              {!config.closed && (
                <button className="btn btn-ghost" onClick={() => go(0)}>
                  <Pencil size={16} /> Alterar minha resposta
                </button>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
