// Landing page: Vellum components, the color scheme switch shared with the demo, copy buttons.
import { init, setTheme, copyText, fillIcon } from './vellum/vellum.js'

const SCHEMES = ['dark', 'light', 'auto']
const SCHEME_ICONS = {
  auto: 'M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zm1-17.93c3.94.49 7 3.85 7 7.93s-3.05 7.44-7 7.93V4.07z',
  light: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM2 13h2a1 1 0 0 0 0-2H2a1 1 0 0 0 0 2zm18 0h2a1 1 0 0 0 0-2h-2a1 1 0 0 0 0 2zM11 2v2a1 1 0 0 0 2 0V2a1 1 0 0 0-2 0zm0 18v2a1 1 0 0 0 2 0v-2a1 1 0 0 0-2 0zM5.99 4.58a1 1 0 0 0-1.41 1.41l1.06 1.06a1 1 0 0 0 1.41-1.41L5.99 4.58zm12.37 12.37a1 1 0 0 0-1.41 1.41l1.06 1.06a1 1 0 0 0 1.41-1.41l-1.06-1.06zm1.06-10.96a1 1 0 0 0-1.41-1.41l-1.06 1.06a1 1 0 0 0 1.41 1.41l1.06-1.06zM7.05 18.36a1 1 0 0 0-1.41-1.41l-1.06 1.06a1 1 0 0 0 1.41 1.41l1.06-1.06z',
  dark: 'M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26 5.4 5.4 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z',
}

// Scheme: absent = dark (the theme's default), "light", or "auto" (the system's), as the demo's enhancer.
const button = document.querySelector('.site-scheme')
const stored = () => { try { return localStorage.getItem('pv-scheme') || 'dark' } catch { return 'dark' } }
let scheme = stored()
function show(value) {
  scheme = value
  setTheme(value === 'auto' ? null : value)
  button.querySelector('path').setAttribute('d', SCHEME_ICONS[value])
  button.title = `Color scheme: ${value} (click to change)`
  button.setAttribute('aria-label', button.title)
}
button.addEventListener('click', () => {
  const next = SCHEMES[(SCHEMES.indexOf(scheme) + 1) % SCHEMES.length]
  try { next === 'dark' ? localStorage.removeItem('pv-scheme') : localStorage.setItem('pv-scheme', next) } catch {}
  show(next)
})
addEventListener('storage', (event) => { if (event.key === 'pv-scheme' || event.key === null) show(stored()) })
show(scheme)

// Copy buttons: command="--copy" commandfor="<code id>"; the bubble next to the button is the live region.
const timers = new WeakMap()
let lastMessage = ''
function setIcon(svg, name) {
  svg.replaceChildren()
  svg.setAttribute('data-v-icon', name)
  fillIcon(svg)
}
async function copy(copyButton, target) {
  const ok = await copyText(target.innerText.trim())
  const tip = copyButton.nextElementSibling, svg = copyButton.querySelector('svg')
  clearTimeout(timers.get(copyButton))
  copyButton.removeAttribute('data-copied')
  copyButton.removeAttribute('data-failed')
  let message = ok ? 'Copied' : 'Copy failed'
  if (message === lastMessage) message += ' '
  lastMessage = message
  tip.textContent = ''
  copyButton.setAttribute(ok ? 'data-copied' : 'data-failed', '')
  setIcon(svg, ok ? 'check' : 'content_copy')
  requestAnimationFrame(() => (tip.textContent = message))
  timers.set(copyButton, setTimeout(() => {
    copyButton.removeAttribute('data-copied')
    copyButton.removeAttribute('data-failed')
    setIcon(svg, 'content_copy')
    tip.textContent = ''
  }, 2000))
}
if ('CommandEvent' in window) {
  document.addEventListener('command', (event) => { if (event.command === '--copy') copy(event.source, event.target) }, true)
} else {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented) return
    const copyButton = event.target.closest('button[command="--copy"]')
    const target = copyButton && document.getElementById(copyButton.getAttribute('commandfor'))
    if (target) copy(copyButton, target)
  })
}

// Before/after: the range input holds the divider's position (keyboard, assistive tech). A mouse moves it by
// hovering the picture; a finger or a pen drags it sideways or taps where it goes, and still scrolls vertically.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
for (const compare of document.querySelectorAll('.compare')) {
  const stage = compare.querySelector('.compare__stage'), range = compare.querySelector('.compare__range')
  let touch = null // the finger or pen on the picture: where it went down, and whether it moves sideways
  const set = (percent) => {
    percent = Math.min(100, Math.max(0, percent))
    range.value = Math.round(percent)
    range.setAttribute('aria-valuetext', `${range.value}% default theme, ${100 - range.value}% Vellum`)
    compare.style.setProperty('--pos', percent / 100)
  }
  // The thumb's center travels from half a thumb to the stage's width minus half a thumb, as the divider does.
  const at = ({ clientX }) => {
    const rect = stage.getBoundingClientRect(), knob = range.offsetHeight
    return ((clientX - rect.left - knob / 2) / (rect.width - knob)) * 100
  }
  const stopHint = () => compare.classList.remove('is-hinting')
  stage.addEventListener('pointerdown', (event) => {
    stopHint()
    if (event.pointerType === 'mouse' || !event.isPrimary) return
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY, sideways: false }
    stage.setPointerCapture(event.pointerId)
  })
  stage.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') return set(at(event))
    if (event.pointerId !== touch?.id) return
    if (!touch.sideways) {
      // The first 8px decide: sideways moves the divider, anything else is left to the page's vertical scroll.
      const dx = Math.abs(event.clientX - touch.x), dy = Math.abs(event.clientY - touch.y)
      if (Math.max(dx, dy) < 8) return
      if (dy >= dx) return void (touch = null)
      touch.sideways = true
      compare.classList.add('is-dragging')
    }
    set(at(event))
  })
  // A tap moves the divider where it lands.
  stage.addEventListener('pointerup', (event) => { if (event.pointerId === touch?.id && !touch.sideways) set(at(event)) })
  // Also after pointercancel, when the browser took the gesture as a scroll.
  stage.addEventListener('lostpointercapture', () => { touch = null; compare.classList.remove('is-dragging') })
  stage.addEventListener('pointerenter', stopHint)
  range.addEventListener('focus', stopHint)
  range.addEventListener('input', () => set(range.valueAsNumber))
  // Once, a sweep that shows the picture moves; not with reduced motion, nor where --pos cannot be animated.
  if (window.CSS?.registerProperty && !reduceMotion.matches) {
    compare.addEventListener('animationend', stopHint)
    compare.classList.add('is-hinting')
  }
}

init(document)
