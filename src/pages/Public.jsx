import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { GraduationCap, Lock, LockKeyhole } from 'lucide-react'
import Countdown from '../components/Countdown'
import { DiplomaCorners, Divider } from '../components/Flourish'
import Gallery from '../components/Gallery'
import Loader from '../components/Loader'
import RsvpForm from '../components/RsvpForm'
import Seal from '../components/Seal'
import Timeline from '../components/Timeline'
import { api } from '../lib/api'
import { applyTheme } from '../lib/theme'
import { fmtDate, initials } from '../lib/utils'

gsap.registerPlugin(SplitText, ScrollTrigger)

const Scene3D = lazy(() => import('../components/Scene3D'))

export default function Public({ previewConfig }) {
  const { token } = useParams()
  const [config, setConfig] = useState(previewConfig || null)
  const [invite, setInvite] = useState(null)
  const [existing, setExisting] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (previewConfig) return
    ;(async () => {
      try {
        const cfg = await api.config()
        setConfig(cfg)
        applyTheme(cfg.theme)
        document.title = `${cfg.honoree} · Confirmação de presença`
        if (token) {
          const inv = await api.invite(token)
          setInvite(inv.guest)
          setExisting(inv.rsvp)
        } else {
          const mine = JSON.parse(localStorage.getItem('rsvp_mine') || 'null')
          if (mine) {
            const res = await api.myRsvp(mine.id, mine.key).catch(() => {
              localStorage.removeItem('rsvp_mine')
              return null
            })
            if (res) setExisting(res.rsvp)
          }
        }
      } catch (e) {
        setError(e.message)
      }
    })()
  }, [token, previewConfig])

  useEffect(() => {
    if (previewConfig) {
      setConfig(previewConfig)
      applyTheme(previewConfig.theme)
    }
  }, [previewConfig])

  if (error) return <ErrorScreen message={error} />
  if (!config) return <Loader label="Preparando o convite" />

  return <Invitation config={config} invite={invite} token={token} existing={existing} />
}

