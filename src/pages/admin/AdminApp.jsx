import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, ExternalLink, LogOut, Palette, Users, ListChecks } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { toast } from 'sonner'
import Loader from '../../components/Loader'
import { adminToken, api } from '../../lib/api'
import { pop } from '../../lib/celebrate'
import { applyTheme } from '../../lib/theme'
import { cx, initials } from '../../lib/utils'
import Seal from '../../components/Seal'
import Login from './Login'

const Dashboard = lazy(() => import('./Dashboard'))
const Responses = lazy(() => import('./Responses'))
const Guests = lazy(() => import('./Guests'))
const Customize = lazy(() => import('./Customize'))

const POLL_MS = 20000

const TABS = [
  { to: '', label: 'Painel', Icon: BarChart3, end: true },
  { to: 'respostas', label: 'Respostas', Icon: ListChecks },
  { to: 'convidados', label: 'Convidados', Icon: Users },
  { to: 'personalizar', label: 'Personalizar', Icon: Palette },
]

export default function AdminApp() {
  const [authed, setAuthed] = useState(() => Boolean(adminToken.get()))

  useEffect(() => {
    const out = () => setAuthed(false)
    window.addEventListener('admin-logout', out)
    return () => window.removeEventListener('admin-logout', out)
  }, [])

  if (!authed) return <Login onLogin={() => setAuthed(true)} />
  return <Shell onLogout={() => (adminToken.clear(), setAuthed(false))} />
}

function Shell({ onLogout }) {
  const [data, setData] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(null)
  const known = useRef(null)

  const load = useCallback(async (silent = false) => {
    try {
      const d = await api.adminData()
      // Detecta respostas novas/alteradas desde a última leitura
      const sig = new Map(d.rsvps.map((r) => [r.id, r.updatedAt]))
      if (known.current) {
        const fresh = d.rsvps.filter((r) => known.current.get(r.id) !== r.updatedAt)
        fresh.forEach((r) => {
          const yes = Object.values(r.responses).some((x) => x.attending)
          toast(yes ? `🎉 ${r.name} confirmou presença!` : `${r.name} respondeu`, { duration: 6000 })
        })
        if (fresh.some((r) => Object.values(r.responses).some((x) => x.attending))) pop()
      }
      known.current = sig
      setData(d)
      applyTheme(d.config.theme)
      setUpdatedAt(new Date())
    } catch (e) {
      if (!silent) toast.error(e.message)
    }
  }, [])

  useEffect(() => {
    load()
    const id = setInterval(() => document.visibilityState === 'visible' && load(true), POLL_MS)
    return () => clearInterval(id)
  }, [load])

  if (!data) return <Loader label="Abrindo o painel" />

  const ctx = { ...data, reload: load, updatedAt, setConfig: (config) => setData((d) => ({ ...d, config })) }

  return (
    <div className="paper grain min-h-screen">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_srgb,var(--accent)_10%,transparent),transparent_50%),radial-gradient(ellipse_at_bottom_right,color-mix(in_srgb,var(--primary)_5%,transparent),transparent_50%)]" />
      <header className="sticky top-0 z-40 border-b border-accent/30 bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <span className="flex items-center gap-2">
            <Seal initials={initials(data.config.honoree)} year={data.config.classYear} size={38} ribbons={false} spin={false} />
            <span className="hidden font-script text-3xl leading-none text-primary sm:inline">{data.config.honoree.split(' ')[0]}</span>
          </span>
          <nav className="scrollbar-thin flex flex-1 gap-1 overflow-x-auto">
            {TABS.map(({ to, label, Icon, end }) => (
              <NavLink key={label} to={to} end={end} className="relative rounded-full px-3 py-2 text-sm font-semibold">
                {({ isActive }) => (
                  <>
                    {isActive && <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-primary" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                    <span className={cx('relative flex items-center gap-2 whitespace-nowrap', isActive ? 'text-surface' : 'text-ink/65 hover:text-ink')}>
                      <Icon size={16} /> <span className="hidden sm:inline">{label}</span>
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <a href="/" target="_blank" rel="noreferrer" className="btn btn-ghost hidden px-3 py-2 text-sm md:inline-flex">
            <ExternalLink size={15} /> Ver site
          </a>
          <button onClick={onLogout} className="btn btn-ghost px-3 py-2 text-sm" title="Sair">
            <LogOut size={15} />
          </button>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Suspense fallback={<div className="h-96" />}>
          <AnimatePresence mode="wait">
            <Routes>
              <Route index element={<Dashboard {...ctx} />} />
              <Route path="respostas" element={<Responses {...ctx} />} />
              <Route path="convidados" element={<Guests {...ctx} />} />
              <Route path="personalizar" element={<Customize {...ctx} />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </AnimatePresence>
        </Suspense>
      </main>
    </div>
  )
}
