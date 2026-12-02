import { motion } from 'framer-motion'
import { KeyRound, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { adminToken, api } from '../../lib/api'
import { applyTheme } from '../../lib/theme'
import { DiplomaCorners } from '../../components/Flourish'

export default function Login({ onLogin }) {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [shake, setShake] = useState(0)

  useEffect(() => {
    api.config().then((c) => applyTheme(c.theme)).catch(() => {})
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { token } = await api.login(password)
      adminToken.set(token)
      onLogin()
    } catch (err) {
      toast.error(err.message)
      setShake((s) => s + 1)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="paper guilloche grain grid min-h-screen place-items-center p-6">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_30%,color-mix(in_srgb,var(--accent)_14%,transparent),transparent_55%)]" />
      <motion.form
        key={shake}
        onSubmit={submit}
        initial={shake ? { x: 0 } : { opacity: 0, y: 30, scale: 0.96 }}
        animate={shake ? { x: [0, -14, 14, -8, 8, 0] } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: shake ? 0.45 : 0.6 }}
        className="diploma relative w-full max-w-sm space-y-6 rounded-sm p-10"
      >
        <DiplomaCorners size={36} inset={12} />
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary text-surface shadow-[0_0_0_3px_var(--surface),0_0_0_5px_var(--accent)]">
          <KeyRound size={28} />
        </div>
        <div className="text-center">
          <h1 className="font-display text-4xl font-semibold text-primary">Área restrita</h1>
          <p className="mt-1 text-sm text-ink/60">Painel de confirmações</p>
        </div>
        <input
          type="password"
          className="field text-center"
          placeholder="Senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          autoComplete="current-password"
        />
        <button className="btn btn-primary w-full" disabled={!password || loading}>
          {loading && <Loader2 className="animate-spin" size={18} />} Entrar
        </button>
        <a href="/" className="block text-center text-sm text-ink/55 hover:text-primary">
          ← Voltar ao convite
        </a>
      </motion.form>
    </div>
  )
}
