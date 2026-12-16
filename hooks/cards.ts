// What a tool call's card holds and how much of it is drawn: the command, the output's two ends, the changed lines.
// Pure: no JSX and no `$`. Whatever a program printed comes out of here without control characters.
import type { Lang } from './i18n'
import { exitNote, fileSize, isCutOff, refusedNote, refusedWith, toolLine, toolWhat } from './tools'
import type { Call } from './tools'

export const COMMAND_LINES = 5
export const HEAD_LINES = 3
export const TAIL_LINES = 5
export const DIFF_LINES = 10
export const SAID_LINES = 3 // of your own message
export const OPEN_LINES = 400 // an opened card; ctrl+o has the rest
const OPEN_CHARS = 60_000
const LINE_CHARS = 600 // of one line in a folded card: no terminal is that wide
const LINE_CHARS_OPEN = 4000

// ---------- text of a program ----------

// links, titles and other strings to the terminal, colours and moves, and what is left of a broken one; none of them
// reaches past its line
// eslint-disable-next-line no-control-regex
const ESCAPES = /(?:\x1b\]|\x9d)[^\x07\x1b\x9c\n]*(?:\x07|\x1b\\|\x9c)?|\x1b[PX^_][^\x1b\n]*(?:\x1b\\)?|(?:\x1b\[|\x9b)[0-?]*[ -/]*[@-~]?|\x1b[ -/]*[0-~]?/g
// control characters but the newline, and the marks that turn the direction of a row
// eslint-disable-next-line no-control-regex
const CONTROLS = /[\x00-\x09\x0b-\x1f\x7f-\x9f\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]/g

// Marks that turn the direction of what follows. In a command or a changed file they can make the text read as
// something else than it does, so there each is shown as its number instead of being dropped.
const TURNS = /[\u202a-\u202e\u2066-\u2069]/g
const showTurns = (s: string) => s.replace(TURNS, ch => `⟨${ch.charCodeAt(0).toString(16).toUpperCase()}⟩`)

function tabs(line: string): string {
  if (!line.includes('\t')) return line
  let out = ''
  let at = 0
  for (const ch of line) {
    if (ch === '\t') {
      const n = 8 - (at % 8)
      out += ' '.repeat(n)
      at += n
    } else {
      out += ch
      at += cells(ch)
    }
  }
  return out
}

/** What a reader would have seen of it: a line written over again keeps its last words. */
export function tidy(raw: string): string {
  return raw
    .replace(ESCAPES, '')
    .replace(/\r+\n/g, '\n')
    .split('\n')
    .map(line => {
      const last = line.includes('\r') ? (line.split('\r').filter(part => part !== '').pop() ?? '') : line
      return tabs(last).replace(CONTROLS, '')
    })
    .join('\n')
}

// Cells a character takes. Not every table of Unicode: the blocks a terminal draws two cells wide, and the marks
// that stand on the letter before them.
const WIDE = /[\u1100-\u115f\u2e80-\u303e\u3041-\u33ff\u3400-\u4dbf\u4e00-\u9fff\ua000-\ua4cf\ua960-\ua97f\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6\u{1f300}-\u{1f64f}\u{1f680}-\u{1f6ff}\u{1f900}-\u{1f9ff}\u{1fa70}-\u{1faff}\u{20000}-\u{3fffd}]|(?=\p{Emoji_Presentation})[^\u{1f1e6}-\u{1f1ff}]/u
const NONE = /[\p{Mn}\p{Me}\u200b-\u200f\ufe00-\ufe0f\u{1f3fb}-\u{1f3ff}]/u
// eslint-disable-next-line no-control-regex
const PLAIN = /^[\x20-\x7e\xa0-\u024f]*$/

export function cells(s: string): number {
  if (PLAIN.test(s)) return s.length
  let n = 0
  let last = 0
  for (const ch of s) {
    // "❤️": the mark after a narrow sign asks for its picture, which is wide
    const w = ch === '\ufe0f' && last === 1 ? 1 : NONE.test(ch) ? 0 : WIDE.test(ch) ? 2 : 1
    n += w
    last = w
  }
  return n
}

// the letters of a word with the marks that belong to each: none of them is parted from its letter
function letters(word: string): string[] {
  const out: string[] = []
  for (const ch of word) {
    if (NONE.test(ch) && out.length > 0) out[out.length - 1] += ch
    else out.push(ch)
  }
  return out
}

/** A line in rows of at most `width` cells, cut at blanks where there are any. */
export function wrapCells(line: string, width: number): string[] {
  const room = Math.max(2, width)
  if (cells(line) <= room) return [line]
  const rows: string[] = []
  let row = ''
  let used = 0
  for (const piece of line.split(/(?<= )(?=[^ ])/)) {
    const bare = cells(piece.replace(/ +$/, ''))
    // a word longer than a row starts where the line stands: a path does not leave "cd" alone above it
    if (used > 0 && used + bare > room && bare <= room) {
      rows.push(row.replace(/ +$/, ''))
      row = ''
      used = 0
    }
    if (bare > room) {
      for (const ch of letters(piece)) {
        const w = cells(ch)
        if (used + w > room) {
          rows.push(row.replace(/ +$/, ''))
          row = ''
          used = 0
        }
        row += ch
        used += w
      }
    } else {
      row += piece
      used += cells(piece)
    }
  }
  if (row.replace(/ +$/, '') !== '' || rows.length === 0) rows.push(row.replace(/ +$/, ''))
  return rows
}

/** The start of it, with an ellipsis where it is cut. */
export function cutEnd(s: string, width: number): string {
  if (cells(s) <= width) return s
  let out = ''
  let used = 0
  for (const ch of s) {
    used += cells(ch)
    if (used > width - 1) break
    out += ch
  }
  return `${out.replace(/ +$/, '')}…`
}

/** "TOPLANTI_NOT…2026.md": the ending says what it is, so it stays. */
export function cutMiddle(s: string, width: number): string {
  if (cells(s) <= width) return s
  const chars = Array.from(s)
  const take = (list: string[], room: number) => {
    const out: string[] = []
    let used = 0
    for (const ch of list) {
      if (used + cells(ch) > room) break
      out.push(ch)
      used += cells(ch)
    }
    return out
  }
  const tail = take([...chars].reverse(), Math.max(1, Math.floor((width - 1) / 2))).reverse()
  return `${take(chars, Math.max(1, width - 1 - cells(tail.join('')))).join('')}…${tail.join('')}`
}

/** The end of it, with an ellipsis where it is cut: of a path that is the part that tells. */
export function cutStart(s: string, width: number): string {
  if (cells(s) <= width) return s
  let out = ''
  let used = 0
  for (const ch of Array.from(s).reverse()) {
    used += cells(ch)
    if (used > width - 1) break
    out = ch + out
  }
  return `…${out}`
}

/** With blanks after it, up to `width` cells. */
export const padCells = (s: string, width: number): string => s + ' '.repeat(Math.max(0, width - cells(s)))

const cut = (line: string, max: number) => (line.length > max ? `${line.slice(0, max)}…` : line)

// the lines as they came, without the blank ones around them; made clean only where they are drawn
function rawLines(raw: string): string[] {
  const all = raw.split('\n')
  let from = 0
  let to = all.length
  while (from < to && tidy(all[from]!.slice(0, 400)).trim() === '') from++
  while (to > from && tidy(all[to - 1]!.slice(0, 400)).trim() === '') to--
  return all.slice(from, to)
}

export const linesOf = (raw: string): string[] => rawLines(raw).map(tidy)

/** An output Claude Code did not keep whole: where the whole is, its size, and whether its end is here. */
export type Cut = { path: string | null; size: string; hasEnd: boolean }

export type Fold = { head: string[]; hidden: number; tail: string[]; isFoldable: boolean }

/** The two ends of an output and how much lies between them; opened, all of it up to a limit. */
export function foldLines(raw: string, o: { isOpen: boolean; width: number; cut?: Cut | null }): Fold {
  const all = rawLines(raw)
  if (o.cut && !o.cut.hasEnd && !o.isOpen) {
    // what stands last here is not the end of it: the first lines alone
    const head = all.slice(0, HEAD_LINES).map(l => cut(tidy(l.slice(0, LINE_CHARS * 4)), LINE_CHARS))
    return { head, hidden: all.length - head.length, tail: [], isFoldable: all.length > head.length }
  }
  const isLong = all.length > HEAD_LINES + TAIL_LINES + 1 // a single line more is shown, not counted
  if (!o.isOpen) {
    const draw = (part: string[]) => part.map(l => cut(tidy(l.slice(0, LINE_CHARS * 4)), LINE_CHARS))
    const head = draw(isLong ? all.slice(0, HEAD_LINES) : all)
    const tail = isLong ? draw(all.slice(-TAIL_LINES)) : []
    return {
      head,
      hidden: isLong ? all.length - HEAD_LINES - TAIL_LINES : 0,
      tail,
      isFoldable: isLong || [...head, ...tail].some(l => cells(l) > o.width),
    }
  }
  const head: string[] = []
  let chars = 0
  for (const line of all) {
    const said = cut(tidy(line.slice(0, LINE_CHARS_OPEN * 2)), LINE_CHARS_OPEN)
    chars += said.length + 1
    if (head.length >= OPEN_LINES || chars > OPEN_CHARS) break
    head.push(said)
  }
  return { head, hidden: all.length - head.length, tail: [], isFoldable: isLong || head.some(l => cells(l) > o.width) }
}

/** A command in rows; `more` counts the rows that are left out. */
export function commandLines(command: string, width: number, max: number): { rows: string[]; more: number } {
  const rows: string[] = []
  let more = 0
  for (const line of rawLines(command)) {
    if (rows.length >= max) {
      more++
      continue
    }
    const said = cut(tidy(showTurns(line.slice(0, LINE_CHARS_OPEN * 2))), LINE_CHARS_OPEN)
    for (const row of wrapCells(said, width)) {
      if (rows.length < max) rows.push(row)
      else more++
    }
  }
  return { rows, more }
}

/** How many rows a message takes at this width. */
export function saidRows(text: string, width: number): number {
  let n = 0
  for (const line of text.split('\n')) n += wrapCells(line, width).length
  return n
}

// ---------- untrusted shapes ----------

type Rec = Record<string, unknown>
const rec = (x: unknown): Rec => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Rec) : {})
const str = (x: unknown): string => (typeof x === 'string' ? x : '')
const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : [])

