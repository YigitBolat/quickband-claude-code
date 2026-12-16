// Writes themes/*.json from hooks/palette.ts: run `node tools/themes.mjs` after changing a palette.
// `--check` writes nothing and fails when a file differs. Needs Node 22.18 or later (it reads the .ts file itself).
import { readFileSync, writeFileSync } from 'node:fs'
import { PALETTES, themeFile } from '../hooks/palette.ts'

const isCheck = process.argv.includes('--check')
for (const p of Object.values(PALETTES)) {
  if (p.scheme === 'any') continue // Claude Code's own look is its own theme
  const file = new URL(`../themes/${p.id}.json`, import.meta.url)
  const text = JSON.stringify(themeFile(p), null, 2) + '\n'
  if (!isCheck) writeFileSync(file, text)
  else if (readFileSync(file, 'utf-8') !== text) {
    console.error(`themes/${p.id}.json differs from its palette: run node tools/themes.mjs`)
    process.exitCode = 1
  }
}
