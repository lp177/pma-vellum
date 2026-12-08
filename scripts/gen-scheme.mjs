// Default color scheme of the theme (dark or auto), from Vellum's dark tokens.
// Usage: node scripts/gen-scheme.mjs <vellum dark.css> <dark|auto> > build/_scheme.scss
// data-theme on the root: absent = the default, "light" / "dark" = forced, "auto" = the system's choice.
import { readFileSync } from 'node:fs'

const [file, scheme = 'dark'] = process.argv.slice(2)
if (!['dark', 'auto'].includes(scheme)) throw new Error(`default scheme must be dark or auto, not ${scheme}`)
const dark = readFileSync(file, 'utf8').match(/\[data-theme="dark"\]\s*\{([^}]*)\}/)?.[1]
if (!dark) throw new Error(`no [data-theme="dark"] block in ${file}`)

let out = `:root { --pv-scheme-default: ${scheme}; }\n`
out += `@media (prefers-color-scheme: dark) { [data-theme="auto"] {${dark}} }\n`
if (scheme === 'dark') out += `:root:not([data-theme]) {${dark}}\n`
process.stdout.write(out)
