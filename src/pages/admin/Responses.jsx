import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Download, FileSpreadsheet, MessageSquare, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import writeXlsxFile from 'write-excel-file'
import EventIcon from '../../components/EventIcon'
import { api } from '../../lib/api'
import { computeStats } from '../../lib/stats'
import { cx, dayjs, fmtPhone, whatsappLink } from '../../lib/utils'

export default function Responses({ config, rsvps, guests, reload }) {
  const events = config.events.filter((e) => e.enabled)
  const stats = useMemo(() => computeStats(config, rsvps, guests), [config, rsvps, guests])
  const [q, setQ] = useState('')
  const [eventFilter, setEventFilter] = useState('all')
  const [status, setStatus] = useState('all')

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return stats.recent.filter((r) => {
      if (term && !`${r.name} ${r.phone} ${r.message}`.toLowerCase().includes(term)) return false
      const resp = eventFilter === 'all' ? Object.values(r.responses) : [r.responses[eventFilter]].filter(Boolean)
      if (status === 'yes' && !resp.some((x) => x.attending)) return false
      if (status === 'no' && !resp.every((x) => !x.attending)) return false
      return true
    })
  }, [stats.recent, q, eventFilter, status])

  const remove = async (r) => {
    if (!window.confirm(`Excluir a resposta de ${r.name}?`)) return
    try {
      await api.deleteRsvp(r.id)
      toast.success('Resposta excluída')
      reload()
    } catch (e) {
      toast.error(e.message)
    }
  }

  const exportRows = () =>
    rows.map((r) => ({
      Nome: r.name,
      Telefone: fmtPhone(r.phone),
      Origem: r.source === 'invite' ? 'Convite' : 'Link aberto',
      ...Object.fromEntries(events.map((ev) => [ev.name, r.responses[ev.id]?.attending ? r.responses[ev.id].count : 0])),
      Recado: r.message || '',
      'Respondido em': dayjs(r.updatedAt).format('DD/MM/YYYY HH:mm'),
    }))

  const exportXlsx = async () => {
    const data = exportRows()
    if (!data.length) return toast.info('Nada para exportar')
    const cols = Object.keys(data[0])
    const header = cols.map((c) => ({ value: c, fontWeight: 'bold' }))
    const body = data.map((row) => cols.map((c) => ({ type: typeof row[c] === 'number' ? Number : String, value: row[c] })))
    const totals = cols.map((c, i) =>
      i === 0 ? { value: 'TOTAL', fontWeight: 'bold' } : events.some((e) => e.name === c) ? { type: Number, value: data.reduce((s, r) => s + r[c], 0), fontWeight: 'bold' } : null,
    )
    await writeXlsxFile([header, ...body, totals], { fileName: `confirmacoes-${dayjs().format('YYYY-MM-DD')}.xlsx`, columns: cols.map((c) => ({ width: c === 'Recado' ? 50 : 20 })) })
  }

  const exportCsv = () => {
    const data = exportRows()
    if (!data.length) return toast.info('Nada para exportar')
    const cols = Object.keys(data[0])
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`
    const csv = [cols.map(esc).join(';'), ...data.map((r) => cols.map((c) => esc(r[c])).join(';'))].join('\n')
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    Object.assign(document.createElement('a'), { href: url, download: `confirmacoes-${dayjs().format('YYYY-MM-DD')}.csv` }).click()
    URL.revokeObjectURL(url)
  }

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl font-semibold text-primary">Respostas</h1>
          <p className="text-ink/60">{rsvps.length} respostas no total · mostrando {rows.length}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportXlsx} className="btn btn-primary text-sm">
            <FileSpreadsheet size={16} /> Excel
          </button>
          <button onClick={exportCsv} className="btn btn-ghost text-sm">
            <Download size={16} /> CSV
          </button>
        </div>
      </div>

      {/* Totais por evento */}
      <div className="flex flex-wrap gap-3">
        {stats.events.map((ev) => (
          <div key={ev.id} className="glass flex items-center gap-3 rounded-2xl px-4 py-3">
            <EventIcon name={ev.icon} size={18} className="text-primary" />
            <span className="text-sm">{ev.name}</span>
            <span className="font-display text-xl text-primary">{ev.yesPeople}</span>
            <span className="text-xs text-ink/50">pessoas</span>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="glass flex flex-wrap gap-3 rounded-2xl p-3">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" size={16} />
          <input className="field pl-9" placeholder="Buscar por nome, telefone ou recado" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="field w-auto" value={eventFilter} onChange={(e) => setEventFilter(e.target.value)}>
          <option value="all">Todos os eventos</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <select className="field w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Todos</option>
          <option value="yes">Vão</option>
          <option value="no">Não vão</option>
        </select>
      </div>

      {/* Tabela */}
      <div className="glass scrollbar-thin overflow-x-auto rounded-3xl">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-ink/10 text-left text-xs uppercase tracking-wider text-ink/50">
              <th className="p-4">Convidado</th>
              {events.map((e) => (
                <th key={e.id} className="p-4 text-center">
                  {e.name}
                </th>
              ))}
              <th className="p-4">Quando</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {rows.map((r) => (
                <motion.tr key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: 40 }} className="border-b border-ink/5 align-top hover:bg-ink/[0.03]">
                  <td className="p-4">
                    <p className="flex items-center gap-2 font-semibold">
                      {r.name}
                      {stats.duplicates.has(r.phone) && (
                        <span title="Mesmo telefone em mais de uma resposta" className="text-amber-400">
                          <AlertTriangle size={14} />
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-ink/50">
                      {r.phone ? (
                        <a href={whatsappLink(r.phone, `Oi, ${r.name.split(' ')[0]}!`)} target="_blank" rel="noreferrer" className="hover:text-primary">
                          {fmtPhone(r.phone)}
                        </a>
                      ) : (
                        'sem telefone'
                      )}
                      {r.source === 'invite' && <span className="ml-2 text-accent">· convite</span>}
                    </p>
                    {r.message && (
                      <p className="mt-1.5 flex max-w-xs gap-1.5 text-xs italic text-ink/60">
                        <MessageSquare size={12} className="mt-0.5 shrink-0" /> {r.message}
                      </p>
                    )}
                  </td>
                  {events.map((e) => {
                    const x = r.responses[e.id]
                    return (
                      <td key={e.id} className="p-4 text-center">
                        {!x ? (
                          <span className="text-ink/30">—</span>
                        ) : (
                          <span className={cx('inline-flex min-w-16 justify-center rounded-full px-3 py-1 text-xs font-bold', x.attending ? 'bg-accent/15 text-accent' : 'bg-ink/5 text-ink/40')}>
                            {x.attending ? `✓ ${x.count}` : 'não vai'}
                          </span>
                        )}
                      </td>
                    )
                  })}
                  <td className="whitespace-nowrap p-4 text-xs text-ink/50">{dayjs(r.updatedAt).format('DD/MM HH:mm')}</td>
                  <td className="p-4 text-right">
                    <button onClick={() => remove(r)} className="text-ink/40 transition hover:text-red-400" title="Excluir">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
        {!rows.length && <p className="p-10 text-center text-ink/40">Nenhuma resposta encontrada.</p>}
      </div>
    </motion.div>
  )
}
