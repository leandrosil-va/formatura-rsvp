import { AnimatePresence, motion } from 'framer-motion'
import ReactECharts from 'echarts-for-react'
import 'echarts-liquidfill'
import CountUp from 'react-countup'
import { Clock, Expand, HeartHandshake, MessageCircleHeart, RefreshCw, UserCheck, UserX, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import EventIcon from '../../components/EventIcon'
import { computeStats } from '../../lib/stats'
import { cx, dayjs, fromNow, initials } from '../../lib/utils'

const page = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { staggerChildren: 0.07 } },
  exit: { opacity: 0, y: -16 },
}
const item = { initial: { opacity: 0, y: 24, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } } }

const alpha = (hex, a) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

export default function Dashboard({ config, rsvps, guests, reload, updatedAt }) {
  const s = useMemo(() => computeStats(config, rsvps, guests), [config, rsvps, guests])
  const t = config.theme
  const rootRef = useRef(null)
  const [spinning, setSpinning] = useState(false)

  const refresh = async () => {
    setSpinning(true)
    await reload()
    setSpinning(false)
  }

  const kpis = [
    { label: 'Respostas recebidas', value: s.totalResponses, Icon: Users },
    { label: 'Vão a pelo menos um evento', value: s.attendingAny, Icon: UserCheck, highlight: true },
    { label: 'Não poderão ir', value: s.decliningAll, Icon: UserX },
    guests.length
      ? { label: 'Convites sem resposta', value: s.pendingGuests.length, Icon: Clock, suffix: ` / ${guests.length}` }
      : { label: 'Maior público em um evento', value: s.peakPeople, Icon: HeartHandshake },
  ]

  return (
    <motion.div ref={rootRef} variants={page} initial="initial" animate="animate" exit="exit" className="space-y-6 bg-bg/0 [&:fullscreen]:overflow-auto [&:fullscreen]:bg-bg [&:fullscreen]:p-8">
      {/* Cabeçalho ---------------------------------------------------------- */}
      <motion.div variants={item} className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">Painel ao vivo</p>
          <h1 className="font-display text-4xl font-semibold text-primary sm:text-5xl">Quem vem celebrar com você</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-2 rounded-full bg-ink/5 px-3 py-2 text-xs text-ink/60">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Atualizado {updatedAt ? dayjs(updatedAt).format('HH:mm:ss') : '—'}
          </span>
          <button onClick={refresh} className="btn btn-ghost px-3 py-2" title="Atualizar">
            <RefreshCw size={16} className={spinning ? 'animate-spin' : ''} />
          </button>
          <button onClick={() => rootRef.current?.requestFullscreen?.()} className="btn btn-ghost px-3 py-2 text-sm" title="Modo telão">
            <Expand size={16} /> <span className="hidden sm:inline">Telão</span>
          </button>
        </div>
      </motion.div>

      {/* KPIs --------------------------------------------------------------- */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(({ label, value, Icon, highlight, suffix }) => (
          <motion.div
            key={label}
            variants={item}
            whileHover={{ y: -4 }}
            className={cx('glass relative overflow-hidden rounded-3xl p-5', highlight && 'ring-glow')}
          >
            <Icon className="mb-4 text-primary" size={22} />
            <div className="font-caps text-4xl font-semibold tabular-nums text-primary sm:text-5xl">
              <CountUp end={value} duration={1.6} preserveValue />
              {suffix && <span className="text-xl text-ink/40">{suffix}</span>}
            </div>
            <p className="mt-1 text-sm text-ink/60">{label}</p>
            <div className="pointer-events-none absolute -bottom-12 -right-12 h-32 w-32 rounded-full bg-primary/10 blur-2xl" />
          </motion.div>
        ))}
      </div>

      {/* Eventos (liquid fill) ---------------------------------------------- */}
      <div className={cx('grid gap-4', s.events.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2')}>
        {s.events.map((ev) => (
          <motion.div key={ev.id} variants={item} className="glass rounded-3xl p-5">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-accent/15 text-accent">
                <EventIcon name={ev.icon} size={20} />
              </div>
              <div>
                <p className="font-semibold">{ev.name}</p>
                <p className="text-xs text-ink/50">{ev.date ? dayjs(ev.date).format('DD/MM · HH:mm') : 'sem data'}</p>
              </div>
            </div>
            <LiquidGauge ev={ev} theme={t} />
            <div className="grid grid-cols-3 gap-2 text-center">
              <Mini label="pessoas" value={ev.yesPeople} strong />
              <Mini label="confirmações" value={ev.yesResponses} />
              <Mini label="recusas" value={ev.noResponses} />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Gráficos ----------------------------------------------------------- */}
      <div className="grid gap-4 lg:grid-cols-5">
        <motion.div variants={item} className="glass rounded-3xl p-5 lg:col-span-3">
          <ChartTitle title="Respostas ao longo do tempo" hint="acumulado de respostas" />
          {s.timeline.length ? <TimelineChart data={s.timeline} theme={t} /> : <Empty />}
        </motion.div>
        <motion.div variants={item} className="glass rounded-3xl p-5 lg:col-span-2">
          <ChartTitle title="Pessoas por evento" hint="pessoas confirmadas" />
          <EventsBar events={s.events} theme={t} />
        </motion.div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <motion.div variants={item} className="glass rounded-3xl p-5 lg:col-span-2">
          <ChartTitle title="Tamanho dos grupos" hint="pessoas por confirmação (maior evento de cada resposta)" />
          {rsvps.length ? <GroupSizeChart rsvps={rsvps} theme={t} /> : <Empty />}
        </motion.div>
        <motion.div variants={item} className="glass rounded-3xl p-5 lg:col-span-3">
          <ChartTitle title="Mural de recados" hint={`${s.messages.length} mensagens`} Icon={MessageCircleHeart} />
          <MessageWall messages={s.messages} />
        </motion.div>
      </div>

      {/* Feed ao vivo ------------------------------------------------------- */}
      <motion.div variants={item} className="glass rounded-3xl p-5">
        <ChartTitle title="Últimas respostas" hint="em tempo real" />
        {s.recent.length ? (
          <ul className="space-y-2">
            <AnimatePresence initial={false}>
              {s.recent.slice(0, 12).map((r) => (
                <motion.li
                  key={r.id + r.updatedAt}
                  layout
                  initial={{ opacity: 0, x: -30, backgroundColor: alpha(t.primary, 0.25) }}
                  animate={{ opacity: 1, x: 0, backgroundColor: alpha(t.primary, 0) }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8 }}
                  className="flex flex-wrap items-center gap-3 rounded-2xl px-3 py-2.5"
                >
                  <Avatar name={r.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {r.name}
                      {r.source === 'invite' && <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-[0.65rem] font-bold uppercase text-accent">convite</span>}
                    </p>
                    <p className="text-xs text-ink/50">{fromNow(r.updatedAt)}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {s.events.map((ev) => {
                      const x = r.responses[ev.id]
                      if (!x) return null
                      return (
                        <span
                          key={ev.id}
                          title={ev.name}
                          className={cx(
                            'flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
                            x.attending ? 'bg-accent/15 text-accent' : 'bg-ink/5 text-ink/40 line-through',
                          )}
                        >
                          <EventIcon name={ev.icon} size={12} />
                          {x.attending ? x.count : '—'}
                        </span>
                      )
                    })}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <Empty text="Assim que alguém responder, aparece aqui com festa 🎉" />
        )}
      </motion.div>
    </motion.div>
  )
}

/* ---------------------------------------------------------------------------- */

function Mini({ label, value, strong }) {
  return (
    <div className="rounded-xl bg-bg/40 py-2">
      <div className={cx('font-caps text-xl font-semibold tabular-nums', strong ? 'text-accent' : 'text-primary')}>
        <CountUp end={value} duration={1.4} preserveValue />
      </div>
      <div className="text-[0.65rem] uppercase tracking-wider text-ink/50">{label}</div>
    </div>
  )
}

function ChartTitle({ title, hint, Icon }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-2">
      <h3 className="flex items-center gap-2 font-semibold">
        {Icon && <Icon size={18} className="text-primary" />} {title}
      </h3>
      {hint && <span className="text-xs text-ink/45">{hint}</span>}
    </div>
  )
}

function Empty({ text = 'Sem dados ainda' }) {
  return <div className="grid h-56 place-items-center text-sm text-ink/40">{text}</div>
}

function Avatar({ name }) {
  return (
    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-surface">
      {initials(name)}
    </div>
  )
}

const axisCommon = (t) => ({
  axisLine: { lineStyle: { color: alpha(t.text, 0.15) } },
  axisLabel: { color: alpha(t.text, 0.55), fontFamily: 'Manrope' },
  splitLine: { lineStyle: { color: alpha(t.text, 0.07) } },
  axisTick: { show: false },
})

const tooltip = (t) => ({
  backgroundColor: t.surface,
  borderColor: alpha(t.text, 0.15),
  textStyle: { color: t.text, fontFamily: 'Manrope' },
})

function LiquidGauge({ ev, theme: t }) {
  // Com lotação: ocupação. Sem lotação: % de respostas positivas.
  const answered = ev.yesResponses + ev.noResponses
  const ratio = ev.capacity ? ev.yesPeople / ev.capacity : answered ? ev.yesResponses / answered : 0
  const label = ev.capacity ? `${ev.yesPeople}/${ev.capacity}` : `${Math.round(ratio * 100)}%`
  const sub = ev.capacity ? 'da lotação' : 'disseram sim'

  const option = {
    series: [
      {
        type: 'liquidFill',
        radius: '82%',
        data: [Math.min(ratio, 1), Math.min(ratio, 1) * 0.92],
        color: [alpha(t.primary, 0.55), t.primary],
        backgroundStyle: { color: alpha(t.text, 0.04) },
        outline: { borderDistance: 4, itemStyle: { borderColor: alpha(t.primary, 0.6), borderWidth: 2 } },
        label: {
          formatter: () => `${label}\n{s|${sub}}`,
          fontSize: 30,
          fontFamily: 'Cinzel',
          color: t.text,
          insideColor: t.surface,
          rich: { s: { fontSize: 11, fontFamily: 'Manrope', lineHeight: 22 } },
        },
        waveAnimation: true,
        amplitude: 8,
      },
    ],
  }
  return <ReactECharts option={option} style={{ height: 200 }} opts={{ renderer: 'canvas' }} />
}

function TimelineChart({ data, theme: t }) {
  const option = {
    grid: { left: 36, right: 16, top: 16, bottom: 28 },
    tooltip: { trigger: 'axis', ...tooltip(t), axisPointer: { type: 'line', lineStyle: { color: alpha(t.text, 0.3) } } },
    xAxis: { type: 'category', data: data.map((d) => d.label), boundaryGap: false, ...axisCommon(t), splitLine: { show: false } },
    yAxis: { type: 'value', minInterval: 1, ...axisCommon(t), axisLine: { show: false } },
    series: [
      {
        name: 'Respostas (acumulado)',
        type: 'line',
        smooth: 0.35,
        data: data.map((d) => d.total),
        symbol: 'circle',
        symbolSize: 8,
        showSymbol: data.length < 30,
        lineStyle: { width: 2, color: t.accent },
        itemStyle: { color: t.accent, borderColor: t.surface, borderWidth: 2 },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: alpha(t.accent, 0.35) },
              { offset: 1, color: alpha(t.accent, 0) },
            ],
          },
        },
        animationDuration: 1800,
        animationEasing: 'cubicOut',
      },
    ],
  }
  return <ReactECharts option={option} style={{ height: 260 }} notMerge />
}

function EventsBar({ events, theme: t }) {
  const option = {
    grid: { left: 8, right: 40, top: 8, bottom: 8, containLabel: true },
    tooltip: { trigger: 'item', ...tooltip(t), formatter: (p) => `${p.name}<br/><b>${p.value}</b> pessoas` },
    xAxis: { type: 'value', minInterval: 1, ...axisCommon(t), axisLabel: { show: false }, splitLine: { show: false } },
    yAxis: { type: 'category', data: events.map((e) => e.name), inverse: true, ...axisCommon(t), axisLine: { show: false } },
    series: [
      {
        type: 'bar',
        data: events.map((e) => e.yesPeople),
        barWidth: 22,
        showBackground: true,
        backgroundStyle: { color: alpha(t.text, 0.04), borderRadius: 4 },
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: {
            type: 'linear', x: 0, y: 0, x2: 1, y2: 0,
            colorStops: [
              { offset: 0, color: alpha(t.accent, 0.5) },
              { offset: 1, color: t.accent },
            ],
          },
        },
        label: { show: true, position: 'right', color: t.text, fontFamily: 'Cinzel', fontSize: 16 },
        animationDelay: (i) => i * 180,
        animationDuration: 1400,
        animationEasing: 'elasticOut',
      },
    ],
  }
  return <ReactECharts option={option} style={{ height: 260 }} notMerge />
}

function GroupSizeChart({ rsvps, theme: t }) {
  const buckets = { '1': 0, '2': 0, '3': 0, '4': 0, '5+': 0 }
  for (const r of rsvps) {
    const max = Math.max(0, ...Object.values(r.responses).map((x) => (x.attending ? x.count : 0)))
    if (!max) continue
    buckets[max >= 5 ? '5+' : String(max)]++
  }
  const data = Object.entries(buckets)
    .filter(([, v]) => v)
    .map(([k, v]) => ({ name: k === '1' ? '1 pessoa' : `${k} pessoas`, value: v }))
  if (!data.length) return <Empty />

  // Um único matiz (magnitude ordinal): do mais claro ao mais intenso
  const steps = [0.35, 0.5, 0.65, 0.8, 1]
  const option = {
    tooltip: { trigger: 'item', ...tooltip(t), formatter: '{b}: <b>{c}</b> ({d}%)' },
    legend: { bottom: 0, textStyle: { color: alpha(t.text, 0.7), fontFamily: 'Manrope' }, icon: 'circle', itemWidth: 8 },
    series: [
      {
        type: 'pie',
        roseType: 'radius',
        radius: ['18%', '72%'],
        center: ['50%', '45%'],
        data: data.map((d, i) => ({ ...d, itemStyle: { color: alpha(t.accent, steps[i] ?? 1) } })),
        itemStyle: { borderColor: t.surface, borderWidth: 2, borderRadius: 4 },
        label: { color: t.text, fontFamily: 'Manrope', formatter: '{c}' },
        labelLine: { lineStyle: { color: alpha(t.text, 0.3) } },
        animationType: 'scale',
        animationEasing: 'elasticOut',
        animationDuration: 1600,
      },
    ],
  }
  return <ReactECharts option={option} style={{ height: 280 }} notMerge />
}

function MessageWall({ messages }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (messages.length < 2) return
    const id = setInterval(() => setI((x) => (x + 1) % messages.length), 7000)
    return () => clearInterval(id)
  }, [messages.length])

  if (!messages.length) return <Empty text="Os recados dos convidados aparecem aqui 💌" />
  const m = messages[i % messages.length]

  return (
    <div className="relative flex h-[280px] flex-col justify-between">
      <AnimatePresence mode="wait">
        <motion.blockquote
          key={i}
          initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -20, filter: 'blur(8px)' }}
          transition={{ duration: 0.6 }}
          className="flex flex-1 flex-col justify-center"
        >
          <span className="font-display text-7xl leading-none text-accent/50">“</span>
          <p className="-mt-6 line-clamp-5 font-display text-xl italic leading-relaxed sm:text-2xl">{m.message}</p>
          <footer className="mt-4 flex items-center gap-3">
            <Avatar name={m.name} />
            <div>
              <p className="font-semibold">{m.name}</p>
              <p className="text-xs text-ink/50">{fromNow(m.at)}</p>
            </div>
          </footer>
        </motion.blockquote>
      </AnimatePresence>
      {messages.length > 1 && (
        <div className="flex justify-center gap-1.5 pt-3">
          {messages.slice(0, 12).map((_, k) => (
            <button
              key={k}
              onClick={() => setI(k)}
              className={cx('h-1.5 rounded-full transition-all', k === i % messages.length ? 'w-6 bg-primary' : 'w-1.5 bg-ink/20')}
              aria-label={`Recado ${k + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  )
}
