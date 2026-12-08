// Replace the literal colors of the upstream phpMyAdmin rules with Vellum tokens, chosen by property role,
// lightness and hue, so that every upstream rule follows the light, dark and custom Vellum themes.
// Usage: node scripts/recolor.mjs build/pma.css > build/pma.recolored.css
import { readFileSync } from 'node:fs'
import postcss from 'postcss'

const KEEP = /console_dark_theme|\.cm-|CodeMirror|jqplot/

const NAMED = { white: '#ffffff', black: '#000000', gray: '#808080', grey: '#808080', silver: '#c0c0c0', red: '#ff0000', blue: '#0000ff', green: '#008000' }
const COLOR = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\b(?:white|black|gray|grey|silver|red|blue|green)\b/gi

function parse(text) {
  let t = NAMED[text.toLowerCase()] ?? text
  let r, g, b, a = 1
  if (t.startsWith('#')) {
    let h = t.slice(1)
    if (h.length <= 4) h = [...h].map((c) => c + c).join('')
    ;[r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
    if (h.length === 8) a = parseInt(h.slice(6, 8), 16) / 255
  } else {
    const n = t.match(/[\d.]+%?/g).map(Number.parseFloat)
    ;[r, g, b] = n
    if (n.length > 3) a = n[3]
  }
  const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255
  const l = (max + min) / 2
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1))
  let h = 0
  if (max !== min) {
    const [R, G, B] = [r, g, b].map((v) => v / 255), d = max - min
    h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4
    h = (h * 60 + 360) % 360
  }
  return { l, s, h, a }
}

const hueToken = ({ h }) =>
  h >= 345 || h < 20 ? 'error' : h < 65 ? 'warning' : h < 170 ? 'success' : h < 290 ? 'primary' : 'secondary'

const withAlpha = (value, a) => (a < 1 ? `color-mix(in srgb, ${value} ${Math.round(a * 100)}%, transparent)` : value)

function foreground(c, darkBackground) {
  if (c.s < 0.15) {
    if (c.l >= 0.85) return darkBackground ? 'var(--v-on-inverse)' : null
    return withAlpha(c.l < 0.3 ? 'var(--v-text)' : 'var(--v-text-2)', c.a)
  }
  return withAlpha(`var(--pv-ink-${hueToken(c)})`, c.a)
}

function background(c) {
  if (c.a < 0.25 && c.l < 0.5) return `color-mix(in srgb, var(--v-text) ${Math.round(c.a * 100)}%, transparent)`
  if (c.a < 1 && c.l < 0.5) return `rgb(var(--v-shadow-rgb) / ${c.a})`
  if (c.s < 0.15 || c.l > 0.95) {
    const token = c.l >= 0.97 ? 'var(--v-surface)' : c.l >= 0.85 ? 'var(--pv-surface-2)' : c.l >= 0.55 ? 'var(--pv-surface-3)' : 'var(--v-inverse)'
    return withAlpha(token, c.a)
  }
  const token = `var(--v-${hueToken(c)})`
  return c.l > 0.75 ? `color-mix(in srgb, ${token} 14%, var(--v-surface))` : withAlpha(token, c.a)
}

function border(c) {
  if (c.s < 0.15) return withAlpha(c.l < 0.25 ? 'var(--v-text-2)' : 'var(--v-divider)', c.a)
  return withAlpha(`var(--v-${hueToken(c)})`, c.a)
}

function shadow(c) {
  if (c.l >= 0.95 && c.s < 0.15) return 'transparent'
  const alpha = c.a < 1 ? c.a : Math.round((0.2 + (1 - c.l) * 0.3) * 100) / 100
  return `rgb(var(--v-shadow-rgb) / ${alpha})`
}

function role(prop) {
  if (/^(color|fill|stroke|caret-color|text-decoration-color)$/.test(prop)) return 'fg'
  if (/^background/.test(prop)) return 'bg'
  if (/^(border|outline|column-rule)/.test(prop)) return 'border'
  if (/shadow$/.test(prop)) return 'shadow'
  return null
}

const plugin = {
  postcssPlugin: 'pma-vellum-recolor',
  Rule(rule) {
    if (KEEP.test(rule.selector)) return
    const darkBackground = rule.nodes.some((d) => d.type === 'decl' && role(d.prop) === 'bg' &&
      [...d.value.matchAll(COLOR)].some(([m]) => { const c = parse(m); return c.l < 0.45 && c.a >= 0.5 }))
    rule.walkDecls((decl) => {
      const kind = role(decl.prop)
      if (!kind || decl.prop.startsWith('--')) return
      decl.value = decl.value.replace(COLOR, (match) => {
        const c = parse(match)
        const mapped = kind === 'fg' ? foreground(c, darkBackground)
          : kind === 'bg' ? background(c) : kind === 'border' ? border(c) : shadow(c)
        return mapped ?? match
      })
    })
  },
}

const css = readFileSync(process.argv[2], 'utf8')
process.stdout.write(postcss([plugin]).process(css, { from: undefined }).css)