// ---------- what an edit changed ----------

export type DiffRow = { sign: ' ' | '+' | '-' | '…'; at: number | null; text: string }

// Lines are kept as they came and made clean where they are drawn: a file can have very many.
const diffText = (s: string) => cut(tidy(showTurns(s.slice(0, LINE_CHARS_OPEN))), LINE_CHARS)

export function diffRows(input: unknown, output: unknown): DiffRow[] {
  const rows: DiffRow[] = []
  for (const hunk of arr(rec(output).structuredPatch)) {
    const h = rec(hunk)
    const said = arr(h.lines).filter((l): l is string => typeof l === 'string')
    if (said.length === 0) continue
    if (rows.length > 0) rows.push({ sign: '…', at: null, text: '' })
    let old = typeof h.oldStart === 'number' ? h.oldStart : 1
    let now = typeof h.newStart === 'number' ? h.newStart : 1
    for (const l of said) {
      const sign = l[0]
      if (sign === '+') rows.push({ sign, at: now++, text: l.slice(1) })
      else if (sign === '-') rows.push({ sign, at: old++, text: l.slice(1) })
      else if (sign === ' ' || l === '') {
        rows.push({ sign: ' ', at: now++, text: l.slice(1) })
        old++
      }
    }
  }
  if (rows.length > 0) return rows
  // no patch to read: what was asked for
  const i = rec(input)
  for (const pair of Array.isArray(i.edits) ? arr(i.edits).map(rec) : [i]) {
    const was = str(pair.old_string)
    const is = str(pair.new_string)
    if (was === '' && is === '') continue
    if (rows.length > 0) rows.push({ sign: '…', at: null, text: '' })
    for (const l of was === '' ? [] : was.replace(/\n$/, '').split('\n')) rows.push({ sign: '-', at: null, text: l })
    for (const l of is === '' ? [] : is.replace(/\n$/, '').split('\n')) rows.push({ sign: '+', at: null, text: l })
  }
  return rows
}

