/**
 * primary = cor institucional (botões, títulos, números)
 * accent  = metal (dourado) usado em selo, molduras e detalhes
 */
export const THEME_PRESETS = {
  marfim: {
    label: 'Marfim & Marinho',
    background: '#f7f2e7',
    surface: '#ffffff',
    primary: '#14284b',
    accent: '#b8893b',
    text: '#1a2238',
  },
  esmeralda: {
    label: 'Esmeralda',
    background: '#f4f3ea',
    surface: '#ffffff',
    primary: '#0f4d3c',
    accent: '#b38a3e',
    text: '#17261f',
  },
  bordo: {
    label: 'Bordô',
    background: '#f8f1ea',
    surface: '#ffffff',
    primary: '#6b1d2e',
    accent: '#b8893b',
    text: '#2a1a1e',
  },
  grafite: {
    label: 'Grafite',
    background: '#f5f3ee',
    surface: '#ffffff',
    primary: '#1d1d1f',
    accent: '#a8803a',
    text: '#1d1d1f',
  },
  'noite-dourada': {
    label: 'Noite (escuro)',
    background: '#0a0f1f',
    surface: '#121a33',
    primary: '#e3b341',
    accent: '#d9b25f',
    text: '#f5f1e6',
  },
}

const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export const isDark = (theme) => luminance(theme?.background || '#ffffff') < 0.2

export function applyTheme(theme) {
  if (!theme) return
  const root = document.documentElement
  root.style.setProperty('--bg', theme.background)
  root.style.setProperty('--surface', theme.surface)
  root.style.setProperty('--primary', theme.primary)
  root.style.setProperty('--accent', theme.accent)
  root.style.setProperty('--text', theme.text)
  root.dataset.mode = isDark(theme) ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.background)
}