function Invitation({ config, invite, token, existing }) {
  const heroRef = useRef(null)
  const titleRef = useRef(null)
  const events = useMemo(() => config.events.filter((e) => e.enabled), [config.events])
  const nextEvent = useMemo(
    () => events.filter((e) => e.date && new Date(e.date) > new Date()).sort((a, b) => a.date.localeCompare(b.date))[0],
    [events],
  )
  const canAnswer = !config.closed && (invite || config.allowOpenLink)
  const mono = initials(config.honoree)
  const firstName = config.honoree.split(' ')[0]

  // Revelação do nome com GSAP SplitText
  useLayoutEffect(() => {
    if (!titleRef.current) return
    const ctx = gsap.context(() => {
      const split = new SplitText(titleRef.current, { type: 'chars,words' })
      gsap.from(split.chars, {
        onComplete: () => split.revert(),
        y: 40,
        opacity: 0,
        filter: 'blur(8px)',
        stagger: 0.04,
        duration: 1.2,
        ease: 'expo.out',
        delay: 0.5,
      })
      gsap.from('.hero-fade', { y: 24, opacity: 0, stagger: 0.1, duration: 1, ease: 'power3.out', delay: 0.2 })
      gsap.from('.hero-card', { y: 60, opacity: 0, scale: 0.97, duration: 1.3, ease: 'expo.out' })
      gsap.from('.hero-seal', { scale: 0, rotate: -180, duration: 1.4, ease: 'back.out(1.6)', delay: 0.4 })
    }, heroRef)
    return () => ctx.revert()
  }, [config.honoree])

  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const cardY = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])

  const scrollToForm = () => document.getElementById('confirmar')?.scrollIntoView({ behavior: 'smooth' })

  return (
    <main className="paper grain relative overflow-x-hidden">
      {/* TOPO ------------------------------------------------------------- */}
      <nav className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-5 py-4 sm:px-10">
        <span className="font-caps text-sm tracking-[0.3em] text-primary">TURMA {config.classYear}</span>
        {canAnswer && (
          <button onClick={scrollToForm} className="btn btn-primary hidden px-5 py-2 text-sm sm:inline-flex">
            Confirmar presença
          </button>
        )}
      </nav>

      {/* HERO -------------------------------------------------------------- */}
      <section ref={heroRef} className="guilloche relative flex min-h-[100svh] items-center justify-center overflow-hidden px-4 pb-16 pt-28 sm:pt-24">
        {config.coverImage && (
          <img src={config.coverImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-[0.12] mix-blend-multiply" />
        )}
        <div className="pointer-events-none absolute inset-0">
          <Suspense fallback={null}>
            <Scene3D primary={config.theme.primary} accent={config.theme.accent} />
          </Suspense>
        </div>

        <motion.div style={{ y: cardY }} className="hero-card relative z-10 mt-[10vh] w-full max-w-2xl md:mt-6">
          <div className="hero-seal absolute -top-[86px] left-1/2 z-20 -translate-x-1/2">
            <Seal initials={mono} year={config.classYear} text={config.course} size={132} />
          </div>

          <div className="diploma rounded-sm px-6 pb-10 pt-24 text-center sm:px-14 sm:pb-12">
            <DiplomaCorners size={52} inset={16} />
            {invite && (
              <p className="hero-fade mb-3 text-sm text-ink/70">
                Querido(a) <strong className="text-primary">{invite.name}</strong>,
              </p>
            )}
            <p className="hero-fade font-caps text-[0.7rem] tracking-[0.4em] text-accent sm:text-xs">{config.headline}</p>
            <h1 ref={titleRef} className="mt-3 font-script text-6xl leading-[1.15] text-primary sm:text-7xl">
              {config.honoree}
            </h1>
            <p className="hero-fade mx-auto mt-4 max-w-md font-display text-lg italic text-ink/75 sm:text-xl">
              tem a honra de convidar você para celebrar a conclusão do curso de
            </p>
            {config.course && <p className="hero-fade mt-2 font-caps text-xl font-semibold tracking-[0.12em] text-primary sm:text-2xl">{config.course}</p>}
            {config.institution && <p className="hero-fade mt-1 text-sm tracking-wide text-ink/60">{config.institution}</p>}

            <Divider className="hero-fade mx-auto my-7 max-w-xs" />

            {nextEvent && (
              <div className="hero-fade">
                <Countdown target={nextEvent.date} label={`Faltam para ${nextEvent.name.toLowerCase()}`} />
              </div>
            )}
            {canAnswer && (
              <div className="hero-fade mt-8">
                <button onClick={scrollToForm} className="btn btn-primary px-8 py-4 text-base">
                  {existing ? 'Ver minha confirmação' : 'Confirmar presença'}
                </button>
              </div>
            )}
          </div>
        </motion.div>

      </section>

      {/* MENSAGEM ---------------------------------------------------------- */}
      <section id="mensagem" className="relative mx-auto max-w-5xl px-6 py-24 sm:py-32">
        <div className="grid items-center gap-14 md:grid-cols-[auto_1fr]">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto"
          >
            <div className="gold-bg rounded-t-full p-[3px] shadow-[0_30px_60px_-25px_var(--primary)]">
              <div className="rounded-t-full bg-surface p-2">
                {config.avatarImage ? (
                  <img src={config.avatarImage} alt={config.honoree} className="h-80 w-64 rounded-t-full object-cover sm:h-96 sm:w-72" />
                ) : (
                  <div className="grid h-80 w-64 place-items-center rounded-t-full bg-primary/5 sm:h-96 sm:w-72">
                    <GraduationCap size={88} strokeWidth={1} className="text-primary/40" />
                  </div>
                )}
              </div>
            </div>
            <div className="absolute -bottom-10 -right-8">
              <Seal initials={mono} year={config.classYear} size={96} ribbons={false} text={config.course} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, delay: 0.15 }}
            className="text-center md:text-left"
          >
            <p className="font-caps text-xs tracking-[0.4em] text-accent">UMA MENSAGEM</p>
            <span className="block font-display text-8xl leading-[0.6] text-accent/40">“</span>
            <p className="font-display text-2xl italic leading-relaxed text-ink/85 sm:text-3xl">{config.message}</p>
            <p className="mt-6 font-script text-5xl text-primary">{firstName}</p>
          </motion.div>
        </div>
      </section>

      {/* GALERIA ----------------------------------------------------------- */}
      {config.gallery?.length > 0 && (
        <section className="relative py-20">
          <div className="absolute inset-0 -skew-y-2 bg-primary/[0.04]" />
          <div className="relative">
            <SectionTitle kicker="Minha trajetória" title="Momentos até aqui" subtitle="Arraste para o lado e toque para ampliar" />
            <Gallery items={config.gallery} />
          </div>
        </section>
      )}

      {/* EVENTOS ----------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <SectionTitle kicker="Programação" title="Os momentos que quero dividir com você" />
        <Timeline events={events} honoree={config.honoree} />
      </section>

      {/* FORMULÁRIO -------------------------------------------------------- */}
      <section id="confirmar" className="guilloche relative px-4 py-24 sm:px-6">
        <SectionTitle
          kicker="RSVP"
          title={existing ? 'Sua confirmação' : 'Confirme sua presença'}
          subtitle={config.deadline && !config.closed ? `Por gentileza, responda até ${fmtDate(config.deadline).replace(/^[^,]+, /, '')}` : undefined}
        />
        {canAnswer ? (
          <RsvpForm config={config} invite={invite} inviteToken={token} existing={existing} key={existing?.id || 'new'} />
        ) : (
          <div className="diploma mx-auto flex max-w-xl flex-col items-center gap-3 p-10 text-center">
            <Lock className="text-accent" />
            <p className="font-display text-xl">
              {config.closed ? 'O prazo para confirmação foi encerrado.' : 'As confirmações estão disponíveis apenas pelo seu link de convite individual.'}
            </p>
          </div>
        )}
      </section>

      <footer className="flex flex-col items-center gap-4 bg-primary px-6 py-14 text-center text-surface">
        <Seal initials={mono} year={config.classYear} size={84} ribbons={false} spin={false} text={config.course} />
        <p className="font-script text-4xl">{config.honoree}</p>
        <p className="font-caps text-xs tracking-[0.35em] opacity-70">
          {[config.course, config.institution, `TURMA ${config.classYear}`].filter(Boolean).join(' · ').toUpperCase()}
        </p>
        <Link
          to="/admin"
          className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-surface/25 px-4 py-1.5 text-xs opacity-60 transition hover:border-accent hover:text-accent hover:opacity-100"
        >
          <LockKeyhole size={13} /> Área do formando
        </Link>
      </footer>
    </main>
  )
}

function SectionTitle({ kicker, title, subtitle }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="mb-14 text-center"
    >
      <p className="font-caps text-xs tracking-[0.45em] text-accent">{kicker.toUpperCase()}</p>
      <h2 className="mx-auto mt-3 max-w-2xl font-display text-4xl font-semibold text-primary sm:text-5xl">{title}</h2>
      <Divider className="mx-auto mt-5 max-w-[220px]" />
      {subtitle && <p className="mt-4 text-ink/60">{subtitle}</p>}
    </motion.header>
  )
}

function ErrorScreen({ message }) {
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div className="glass max-w-md rounded-3xl p-10">
        <GraduationCap className="mx-auto mb-4 text-primary" size={48} />
        <h1 className="font-display text-3xl">Ops!</h1>
        <p className="mt-2 text-ink/70">{message}</p>
      </div>
    </div>
  )
}
