import confetti from 'canvas-confetti'

const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim()

/** Chuva de confete nas cores do tema por ~2,5 s */
export function celebrate(duration = 2500) {
  const colors = [css('--primary'), css('--accent'), '#ffffff']
  const end = Date.now() + duration
  ;(function frame() {
    confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors })
    confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors })
    if (Date.now() < end) requestAnimationFrame(frame)
  })()
  // Chapéus voando 🎓
  const cap = confetti.shapeFromText ? confetti.shapeFromText({ text: '🎓', scalar: 2.4 }) : null
  confetti({
    particleCount: 26,
    spread: 110,
    startVelocity: 48,
    origin: { y: 0.6 },
    scalar: 2.4,
    ...(cap ? { shapes: [cap] } : { colors }),
  })
}

/** Estouro curto (para novas confirmações no dashboard) */
export function pop(x = 0.5, y = 0.3) {
  confetti({ particleCount: 70, spread: 80, origin: { x, y }, colors: [css('--primary'), css('--accent'), '#fff'] })
}
