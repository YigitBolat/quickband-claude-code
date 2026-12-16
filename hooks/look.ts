// Pure helpers for how quickband looks: spinner words, the "took" line, pixel art, the user's
// logo and the greeting. No JSX and no `$`, so every rule here is testable on its own.
import type { Lang } from './i18n'

// The stock lines the "edit" button writes into the settings file, for you to change. Shown as `${word}…`,
// so none of these ends in a dot.
export const WORDS: Record<Lang, readonly string[]> = {
  tr: [
    'Düşünüyorum',
    'Çay demliyorum',
    'Parçaları birleştiriyorum',
    'İnce ayar yapıyorum',
    'Fikirleri tartıyorum',
    'Satır satır okuyorum',
    'Kahvemi yudumluyorum',
    'Notlarımı topluyorum',
    'Düğümleri çözüyorum',
    'Haritayı açıyorum',
    'İpuçlarını izliyorum',
    'Kafamda deniyorum',
    'Taslak çiziyorum',
    'Zemini yokluyorum',
    'Bulmacayı çözüyorum',
    'Mercek takıyorum',
    'Detaylara dalıyorum',
    'Seçenekleri eliyorum',
    'Kelimeleri diziyorum',
    'Gözümü kısıp bakıyorum',
    'Pencereyi aralıyorum',
    'Kolları sıvıyorum',
    'Çarkları döndürüyorum',
    'Zihnimi ısıtıyorum',
  ],
  en: [
    'Thinking it over',
    'Brewing some tea',
    'Fitting the pieces together',
    'Fine-tuning',
    'Weighing ideas',
    'Reading line by line',
    'Sipping my coffee',
    'Gathering notes',
    'Untangling knots',
    'Unfolding the map',
    'Following the clues',
    'Trying it in my head',
    'Sketching a draft',
    'Testing the ground',
    'Working the puzzle',
    'Putting on my lens',
    'Diving into details',
    'Narrowing the options',
    'Lining up words',
    'Squinting at it',
    'Opening a window',
    'Rolling up my sleeves',
    'Turning the gears',
    'Warming up my mind',
  ],
}