function newRows(content: string): DiffRow[] {
  if (content === '') return []
  return content.replace(/\n$/, '').split('\n').map((l, i) => ({ sign: '+' as const, at: i + 1, text: l }))
}

/** Folded: what changed with one line around it, ten rows of it. Opened: all, up to a limit. */
export function foldRows(rows: readonly DiffRow[], isOpen: boolean): { rows: DiffRow[]; hidden: number; isFoldable: boolean } {
  const isChange = (r: DiffRow | undefined) => r !== undefined && (r.sign === '+' || r.sign === '-')
  const isNear = (i: number) => isChange(rows[i]) || isChange(rows[i - 1]) || isChange(rows[i + 1])
  const near: DiffRow[] = []
  let last = -1
  rows.forEach((r, i) => {
    if (r.sign !== '…' && !isNear(i)) return
    // what is left out between two places is marked, also inside one hunk
    if (near.length > 0 && i > last + 1 && r.sign !== '…' && near.at(-1)!.sign !== '…') near.push({ sign: '…', at: null, text: '' })
    near.push(r)
    last = i
  })
  const isLong = near.length > DIFF_LINES + 1
  const shown = isOpen ? rows.slice(0, OPEN_LINES) : isLong ? near.slice(0, DIFF_LINES) : near
  // counted as a click brings them: lines of the file, without the marks between two places
  const lines = (list: readonly DiffRow[]) => list.reduce((n, r) => n + (r.sign === '…' ? 0 : 1), 0)
  return { rows: shown.map(r => ({ ...r, text: diffText(r.text) })), hidden: isOpen || isLong ? lines(rows) - lines(shown) : 0, isFoldable: isLong }
}

