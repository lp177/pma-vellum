// Default color scheme of the theme (dark or auto), from Vellum's dark tokens.
// Usage: node scripts/gen-scheme.mjs <vellum dark.css> <dark|auto> > build/_scheme.scss
// data-theme on the root: absent = the default, "light" / "dark" = forced, "auto" = the system's choice.
import { readFileSync } from 'node:fs'

const [file, scheme = 'dark'] = process.argv.slice(2)
if (!['dark', 'auto'].includes(scheme)) throw new Error(`default scheme must be dark or auto, not ${scheme}`)
const dark = readFileSync(file, 'utf8').match(/\[data-theme="dark"\]\s*\{([^}]*)\}/)?.[1]
if (!dark) throw new Error(`no [data-theme="dark"] block in ${file}`)

// This theme's own tokens that change with the scheme. jqPlot draws its grid in a canvas: in the dark scheme the canvas
// is inverted then screened over the surface (its cream background disappears, its lines turn light).
// Ink: a role color used for text, pulled toward the text color until it reads at 4.5:1 (WCAG AA) on the surfaces it
// lands on, tinted ones included (selected rows, notices); Vellum's role colors are made for fills and icons. The
// secondary text gets the same treatment: Vellum's reads under 4.5:1 on the page background and on raised surfaces.
// Fill: a role color behind its on-color text (filled buttons), darkened until that text reads at 4.5:1.
const tokens = (vars) => '\n' + Object.entries(vars).map(([name, value]) => `  --${name}: ${value};\n`).join('')
const ink = (mix) => Object.fromEntries(Object.entries(mix).map(([role, p]) =>
  [`pv-ink-${role}`, p === 100 ? `var(--v-${role})` : `color-mix(in oklab, var(--v-${role}) ${p}%, var(--v-text))`]))
const fill = (mix) => Object.fromEntries(Object.entries(mix).map(([role, p]) =>
  [`pv-fill-${role}`, p === 100 ? `var(--v-${role})` : `color-mix(in oklab, var(--v-${role}) ${p}%, black)`]))
const pvLight = tokens({
  'pv-canvas-filter': 'none', 'pv-canvas-blend': 'normal', 'v-text-2': '#696969',
  ...ink({ primary: 100, secondary: 68, success: 68, info: 76, warning: 65, error: 92 }),
  ...fill({ success: 86, info: 91, warning: 83, error: 100 }),
})
const pvDark = tokens({
  'pv-canvas-filter': 'invert(1) hue-rotate(180deg)', 'pv-canvas-blend': 'screen', 'v-text-2': '#bdbdbd',
  ...ink({ primary: 45, secondary: 75, success: 90, info: 90, warning: 100, error: 54 }),
  ...fill({ success: 100, info: 100, warning: 100, error: 88 }),
})

let out = `:root { --pv-scheme-default: ${scheme}; }\n`
out += `:root, [data-theme] {${pvLight}}\n[data-theme="dark"] {${pvDark}}\n`
out += `@media (prefers-color-scheme: dark) { [data-theme="auto"] {${dark}${pvDark}} }\n`
if (scheme === 'dark') out += `:root:not([data-theme]) {${dark}${pvDark}}\n`
process.stdout.write(out)
