import { AnimatePresence, motion } from 'framer-motion'
import { Check, Copy, Download, Link2, Loader2, MessageCircle, Plus, QrCode, Search, Trash2, Upload, X } from 'lucide-react'
import { QRCodeCanvas } from 'qrcode.react'
import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { api } from '../../lib/api'
import { cx, fmtPhone, inviteUrl, maskPhone, openUrl, whatsappLink } from '../../lib/utils'

export default function Guests({ config, rsvps, guests, reload }) {
  const [form, setForm] = useState({ name: '', phone: '', maxPeople: 2, group: '' })
  const [bulk, setBulk] = useState('')
  const [showBulk, setShowBulk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [qr, setQr] = useState(null)

  const byToken = useMemo(() => Object.fromEntries(rsvps.filter((r) => r.guestToken).map((r) => [r.guestToken, r])), [rsvps])

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return [...guests]
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
      .filter((g) => !term || `${g.name} ${g.phone} ${g.group}`.toLowerCase().includes(term))
      .filter((g) => filter === 'all' || (filter === 'pending' ? !byToken[g.token] : Boolean(byToken[g.token])))
  }, [guests, q, filter, byToken])

  const inviteText = (g) =>
    `Olá, ${g.name.split(' ')[0]}! 🎓 Vou me formar e quero muito você comigo. Confirme sua presença na colação, no jantar e na formatura por aqui: ${inviteUrl(g.token)}`

  const add = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setBusy(true)
    try {
      await api.createGuests([form])
      setForm({ name: '', phone: '', maxPeople: form.maxPeople, group: form.group })
      toast.success('Convidado adicionado')
      reload()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const addBulk = async () => {
    // Formato por linha: Nome ; Telefone ; Qtd ; Grupo
    const parsed = bulk
      .split('\n')
      .map((l) => l.split(/[;\t,]/).map((x) => x.trim()))
      .filter((p) => p[0])
      .map(([name, phone, maxPeople, group]) => ({ name, phone, maxPeople: Number(maxPeople) || 2, group }))
    if (!parsed.length) return toast.info('Cole ao menos uma linha')
    setBusy(true)
    try {
      const { created } = await api.createGuests(parsed)
      toast.success(`${created.length} convidados adicionados`)
      setBulk('')
      setShowBulk(false)
      reload()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async (g) => {
    if (!window.confirm(`Remover ${g.name}? A resposta dele(a), se houver, também será apagada.`)) return
    try {
      await api.deleteGuest(g.token)
      toast.success('Convidado removido')
      reload()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const updateMax = async (g, maxPeople) => {
    try {
      await api.updateGuest({ token: g.token, maxPeople })
      reload(true)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const copy = async (text, msg = 'Link copiado') => {
    await navigator.clipboard.writeText(text)
    toast.success(msg)
  }

  const answered = guests.filter((g) => byToken[g.token]).length

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl font-semibold text-primary">Convidados</h1>
          <p className="text-ink/60">
            {guests.length} convites individuais · {answered} responderam
          </p>
        </div>
      </div>

      {/* Link aberto */}
      <div className="glass ring-glow flex flex-wrap items-center gap-4 rounded-3xl p-5">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent/15 text-accent">
          <Link2 />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Link aberto {config.allowOpenLink ? '' : '(desativado em Personalizar)'}</p>
          <p className="truncate text-sm text-ink/60">{openUrl()}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-ghost text-sm" onClick={() => copy(openUrl())}>
            <Copy size={15} /> Copiar
          </button>
          <button className="btn btn-ghost text-sm" onClick={() => setQr({ name: 'Link aberto', url: openUrl() })}>
            <QrCode size={15} />
          </button>
        </div>
      </div>

      {/* Adicionar */}
      <div className="glass rounded-3xl p-5">
        <form onSubmit={add} className="grid gap-3 md:grid-cols-[2fr_1.3fr_0.7fr_1fr_auto]">
          <input className="field" placeholder="Nome do convidado ou família" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="field" placeholder="WhatsApp" inputMode="tel" value={maskPhone(form.phone)} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input className="field" type="number" min={1} max={30} title="Máx. de pessoas" value={form.maxPeople} onChange={(e) => setForm({ ...form, maxPeople: e.target.value })} />
          <input className="field" placeholder="Grupo (ex.: Família)" value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} />
          <button className="btn btn-primary" disabled={busy || !form.name.trim()}>
            {busy ? <Loader2 className="animate-spin" size={16} /> : <Plus size={16} />} Adicionar
          </button>
        </form>
        <button className="mt-3 flex items-center gap-2 text-sm text-ink/60 hover:text-primary" onClick={() => setShowBulk((v) => !v)}>
          <Upload size={14} /> Importar vários de uma vez
        </button>
        <AnimatePresence>
          {showBulk && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="space-y-3 pt-3">
                <p className="text-xs text-ink/50">
                  Uma pessoa por linha: <code className="text-primary">Nome; Telefone; Qtd. máxima; Grupo</code> — pode colar direto do Excel.
                </p>
                <textarea className="field min-h-36 font-mono text-sm" value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={'Família Souza; 11987654321; 4; Família\nJoão Lima; 21999998888; 2; Amigos'} />
                <button className="btn btn-primary text-sm" onClick={addBulk} disabled={busy}>
                  Importar
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" size={16} />
          <input className="field pl-9" placeholder="Buscar convidado" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="glass flex rounded-full p-1">
          {[
            ['all', 'Todos'],
            ['pending', 'Pendentes'],
            ['done', 'Responderam'],
          ].map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={cx('rounded-full px-4 py-1.5 text-sm font-semibold', filter === k ? 'bg-primary text-surface' : 'text-ink/60')}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Lista */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence initial={false}>
          {list.map((g) => {
            const r = byToken[g.token]
            const yes = r && Object.values(r.responses).some((x) => x.attending)
            return (
              <motion.div key={g.token} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="glass flex flex-col gap-3 rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{g.name}</p>
                    <p className="text-xs text-ink/50">
                      {g.phone ? fmtPhone(g.phone) : 'sem telefone'}
                      {g.group && <span className="ml-2 text-accent">· {g.group}</span>}
                    </p>
                  </div>
                  <span
                    className={cx(
                      'shrink-0 rounded-full px-2.5 py-1 text-[0.7rem] font-bold uppercase',
                      !r && 'bg-amber-400/20 text-amber-700',
                      r && yes && 'bg-emerald-400/15 text-emerald-700',
                      r && !yes && 'bg-ink/10 text-ink/50',
                    )}
                  >
                    {!r ? 'Pendente' : yes ? <span className="flex items-center gap-1"><Check size={12} /> Vai</span> : 'Não vai'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-ink/60">
                  <span>Máx. de pessoas</span>
                  <select className="rounded-lg bg-bg/60 px-2 py-1" value={g.maxPeople} onChange={(e) => updateMax(g, Number(e.target.value))}>
                    {Array.from({ length: 15 }, (_, i) => i + 1).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </div>
                <div className="mt-auto flex gap-2">
                  <a href={whatsappLink(g.phone, inviteText(g))} target="_blank" rel="noreferrer" className="btn btn-primary flex-1 px-3 py-2 text-sm">
                    <MessageCircle size={15} /> Enviar
                  </a>
                  <button className="btn btn-ghost px-3 py-2" title="Copiar convite" onClick={() => copy(inviteText(g), 'Mensagem do convite copiada')}>
                    <Copy size={15} />
                  </button>
                  <button className="btn btn-ghost px-3 py-2" title="QR Code" onClick={() => setQr({ name: g.name, url: inviteUrl(g.token) })}>
                    <QrCode size={15} />
                  </button>
                  <button className="btn btn-ghost px-3 py-2 hover:text-red-400" title="Remover" onClick={() => remove(g)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
      {!list.length && <p className="py-10 text-center text-ink/40">Nenhum convidado aqui ainda.</p>}

      <QrModal data={qr} onClose={() => setQr(null)} bg={config.theme.background} />
    </motion.div>
  )
}

function QrModal({ data, onClose, bg }) {
  const ref = useRef(null)
  const download = () => {
    const canvas = ref.current?.querySelector('canvas')
    if (!canvas) return
    Object.assign(document.createElement('a'), { href: canvas.toDataURL('image/png'), download: `convite-${data.name}.png` }).click()
  }
  return (
    <AnimatePresence>
      {data && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-6 backdrop-blur">
          <motion.div
            initial={{ scale: 0.8, rotateX: 30 }}
            animate={{ scale: 1, rotateX: 0 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            className="glass relative w-full max-w-xs space-y-4 rounded-3xl p-6 text-center"
          >
            <button onClick={onClose} className="absolute right-4 top-4 text-ink/50">
              <X size={18} />
            </button>
            <p className="font-display text-xl">{data.name}</p>
            <div ref={ref} className="mx-auto w-fit rounded-2xl bg-white p-4">
              <QRCodeCanvas value={data.url} size={220} fgColor={bg} bgColor="#ffffff" level="M" marginSize={1} />
            </div>
            <p className="break-all text-xs text-ink/50">{data.url}</p>
            <button onClick={download} className="btn btn-primary w-full text-sm">
              <Download size={15} /> Baixar PNG
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