// ---------- one call ----------

export type CallState = 'wait' | 'run' | 'ok' | 'back' | 'bad' | 'stop' | 'no' // no: you refused it, it never ran

/** A call that has no answer yet and is not at work waits: for your permission, or for its turn. */
export function callState(c: Call): CallState {
  if (refusedWith(c) !== null) return 'no'
  if (c.isInterrupted || isCutOff(c)) return 'stop'
  if (c.isErrored) return 'bad'
  if (c.isRunning) return 'run'
  if (c.output === undefined) return 'wait'
  // it goes on in the background, and its row is not told when it ends
  const o = rec(c.output)
  return typeof o.backgroundTaskId === 'string' || o.backgroundedByUser === true ? 'back' : 'ok'
}

// a body without a command is an answer that shows only once it is opened
export type CardBody = { kind: 'shell'; command: string; out: string; err: string; cut: Cut | null } | { kind: 'diff'; rows: DiffRow[] }
export type Card = {
  state: CallState
  name: string // the tool, as Claude Code calls it
  what: string // what it was done to
  note: string // what came of it; a failure always has one
  plus: number
  minus: number
  file: string | null
  body: CardBody | null
}

// what these show while they work is their own (the answer of a service, a page); it is not taken away
const OWN_WHILE_RUNNING = new Set(['Bash', 'Read', 'Edit', 'MultiEdit', 'Write', 'NotebookEdit', 'Grep', 'Glob'])
const RUNNING: Record<Lang, string> = { tr: 'çalışıyor', en: 'running' }

function nameOf(tool: string): string {
  const m = /^mcp__(.+?)__/.exec(tool)
  return m === null ? tool : (m[1] ?? '').replace(/^(claude_ai|plugin)_/, '').replace(/_/g, ' ').trim()
}

// the words of a failed call, without the wrapping Claude reads
const failText = (o: unknown): string => {
  const said = typeof o === 'string' ? o : str(rec(o).stderr) || str(rec(o).message) || str(rec(o).stdout)
  return said.replace(/<\/?(?:tool_use_error|error|stderr|stdout)>/g, '').replace(/^\s*Error:\s*/i, '').replace(/^\s*Exit code \d+[ \t]*(?:\n|$)/i, '')
}

// the answer of a tool that is neither a command nor an edit, as far as it is text
function answerText(x: unknown, picture: string, depth = 0): string {
  if (typeof x === 'string') return x
  if (depth > 6) return ''
  if (Array.isArray(x)) return x.map(y => answerText(y, picture, depth + 1)).filter(y => y.trim() !== '').join('\n')
  const o = rec(x)
  if (o.type === 'image') return picture
  if (typeof o.title === 'string' && typeof o.url === 'string') return `${o.title}  ${o.url}`
  for (const key of ['text', 'result', 'content', 'results', 'filenames', 'matches']) {
    const said = o[key] === undefined ? '' : answerText(o[key], picture, depth + 1)
    if (said.trim() !== '') return said
  }
  return ''
}

const PICTURE: Record<Lang, string> = { tr: 'görsel', en: 'image' }
const JSON_CHARS = 3000
const JSON_ITEMS = 20

// an answer of a shape we have no words for, as it is, its long parts shortened
function jsonText(x: unknown): string {
  if (typeof x !== 'object' || x === null || Object.keys(x).length === 0) return ''
  const said = JSON.stringify(x, (_, v: unknown) => {
    if (typeof v === 'string' && v.length > 200) return `${v.slice(0, 200)}…`
    return Array.isArray(v) && v.length > JSON_ITEMS ? [...(v as unknown[]).slice(0, JSON_ITEMS), '…'] : v
  }, 2)
  return cut(said, JSON_CHARS)
}

