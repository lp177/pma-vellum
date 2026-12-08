// Static demo: the links and forms that need a live phpMyAdmin say so instead of leading nowhere.
const note = document.querySelector('.pv-demo-note')
const OFF = 'Not in the static demo: this needs a live phpMyAdmin.'
let timer, last = ''

function tell(text) {
  clearTimeout(timer)
  // A repeated message differs by a no-break space, or some screen readers skip it.
  if (text === last) text += ' '
  last = text
  note.textContent = text
  note.dataset.shown = ''
  timer = setTimeout(() => {
    delete note.dataset.shown
    timer = setTimeout(() => (note.textContent = ''), 400)
  }, 4000)
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('a[data-demo-off]')) return
  event.preventDefault()
  tell(OFF)
})
document.addEventListener('submit', (event) => {
  const form = event.target
  if (!form.matches('[data-demo-off]')) return
  event.preventDefault()
  if (form.dataset.demoTo) location.href = form.dataset.demoTo
  else tell(OFF)
}, true)

// The navigation tree fills the window's height, and its collapser hides it (at first on narrow screens).
const collapser = document.getElementById('pma_navigation_collapser')
function fit() {
  for (const id of ['pma_navigation_tree', 'pma_navigation_tree_content']) {
    const el = document.getElementById(id)
    if (el) el.style.height = `${innerHeight - el.getBoundingClientRect().top}px`
  }
}
function showNavigation(show) {
  document.body.classList.toggle('pv-demo-nav-hidden', !show)
  collapser.textContent = show ? '←' : '→'
  collapser.title = show ? 'Hide panel' : 'Show panel'
  if (show) fit()
}
if (collapser) {
  collapser.setAttribute('role', 'button')
  collapser.tabIndex = 0
  collapser.addEventListener('click', () => showNavigation(document.body.classList.contains('pv-demo-nav-hidden')))
  collapser.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    collapser.click()
  })
  showNavigation(!matchMedia('(max-width: 767.98px)').matches)
  addEventListener('resize', fit)
}
