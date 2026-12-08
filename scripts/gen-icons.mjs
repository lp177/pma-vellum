// Turn the upstream icon rules that use an SVG background into masks painted with currentColor,
// so the monochrome Bootstrap Icons follow the text color (dark mode, links, toolbar).
// Usage: node scripts/gen-icons.mjs upstream/bootstrap-5.2.3/scss/_icons.scss > build/_icons-tinted.scss
import { readFileSync } from 'node:fs'

const scss = readFileSync(process.argv[2], 'utf8')
const rules = []
for (const [, selectors, body] of scss.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const svg = body.match(/background-image:\s*url\((['"]?)([^'")]+\.svg)\1\)/)
  if (!svg) continue
  const url = svg[2]
  rules.push(`${selectors.trim()} {
  background: currentColor;
  -webkit-mask: url('${url}') center / contain no-repeat;
  mask: url('${url}') center / contain no-repeat;
}`)
}
process.stdout.write(rules.join('\n') + '\n')
