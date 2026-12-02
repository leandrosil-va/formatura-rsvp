import { AnimatePresence, Reorder, motion, useDragControls } from 'framer-motion'
import { ChevronDown, GripVertical, ImagePlus, Loader2, Plus, Save, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import EventIcon, { EVENT_ICONS } from '../../components/EventIcon'
import { api } from '../../lib/api'
import { applyTheme, THEME_PRESETS } from '../../lib/theme'
import { compressImage, cx, initials } from '../../lib/utils'

export default function Customize({ config, setConfig }) {
  const [draft, setDraft] = useState(() => structuredClone(config))
  const [saving, setSaving] = useState(false)
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(config), [draft, config])

  // Tema aplicado ao vivo enquanto edita; volta ao salvo ao sair sem salvar
  useEffect(() => applyTheme(draft.theme), [draft.theme])
  useEffect(() => () => applyTheme(config.theme), [config.theme])

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }))
  const setTheme = (patch) => setDraft((d) => ({ ...d, theme: { ...d.theme, ...patch } }))
  const setEvent = (id, patch) => setDraft((d) => ({ ...d, events: d.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) }))

  const addEvent = () => {
    const id = `evento${Date.now().toString(36)}`
    setDraft((d) => ({ ...d, events: [...d.events, { id, enabled: true, icon: 'star', name: 'Novo evento', date: '', venue: '', address: '', dressCode: '', notes: '', capacity: 0 }] }))
  }

  const save = async () => {
    setSaving(true)
    try {
      const saved = await api.saveConfig(draft)
      setConfig(saved)
      setDraft(structuredClone(saved))
      toast.success('Tudo salvo! O site já está atualizado ✨')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid gap-6 pb-28 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        <div>
          <h1 className="font-display text-5xl font-semibold text-primary">Personalizar</h1>
          <p className="text-ink/60">Tudo que aparece no site dos convidados.</p>
        </div>

        <Section title="Identidade" defaultOpen>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome do(a) formando(a)">
              <input className="field" value={draft.honoree} onChange={(e) => set({ honoree: e.target.value })} />
            </Field>
            <Field label="Turma (ano)">
              <input className="field" value={draft.classYear} onChange={(e) => set({ classYear: e.target.value })} placeholder="2026" />
            </Field>
            <Field label="Chamada (acima do nome)">
              <input className="field" value={draft.headline} onChange={(e) => set({ headline: e.target.value })} />
            </Field>
            <Field label="Curso">
              <input className="field" value={draft.course} onChange={(e) => set({ course: e.target.value })} />
            </Field>
            <Field label="Instituição">
              <input className="field" value={draft.institution} onChange={(e) => set({ institution: e.target.value })} />
            </Field>
          </div>
          <Field label="Mensagem principal">
            <textarea className="field min-h-28" value={draft.message} onChange={(e) => set({ message: e.target.value })} />
          </Field>
          <Field label="Mensagem de agradecimento (após confirmar)">
            <textarea className="field min-h-20" value={draft.thankYouMessage} onChange={(e) => set({ thankYouMessage: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <ImageInput label="Sua foto" value={draft.avatarImage} onChange={(v) => set({ avatarImage: v })} round />
            <ImageInput label="Imagem de fundo (capa)" value={draft.coverImage} onChange={(v) => set({ coverImage: v })} />
          </div>
        </Section>

        <Section title="Galeria de fotos">
          <GalleryEditor items={draft.gallery || []} onChange={(gallery) => set({ gallery })} />
        </Section>

        <Section title="Cores e estilo" defaultOpen>
          <div className="flex flex-wrap gap-3">
            {Object.entries(THEME_PRESETS).map(([key, p]) => (
              <button
                key={key}
                onClick={() => setTheme({ ...p, preset: key, label: undefined })}
                className={cx('flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition', draft.theme.preset === key ? 'border-primary' : 'border-ink/10 hover:border-ink/30')}
              >
                <span className="flex -space-x-1.5">
                  {[p.background, p.primary, p.accent].map((c) => (
                    <span key={c} className="h-5 w-5 rounded-full border-2 border-bg" style={{ background: c }} />
                  ))}
                </span>
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ['background', 'Fundo'],
              ['surface', 'Cartões'],
              ['primary', 'Destaque'],
              ['accent', 'Secundária'],
              ['text', 'Texto'],
            ].map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 rounded-xl bg-bg/40 p-2 text-sm">
                <input type="color" value={draft.theme[k]} onChange={(e) => setTheme({ [k]: e.target.value, preset: 'custom' })} className="h-9 w-9 cursor-pointer rounded-lg border-0 bg-transparent" />
                {l}
              </label>
            ))}
          </div>
        </Section>

        <Section title="Eventos" defaultOpen>
          <p className="text-sm text-ink/55">Arraste para reordenar. Desative um evento para escondê-lo sem apagar as respostas.</p>
          <Reorder.Group axis="y" values={draft.events} onReorder={(events) => set({ events })} className="space-y-3">
            {draft.events.map((ev) => (
              <EventEditor
                key={ev.id}
                ev={ev}
                onChange={(p) => setEvent(ev.id, p)}
                onRemove={() => {
                  if (window.confirm(`Remover "${ev.name}"? As respostas já dadas para ele deixam de aparecer.`)) set({ events: draft.events.filter((e) => e.id !== ev.id) })
                }}
              />
            ))}
          </Reorder.Group>
          {draft.events.length < 8 && (
            <button className="btn btn-ghost text-sm" onClick={addEvent}>
              <Plus size={16} /> Adicionar evento
            </button>
          )}
        </Section>

        <Section title="Regras de confirmação">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Prazo para responder" hint="vazio = sem prazo">
              <input type="date" className="field" value={draft.deadline} onChange={(e) => set({ deadline: e.target.value })} />
            </Field>
            <Field label="Máx. de pessoas pelo link aberto" hint="por evento, incluindo a pessoa">
              <input type="number" min={1} max={30} className="field" value={draft.maxPeopleOpen} onChange={(e) => set({ maxPeopleOpen: Number(e.target.value) })} />
            </Field>
          </div>
          <Toggle label="Permitir confirmação pelo link aberto" hint="Desligado: só quem tem convite individual consegue responder." checked={draft.allowOpenLink} onChange={(v) => set({ allowOpenLink: v })} />
          <Toggle label="Telefone obrigatório" checked={draft.requirePhone} onChange={(v) => set({ requirePhone: v })} />
        </Section>
      </div>

      {/* Pré-visualização */}
      <aside className="lg:sticky lg:top-24 lg:h-fit">
        <p className="mb-2 text-xs uppercase tracking-[0.3em] text-ink/50">Prévia</p>
        <div className="relative overflow-hidden rounded-sm border p-2 shadow-xl" style={{ background: draft.theme.surface, color: draft.theme.text, borderColor: draft.theme.accent }}>
          {draft.coverImage && <img src={draft.coverImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />}
          <div className="relative space-y-3 p-8 text-center">
            <div className="mx-auto h-20 w-20 overflow-hidden rounded-full border-2" style={{ borderColor: draft.theme.primary }}>
              {draft.avatarImage ? (
                <img src={draft.avatarImage} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center font-display text-2xl" style={{ background: draft.theme.surface, color: draft.theme.primary }}>
                  {initials(draft.honoree)}
                </div>
              )}
            </div>
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.4em]" style={{ color: draft.theme.primary }}>
              {draft.headline}
            </p>
            <p className="font-script text-4xl" style={{ color: draft.theme.primary }}>{draft.honoree}</p>
            <p className="text-xs opacity-70">{[draft.course, draft.institution].filter(Boolean).join(' · ')}</p>
            <div className="space-y-2 pt-2">
              {draft.events
                .filter((e) => e.enabled)
                .map((e) => (
                  <div key={e.id} className="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs" style={{ background: draft.theme.surface }}>
                    <EventIcon name={e.icon} size={14} style={{ color: draft.theme.primary }} />
                    {e.name}
                  </div>
                ))}
            </div>
            <span className="inline-block rounded-full px-4 py-2 text-xs font-bold" style={{ background: draft.theme.primary, color: draft.theme.background }}>
              Confirmar presença
            </span>
          </div>
        </div>
      </aside>

      {/* Barra de salvar */}
      <AnimatePresence>
        {dirty && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-fit items-center gap-3 rounded-full border border-ink/10 bg-surface/95 px-4 py-2 shadow-2xl backdrop-blur">
            <span className="text-sm text-ink/70">Alterações não salvas</span>
            <button className="btn btn-ghost px-3 py-2 text-sm" onClick={() => setDraft(structuredClone(config))}>
              Descartar
            </button>
            <button className="btn btn-primary px-4 py-2 text-sm" onClick={save} disabled={saving}>
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Salvar
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

/* ---------------------------------------------------------------------------- */

function Section({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="glass rounded-3xl">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between p-5 text-left">
        <h2 className="font-display text-2xl">{title}</h2>
        <motion.span animate={{ rotate: open ? 180 : 0 }}>
          <ChevronDown />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="space-y-4 px-5 pb-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-ink/80">
        {label} {hint && <span className="font-normal text-ink/40">· {hint}</span>}
      </span>
      {children}
    </label>
  )
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-4 rounded-2xl bg-bg/40 p-4 text-left">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="text-xs text-ink/50">{hint}</span>}
      </span>
      <span className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors', checked ? 'bg-primary' : 'bg-ink/20')}>
        <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={cx('absolute top-1 h-5 w-5 rounded-full bg-white', checked ? 'right-1' : 'left-1')} />
      </span>
    </button>
  )
}

function ImageInput({ label, value, onChange, round }) {
  const [loading, setLoading] = useState(false)
  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setLoading(true)
    try {
      const blob = await compressImage(file, round ? 800 : 1920)
      const { url } = await api.uploadImage(blob)
      onChange(url)
      toast.success('Imagem enviada — lembre de salvar')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="space-y-1.5">
      <span className="text-sm font-semibold text-ink/80">{label}</span>
      <div className="flex items-center gap-3">
        <label className={cx('relative grid h-24 w-24 shrink-0 cursor-pointer place-items-center overflow-hidden border border-dashed border-ink/20 bg-bg/40 hover:border-primary', round ? 'rounded-full' : 'rounded-2xl')}>
          {loading ? <Loader2 className="animate-spin text-primary" /> : value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="text-ink/40" />}
          <input type="file" accept="image/*" className="hidden" onChange={pick} />
        </label>
        {value && (
          <button className="btn btn-ghost px-3 py-2 text-xs" onClick={() => onChange('')}>
            <X size={14} /> Remover
          </button>
        )}
      </div>
    </div>
  )
}

function EventEditor({ ev, onChange, onRemove }) {
  const [open, setOpen] = useState(false)
  const controls = useDragControls()
  return (
    <Reorder.Item value={ev} dragListener={false} dragControls={controls} className={cx('rounded-2xl border bg-bg/40', ev.enabled ? 'border-ink/10' : 'border-dashed border-ink/10 opacity-60')}>
      <div className="flex items-center gap-3 p-3">
        <GripVertical onPointerDown={(e) => controls.start(e)} className="cursor-grab touch-none text-ink/30 active:cursor-grabbing" size={18} />
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent/15 text-accent">
          <EventIcon name={ev.icon} size={18} />
        </div>
        <button className="min-w-0 flex-1 truncate text-left font-semibold" onClick={() => setOpen((o) => !o)}>
          {ev.name}
        </button>
        <label className="flex items-center gap-2 text-xs text-ink/60">
          <input type="checkbox" checked={ev.enabled} onChange={(e) => onChange({ enabled: e.target.checked })} className="accent-[var(--primary)]" /> ativo
        </label>
        <button onClick={() => setOpen((o) => !o)} className="text-ink/50">
          <motion.span animate={{ rotate: open ? 180 : 0 }} className="block">
            <ChevronDown size={18} />
          </motion.span>
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
              <Field label="Nome">
                <input className="field" value={ev.name} onChange={(e) => onChange({ name: e.target.value })} />
              </Field>
              <Field label="Data e hora">
                <input type="datetime-local" className="field" value={ev.date} onChange={(e) => onChange({ date: e.target.value })} />
              </Field>
              <Field label="Local">
                <input className="field" value={ev.venue} onChange={(e) => onChange({ venue: e.target.value })} placeholder="Ex.: Teatro Municipal" />
              </Field>
              <Field label="Endereço">
                <input className="field" value={ev.address} onChange={(e) => onChange({ address: e.target.value })} />
              </Field>
              <Field label="Traje">
                <input className="field" value={ev.dressCode} onChange={(e) => onChange({ dressCode: e.target.value })} />
              </Field>
              <Field label="Lotação" hint="0 = sem limite">
                <input type="number" min={0} className="field" value={ev.capacity} onChange={(e) => onChange({ capacity: Number(e.target.value) })} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Observações">
                  <textarea className="field min-h-20" value={ev.notes} onChange={(e) => onChange({ notes: e.target.value })} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <span className="text-sm font-semibold text-ink/80">Ícone</span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {Object.entries(EVENT_ICONS).map(([k, { label }]) => (
                    <button key={k} title={label} onClick={() => onChange({ icon: k })} className={cx('grid h-10 w-10 place-items-center rounded-xl border', ev.icon === k ? 'border-primary bg-accent/15 text-accent' : 'border-ink/10 text-ink/60')}>
                      <EventIcon name={k} size={18} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button onClick={onRemove} className="btn btn-ghost px-3 py-2 text-xs hover:text-red-400">
                  <Trash2 size={14} /> Remover evento
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Reorder.Item>
  )
}

function GalleryEditor({ items, onChange }) {
  const [loading, setLoading] = useState(0)
  const add = async (e) => {
    const files = [...(e.target.files || [])].slice(0, 24 - items.length)
    e.target.value = ''
    if (!files.length) return
    setLoading(files.length)
    const added = []
    for (const f of files) {
      try {
        const blob = await compressImage(f, 1600)
        const { url } = await api.uploadImage(blob)
        added.push({ url, caption: '' })
      } catch (err) {
        toast.error(`${f.name}: ${err.message}`)
      }
      setLoading((n) => n - 1)
    }
    onChange([...items, ...added])
    if (added.length) toast.success(`${added.length} foto(s) enviada(s) — lembre de salvar`)
  }
  const update = (i, patch) => onChange(items.map((g, k) => (k === i ? { ...g, ...patch } : g)))
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink/55">Até 24 fotos. Arraste para reordenar; a legenda aparece em letra cursiva abaixo da foto.</p>
      <Reorder.Group axis="x" values={items} onReorder={onChange} className="scrollbar-thin flex gap-3 overflow-x-auto pb-2">
        {items.map((g, i) => (
          <Reorder.Item key={g.url} value={g} className="w-40 shrink-0 cursor-grab rounded-lg bg-surface p-2 shadow active:cursor-grabbing">
            <div className="relative">
              <img src={g.url} alt="" draggable={false} className="aspect-[4/5] w-full rounded object-cover" />
              <button onClick={() => onChange(items.filter((_, k) => k !== i))} className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-red-600 shadow">
                <X size={14} />
              </button>
            </div>
            <input className="field mt-2 px-2 py-1.5 text-xs" placeholder="Legenda" value={g.caption} maxLength={120} onChange={(e) => update(i, { caption: e.target.value })} onPointerDown={(e) => e.stopPropagation()} />
          </Reorder.Item>
        ))}
        {items.length < 24 && (
          <label className="grid aspect-[4/5] w-40 shrink-0 cursor-pointer place-items-center rounded-lg border border-dashed border-ink/25 text-ink/50 hover:border-accent hover:text-accent">
            {loading ? (
              <span className="flex flex-col items-center gap-2 text-xs">
                <Loader2 className="animate-spin" /> {loading} restante(s)
              </span>
            ) : (
              <span className="flex flex-col items-center gap-2 text-xs">
                <ImagePlus /> Adicionar fotos
              </span>
            )}
            <input type="file" accept="image/*" multiple className="hidden" onChange={add} disabled={Boolean(loading)} />
          </label>
        )}
      </Reorder.Group>
    </div>
  )
}