/**
 * A call that stands among others in one line and has no card yet: a command whose words are still being written, or
 * a service at work. Its name is enough there, and the line keeps its look. null: a tool the mod has no words for.
 */
export function pendingCard(c: Call, lang: Lang): Card | null {
  const state = callState(c)
  if (state !== 'run' && state !== 'wait') return null
  const said = toolWhat(c, lang)
  if (said === null) return null
  return { state, name: nameOf(c.tool), what: c.tool.startsWith('mcp__') ? c.tool.replace(/^mcp__.+?__/, '') : said.what, note: '', plus: 0, minus: 0, file: null, body: null }
}

/** The card of a call, or null for one that Claude Code draws itself. */
export function cardOf(c: Call, lang: Lang): Card | null {
  try {
    const state = callState(c)
    const isOpenEnded = state === 'run' || state === 'wait'
    if (isOpenEnded && !OWN_WHILE_RUNNING.has(c.tool)) return null
    const line = isOpenEnded ? null : toolLine(c, lang)
    const said = line ?? toolWhat(c, lang)
    if (said === null) return null
    const i = rec(c.input)
    const path = str(i.file_path) || str(i.notebook_path)
    const card: Card = {
      state,
      name: nameOf(c.tool),
      what: c.tool.startsWith('mcp__') ? c.tool.replace(/^mcp__.+?__/, '') : said.what,
      note: state === 'run' ? RUNNING[lang] : state === 'wait' ? '' : said.note,
      plus: 0,
      minus: 0,
      file: path === '' || /[\r\n]/.test(path) ? null : path,
      body: null,
    }
    if (c.tool === 'Bash') {
      const o = rec(c.output)
      card.what = str(i.description) === '' ? '' : said.what
      if (str(i.command).trim() === '') return null // its words are still to come
      const size = typeof o.persistedOutputSize === 'number' ? o.persistedOutputSize : 0
      const saved = str(o.persistedOutputPath)
      const isPicture = o.isImage === true
      const isCut = !isPicture && (saved !== '' || size > str(o.stdout).length)
      const hasEnd = o.stdoutHoldsOutputEnd === true
      // the last line of a first part is cut somewhere in its middle
      const out = isPicture ? '' : isCut && !hasEnd ? str(o.stdout).replace(/\n[^\n]*$/, '') : str(o.stdout)
      if (state === 'ok' && !isPicture) card.note = /^[+\d]/.test(said.note) ? '' : said.note // its lines can be seen
      if (state === 'bad') card.note = exitNote(c.output, lang)
      if (state === 'no') card.note = refusedNote(refusedWith(c) ?? '', lang)
      card.body = {
        kind: 'shell',
        command: str(i.command),
        out: isOpenEnded || c.isInterrupted || state === 'no' ? '' : state === 'bad' ? failText(c.output) : typeof c.output === 'string' ? c.output : out,
        err: state === 'ok' || state === 'back' ? str(o.stderr) : '',
        cut: isCut ? { path: /^\/[^\r\n]*$/.test(saved) ? saved : null, size: size > 0 ? fileSize(size, lang) : '', hasEnd } : null,
      }
      return card
    }
    if (state === 'ok' && path === '') {
      const isService = c.tool.startsWith('mcp__')
      const said = answerText(c.output, isService ? `[${PICTURE[lang]}]` : '') || (isService ? jsonText(c.output) : '')
      if (said.trim() !== '') card.body = { kind: 'shell', command: '', out: said, err: '', cut: null }
    }
    if (state === 'ok' && (c.tool === 'Edit' || c.tool === 'MultiEdit' || c.tool === 'Write')) {
      const o = rec(c.output)
      const rows = c.tool !== 'Write' || arr(o.structuredPatch).length > 0 ? diffRows(i, o) : o.type === 'update' ? [] : newRows(str(i.content) || str(o.content))
      for (const r of rows) {
        if (r.sign === '+') card.plus++
        else if (r.sign === '-') card.minus++
      }
      card.note = rows.length === 0 && o.type === 'create' ? said.note : ''
      if (rows.length > 0) card.body = { kind: 'diff', rows }
    }
    return card
  } catch {
    return null // a shape we did not foresee is Claude Code's to draw
  }
}
