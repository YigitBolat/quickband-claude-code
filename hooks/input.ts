// What stands around the input box: the saved prompts as chips and as ";" shortcuts, the example line of an empty
// box and the status line. Pure: text in, text out.
import { fold } from './find'
import type { Lang } from './i18n'

export type Saved = { ad: string; metin: string }

// whether this Enter would send what is in the box: with a modifier, or bound to a new line, it does not
export const isSendEnter = (e: { ctrl?: true; shift?: true; meta?: true; action?: string }): boolean =>
  !e.ctrl && !e.shift && !e.meta && e.action !== 'chat:newline'

const LABEL_MAX = 24

const cut = (s: string, room: number) => {
  const chars = Array.from(s)
  return chars.length <= room ? s : `${chars.slice(0, Math.max(0, room - 1)).join('')}…`
}

// as many prompts as one row holds: a chip is its name in brackets, with a blank after it
export function chips(prompts: readonly Saved[], columns: number): { label: string; prompt: Saved }[] {
  const out: { label: string; prompt: Saved }[] = []
  let used = 0
  for (const p of prompts) {
    const label = cut(p.ad.replace(/\s+/g, ' ').trim(), LABEL_MAX)
    const width = Array.from(label).length + 5
    if (label === '' || used + width > columns) break
    out.push({ label, prompt: p })
    used += width
  }
  return out
}

// "Testleri çalıştır" -> "testleri-calistir": what you type after ";"
export const slug = (name: string): string => fold(name).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// the rows for a word starting with ";": the prompts whose name holds what follows
export function shortcuts(prompts: readonly Saved[], token: string): { text: string; label: string; description: string }[] {
  if (!token.startsWith(';')) return []
  const q = slug(token.slice(1))
  if (q === '' && token.length > 1) return [] // ";)" asks for nothing
  return prompts
    .map(p => ({ p, s: slug(p.ad) }))
    .filter(x => x.s !== '' && x.s.includes(q))
    .sort((a, b) => Number(b.s.startsWith(q)) - Number(a.s.startsWith(q)))
    .slice(0, 8)
    .map(({ p, s }) => ({ text: p.metin, label: `;${s}`, description: cut(p.metin.replace(/\s+/g, ' ').trim(), 60) }))
}

const EXAMPLES: Readonly<Record<Lang, readonly string[]>> = {
  tr: [
    'Bugün ne yapalım?',
    'Bir şey sor ya da iste…',
    '; yazınca kayıtlı istemlerin gelir',
    'Aklındaki işi bir cümleyle yaz',
    'Nereden başlayalım?',
    'Sağdaki panelden mini sohbet açabilirsin',
  ],
  en: [
    'What shall we do today?',
    'Ask or request anything…',
    'Type ; for your saved prompts',
    'Write the job in one sentence',
    'Where do we start?',
    'The side panel has a small chat too',
  ],
}

// one line per conversation, the same one for as long as it lasts
export function placeholderFor(seed: string, lang: Lang): string {
  const list = EXAMPLES[lang]
  let n = 0
  for (const c of seed) n = (n * 31 + c.charCodeAt(0)) % 100_003
  return list[n % list.length]!
}

export type StatusInfo = { branch: string | null; changed: number; context: number | null; five: number | null; took: string }

// the parts that are known, in one line
export function statusText(i: StatusInfo, words: { context: (p: number) => string; five: (p: number) => string }): string {
  const parts: string[] = []
  if (i.branch) parts.push(`⎇ ${cut(i.branch, 30)}${i.changed > 0 ? ` ● ${i.changed}` : ''}`)
  if (i.context !== null) parts.push(words.context(Math.round(i.context)))
  if (i.five !== null) parts.push(words.five(Math.round(i.five)))
  if (i.took) parts.push(`✓ ${i.took}`)
  return parts.join(' · ')
}