// Escape sequences first (so their payload does not survive as plain text), then any control char.
const ESCAPES = /\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)?|\u001b\[[0-?]*[ -/]*[@-~]?|\u001b[@-Z\\-_]?/g
const CONTROLS = /[\u0000-\u001f\u007f-\u009f]/g

const clip = (s: string, max: number) => Array.from(s).slice(0, max).join('')

export function readWords(raw: unknown): string[] {
  // One bad entry means the file is not what we expect, so use the defaults rather than guess.
  if (!Array.isArray(raw) || raw.some(w => typeof w !== 'string')) return []
  const out: string[] = []
  for (const w of raw as string[]) {
    const clean = (s: string) => s.replace(/[\s.…]+$/u, '')
    const one = clean(clip(clean(w.replace(ESCAPES, ' ').replace(CONTROLS, ' ').replace(/\s+/g, ' ').trim()), 40))
    if (one) out.push(one)
    if (out.length >= 50) break
  }
  return out
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

export function wordFor(seed: number, words: readonly string[]): string {
  const n = words.length
  if (n === 0) return ''
  // Walk the list with a step coprime to its length: the order looks shuffled, yet two
  // neighbouring seeds never land on the same word (step is not a multiple of n).
  let step = Math.max(1, Math.round(n * 0.618))
  while (gcd(step, n) !== 1) step++
  const s = Number.isFinite(seed) ? Math.floor(seed) : 0
  const at = ((((s % n) + n) % n) * step) % n
  return words[at]!
}

export function tookText(ms: number, lang: Lang): string {
  const total = Number.isFinite(ms) && ms > 0 ? Math.max(1, Math.floor(ms / 1000)) : 1
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const u = lang === 'tr' ? { h: 'sa', m: 'dk', s: 'sn', sp: ' ' } : { h: 'h', m: 'm', s: 's', sp: '' }
  const part = (v: number, unit: string) => `${v}${u.sp}${unit}`
  const parts =
    h > 0
      ? [part(h, u.h), ...(m > 0 ? [part(m, u.m)] : [])]
      : m > 0
        ? [part(m, u.m), ...(s > 0 ? [part(s, u.s)] : [])]
        : [part(s, u.s)]
  return parts.join(' ')
}

export type Run = { text: string; color?: string; backgroundColor?: string }

export function drawPixels(rows: readonly string[], palette: Readonly<Record<string, string>>): Run[][] {
  const grid = rows.map(r => Array.from(r))
  const width = Math.max(0, ...grid.map(r => r.length))
  const at = (y: number, x: number): string | undefined => {
    const key = grid[y]?.[x]
    if (key === undefined || key === '.' || key === ' ') return undefined
    if (!Object.prototype.hasOwnProperty.call(palette, key)) return undefined
    const c = palette[key]
    return typeof c === 'string' && c !== '' ? c : undefined
  }
  const out: Run[][] = []
  for (let y = 0; y < grid.length; y += 2) {
    const line: Run[] = []
    for (let x = 0; x < width; x++) {
      const top = at(y, x)
      const bottom = at(y + 1, x)
      // Terminal.app (with line spacing) draws a block glyph a little low in its cell and lets the background show
      // above it: so one colour is all background, and of two the upper one stands behind a lower half block.
      let cell: Run
      if (top === undefined && bottom === undefined) cell = { text: ' ' }
      else if (bottom === undefined) cell = { text: '▀', color: top }
      else if (top === undefined) cell = { text: '▄', color: bottom }
      else if (top === bottom) cell = { text: ' ', backgroundColor: top }
      else cell = { text: '▄', color: bottom, backgroundColor: top }
      const last = line[line.length - 1]
      if (last && last.color === cell.color && last.backgroundColor === cell.backgroundColor) last.text += cell.text
      else line.push(cell)
    }
    out.push(line)
  }
  return out
}

/** The same row in as few pieces as can be: a blank shows no ink, so it goes with a neighbour on the same ground. */
export function joined(row: readonly Run[]): Run[] {
  const out: Run[] = []
  for (const r of row) {
    const last = out[out.length - 1]
    const isBlank = r.text.trim() === ''
    const wasBlank = last !== undefined && last.text.trim() === ''
    if (last === undefined || last.backgroundColor !== r.backgroundColor || (last.color !== r.color && !isBlank && !wasBlank)) {
      out.push({ ...r })
      continue
    }
    last.text += r.text
    if (wasBlank && !isBlank) {
      if (r.color === undefined) delete last.color
      else last.color = r.color
    }
  }
  return out
}

/** The columns `from` up to `to` of every row; each sign is one column wide. */
export const cutRows = (rows: readonly (readonly Run[])[], from: number, to: number): Run[][] =>
  rows.map(row => {
    let at = 0
    const out: Run[] = []
    for (const r of row) {
      const signs = Array.from(r.text)
      const text = signs.slice(Math.max(0, from - at), Math.max(0, to - at)).join('')
      at += signs.length
      if (text !== '') out.push({ ...r, text })
    }
    return out
  })

export function readLogo(raw: unknown): string[] | null {
  let lines: string[]
  if (typeof raw === 'string') lines = [raw]
  else if (Array.isArray(raw) && raw.every(l => typeof l === 'string')) lines = raw as string[]
  else return null
  const cleaned = lines
    .join('\n')
    .replace(ESCAPES, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(l => clip(l.replace(/\t/g, '  ').replace(CONTROLS, '').trimEnd(), 60).trimEnd())
  while (cleaned.length && cleaned[0] === '') cleaned.shift()
  while (cleaned.length && cleaned[cleaned.length - 1] === '') cleaned.pop()
  const out = cleaned.slice(0, 8)
  return out.length ? out : null
}

export function greeting(hour: number, lang: Lang): string {
  const h = Number.isFinite(hour) ? ((Math.floor(hour) % 24) + 24) % 24 : 12
  const part = h >= 5 && h < 12 ? 0 : h >= 12 && h < 18 ? 1 : h >= 18 && h < 22 ? 2 : 3
  return (
    lang === 'tr'
      ? ['Günaydın', 'İyi günler', 'İyi akşamlar', 'İyi geceler']
      : ['Good morning', 'Good afternoon', 'Good evening', 'Hello, night owl']
  )[part]!
}
