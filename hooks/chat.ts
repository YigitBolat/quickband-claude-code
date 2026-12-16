// The small chat in the side panel: its turns, what is sent to the model, what fits on screen. Pure.
import { cells } from './cards'

export type Turn = { role: 'user' | 'assistant'; text: string; cut?: true } // cut: the answer ran into its limit

export const CHAT_KEEP = 12 // turns remembered and sent along
export const QUESTION_MAX = 20_000 // characters; a longer one is not sent, and the field says so while you type
export const ANSWER_TOKENS = 4000 // about 12,000 characters; the instruction asks for far less
export const MINI_MODELS = ['haiku', 'sonnet', 'opus'] as const
export type MiniModel = (typeof MINI_MODELS)[number]

export const nextModel = (m: string): MiniModel => MINI_MODELS[(MINI_MODELS.indexOf(m as MiniModel) + 1) % MINI_MODELS.length]!

// what a model or a field gave: no escape sequences or control characters, no run of blank lines. A tab stays, as code
// needs it; nothing is cut off here
export function tidy(text: string): string {
  return text
    .replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
}

export function withTurn(turns: readonly Turn[], turn: Turn): Turn[] {
  const all = [...turns, turn].slice(-CHAT_KEEP)
  while (all.length > 0 && all[0]!.role !== 'user') all.shift()
  return all
}

// The model wants a user first, and the two taking turns. A question that got no answer is left out: one that the
// service refuses would have every later one refused with it.
export function apiMessages(turns: readonly Turn[]): { role: 'user' | 'assistant'; content: string }[] {
  const out: { role: 'user' | 'assistant'; content: string }[] = []
  for (const t of turns) {
    const content = t.text.trim()
    if (content === '' || (out.length === 0 && t.role !== 'user')) continue
    const last = out.at(-1)
    if (last && last.role === t.role) last.content = t.role === 'user' ? content : `${last.content}\n${content}`
    else out.push({ role: t.role, content })
  }
  return out
}

// The rows a text takes when drawn `columns` cells wide, broken as the terminal breaks it: between words, and
// inside a word only when it is longer than a row. The engine does not tell, so the mod works it out itself.
export function wrapRows(text: string, columns: number): string[] {
  const width = Math.max(1, columns)
  const out: string[] = []
  for (const line of text.split('\n')) {
    let row = ''
    let used = 0
    const next = () => {
      out.push(row)
      row = ''
      used = 0
    }
    line.split(' ').forEach((word, i) => {
      if (i > 0) {
        if (used >= width) next()
        row += ' '
        used++
      }
      const need = cells(word)
      if (need <= width) {
        if (used > 0 && used + need > width) next()
        row += word
        used += need
        return
      }
      // a word longer than a row starts on this one, unless starting below saves a row
      if (Math.floor((need - 1) / width) < 1 + Math.floor((need - (width - used) - 1) / width)) next()
      for (const c of word) {
        const w = cells(c)
        if (used > 0 && used + w > width) next()
        row += c
        used += w
      }
    })
    out.push(row)
  }
  return out
}

export const FIELD_MIN = 3

// What Claude Code draws beside the field after the word for Enter: how a new line is made. It takes its columns from
// every row of the text. Which of the two it is hangs on the terminal.
const SHIFT_ENTER = new Set(['Apple_Terminal', 'iTerm.app', 'ghostty', 'WezTerm', 'WarpTerminal'])
export const newLineHint = (program: string | undefined, term: string | undefined): string =>
  ` · ${SHIFT_ENTER.has(program ?? '') || term === 'xterm-kitty' ? 'shift+⏎' : '\\⏎'} new line`

// how tall the field may grow: 6 rows in a small panel, a fifth of a taller one, never over a third of it
export const fieldCap = (bodyRows: number) => Math.max(FIELD_MIN, Math.min(Math.floor(bodyRows / 3), Math.max(6, Math.floor(bodyRows / 5))))

// The field as a draft wants it: its height, and how many of the draft's rows stay out of sight above. That
// count is right while the cursor is at the end: the engine does not say where the cursor is.
// `over`: the characters it has too many to be sent.
export function fieldView(draft: string, columns: number, cap: number): { rows: number; above: number; empty: boolean; over: number } {
  const lines = wrapRows(draft, columns).length
  return { rows: Math.max(FIELD_MIN, Math.min(cap, lines)), above: Math.max(0, lines - cap), empty: draft === '', over: Math.max(0, draft.length - QUESTION_MAX) }
}

// how much of an answer shows before it is folded
export const answerCap = (bodyRows: number) => Math.max(8, Math.floor(bodyRows / 3))

// An answer cut to `most` rows, with the number of rows left out. One row is not worth a button.
export function folded(text: string, columns: number, most: number): { text: string; hidden: number } {
  const rows = wrapRows(text, columns)
  if (rows.length <= most + 1) return { text, hidden: 0 }
  return { text: rows.slice(0, most).join('\n'), hidden: rows.length - most }
}

// the latest turns that fit in about `rows` rows, each counting as no more than `most` of them; the last
// one always shows, however long
export function visible(turns: readonly Turn[], columns: number, rows: number, most = Infinity): Turn[] {
  const out: Turn[] = []
  let used = 0
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i]!
    const need = Math.min(wrapRows(t.text, columns).length, most) + 2
    // an answer never stands without its question
    if (out.length > 0 && used + need > rows && !(t.role === 'user' && out[0]!.role === 'assistant')) break
    out.unshift(t)
    used += need
  }
  return out
}
