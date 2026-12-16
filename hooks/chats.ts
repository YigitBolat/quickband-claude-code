// Reading Claude Code's saved conversations, for the list under the panel. Text in, text out: no $.

import { cells } from './cards'
import { unwrapPastes } from './chatflow'

type Line = {
  type?: string
  aiTitle?: unknown
  customTitle?: unknown
  agentName?: unknown
  entrypoint?: unknown
  timestamp?: unknown
  cwd?: unknown
  continuedInSessionId?: unknown
  isMeta?: boolean
  isCompactSummary?: boolean
  subtype?: unknown
  content?: unknown
  message?: { content?: unknown }
}

// Of a long answer or the result of a tool the list needs when and where it was, not what it says: three fields that
// Claude Code writes side by side are read off the line, which costs a tenth of reading all of it. null: not such a
// line, or not written that way.
const LONG = 1200
function briefly(raw: string): Line | null {
  if (raw.length < LONG || !raw.startsWith('{"parentUuid":') || !raw.endsWith('}')) return null
  if (raw.includes('"type":"attachment","uuid":"')) return { type: 'attachment' }
  if (raw.includes('"isMeta":true') || raw.includes('"isCompactSummary":true')) return null
  const type = raw.includes('"type":"assistant","uuid":"') ? 'assistant' : /"type":"user","message":\{"role":"user","content":\[\{"tool_use_id":"[^"]*","type":"tool_result"/.test(raw) ? 'user' : null
  const timestamp = /"uuid":"[0-9a-f-]{36}","timestamp":"([^"\\]+)"/.exec(raw)?.[1]
  const place = /"entrypoint":"([^"\\]+)","cwd":"((?:[^"\\]|\\.)+)","sessionId":"/.exec(raw)
  if (type === null || timestamp === undefined || place === null) return null
  return { type, timestamp, entrypoint: place[1], cwd: JSON.parse(`"${place[2]!}"`) as string, message: { content: type === 'user' ? [{ type: 'tool_result' }] : [] } }
}

// One JSON object a line. A range read may cut the first and last line: those are skipped.
function lines(part: string): Line[] {
  const out: Line[] = []
  for (const raw of part.split('\n')) {
    if (!raw.startsWith('{') || raw.startsWith('{"type":"api-request')) continue
    try {
      out.push(briefly(raw) ?? (JSON.parse(raw) as Line))
    } catch {
      /* a cut line */
    }
  }
  return out
}

const isMessage = (l: Line): boolean => (l.type === 'user' || l.type === 'assistant') && l.isMeta !== true && l.isCompactSummary !== true

// whether a part of a file holds any message: a large record or attachment can push the last one far back
export function hasMessage(part: string): boolean {
  return lines(part).some(isMessage)
}

// What a row draws must be one plain line: the engine refuses a whole panel for one control character in it.
// Colour codes go, other control characters become a blank; marks that turn the writing direction would upset the
// rest of the row; half an emoji is no character.
// eslint-disable-next-line no-control-regex
const COLOURS = /\u001b\[[0-9;:?]*[ -/]*[@-~]/g
// eslint-disable-next-line no-control-regex
const CONTROLS = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g
const DIRECTIONS = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g
const HALVES = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g
const LINE_MAX = 400 // a first message can be a page long: no row is that wide
export function plainLine(s: string, max = LINE_MAX): string {
  return s.slice(0, max * 4).replace(COLOURS, '').replace(CONTROLS, ' ').replace(DIRECTIONS, '').replace(/\s+/g, ' ').slice(0, max).replace(HALVES, '').trim()
}

// What Claude Code itself writes into your place in a conversation stands between tags of its own. Anything else that
// starts with "<" is yours: a piece of HTML, for example.
export const WRITTEN_TAGS =
  '<(?:command-(?:name|message|args|contents)|local-command-[a-z]+|bash-(?:input|stdout|stderr)|system-reminder|task-notification|ide_[a-z_]+|user-prompt-submit-hook|session-start-hook|user-memory-input|teammate-message|cross-session-message|agent-message|channel|new-diagnostics|tick)[ >]'
const WRITTEN = new RegExp(`^${WRITTEN_TAGS}|^\\[Request interrupted`)

// What you yourself typed in this line, its first line only; null for anything else.
function typed(l: Line): string | null {
  if (l.type !== 'user' || !isMessage(l)) return null
  const c = l.message?.content
  const blocks = Array.isArray(c) ? (c as { type?: string; text?: string }[]) : []
  if (blocks.some(b => b.type === 'tool_result')) return null
  const texts = typeof c === 'string' ? [c] : blocks.flatMap(b => (b.type === 'text' && typeof b.text === 'string' ? [b.text] : []))
  const said = texts.map(text => unwrapPastes(text).trim()).find(text => text !== '' && !WRITTEN.test(text))
  return said === undefined ? null : said.split('\n').map(line => plainLine(line)).find(line => line !== '') ?? null
}

const contentOf = (l: Line): string => (typeof l.content === 'string' ? l.content : typeof l.message?.content === 'string' ? l.message.content : '')
// The conversation was emptied: by /clear, or by a mod ("+ new"), which leaves a notice.
const isCleared = (l: Line): boolean => contentOf(l).includes('<command-name>/clear</command-name>') || (l.type === 'system' && /: cleared the conversation$/.test(contentOf(l)))
const isRename = (l: Line): boolean => contentOf(l).includes('<command-name>/rename</command-name>')

// The ids Claude Code gives conversations and background jobs. Nothing that does not look like one becomes part
// of a path: a folder of a project also holds "memory", and the jobs folder holds "pins.json".
export const isChatId = (s: string): boolean => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s)
export const isJobId = (s: string): boolean => /^[0-9a-f]{8}$/.test(s)

const words = (v: unknown): string | null => (typeof v === 'string' ? plainLine(v) || null : null)

export type ChatFile = {
  custom: string | null // the name given with /rename; an empty one, written last, takes it away again
  generated: string | null // the title Claude Code made
  carried: boolean // named by the session before this one: Claude Code makes this one no title
  asked: string[] // the first things you typed
  said: boolean // anything was ever said in it
  cwds: string[] // the folders its rows name
  continuedIn: string | null // the conversation it went on as, when it moved to the background
  at: number | null // when the last message was
}

// What the first and last part of a conversation's file say. null: programs alone ran it (claude -p, the SDK). One of
// yours that a program once wrote into stays yours.
export function readChat(head: string, tail: string): ChatFile | null {
  const first = lines(head)
  const rows = [...first, ...lines(tail)]
  const from = rows.flatMap(l => (isMessage(l) && typeof l.entrypoint === 'string' ? [l.entrypoint] : []))
  if (from.length > 0 && from.every(e => e.startsWith('sdk-'))) return null
  const asked = [...new Set(rows.map(typed).filter((x): x is string => x !== null))].slice(0, 3)

  // A named session hands its name to the conversation a /clear starts: it stands before anything was said, says
  // nothing about this one, and Claude Code then writes no title for it. A name that stands there without a /clear
  // is yours (claude -n, or /rename before the first message), and so is any you give afterwards.
  const spoke = first.findIndex(l => l.type === 'assistant' || typed(l) !== null)
  const before = spoke === -1 ? first : first.slice(0, spoke)
  const named = before.findIndex(l => l.type === 'agent-name')
  // (a title made by Claude Code before anything was said can only be the old one's, too)
  const isCarried = named !== -1 && before.some((l, i) => l.type === 'ai-title' || (i > named && isCleared(l))) && !rows.some(isRename)
  const carried = isCarried ? words(before[named]?.agentName) : null

  let custom: string | null = null
  let generated: string | null = null
  let continuedIn: string | null = null
  let at: number | null = null
  const cwds: string[] = []
  for (const l of rows) {
    if (l.type === 'custom-title' && typeof l.customTitle === 'string' && words(l.customTitle) !== carried) custom = words(l.customTitle)
    else if (l.type === 'custom-title' && l.customTitle === '') custom = null
    if (l.type === 'ai-title' && carried === null) generated = words(l.aiTitle) ?? generated
    if (l.type === 'continued-in') continuedIn = typeof l.continuedInSessionId === 'string' && isChatId(l.continuedInSessionId) ? l.continuedInSessionId : null
    else if (isMessage(l)) continuedIn = null // carried on here after all
    if (typeof l.cwd === 'string' && l.cwd !== '' && cwds[cwds.length - 1] !== l.cwd) cwds.push(l.cwd)
    const t = isMessage(l) && typeof l.timestamp === 'string' ? Date.parse(l.timestamp) : NaN
    if (!Number.isNaN(t) && (at === null || t > at)) at = t
  }
  return { custom, generated, carried: carried !== null, asked, said: asked.length > 0 || rows.some(l => l.type === 'assistant'), cwds, continuedIn, at }
}

// a model's reply as a title: one line, no quotes or full stop
export function tidyTitle(reply: string): string {
  return Array.from(plainLine(reply.trim().split('\n')[0] ?? '').replace(/^["'“*#\s]+|["'”*.\s]+$/g, '')).slice(0, 60).join('')
}

// How long ago, as the key of the word for it and its number.
export function ago(ms: number): { key: 'chatNow' | 'chatMinutes' | 'chatHours' | 'chatYesterday' | 'chatDays'; n: number } {
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return { key: 'chatNow', n: 0 }
  if (minutes < 60) return { key: 'chatMinutes', n: minutes }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return { key: 'chatHours', n: hours }
  if (hours < 48) return { key: 'chatYesterday', n: 1 }
  return { key: 'chatDays', n: Math.floor(hours / 24) }
}

export function clip(s: string, width: number): string {
  return s.length > width ? `${s.slice(0, Math.max(0, width - 1))}…` : s
}

// ----- rows that line up, in any script -----
// What you see as one character may be several (an emoji of a family, a letter with its mark): never cut inside one.
const signs = (s: string): string[] => Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), x => x.segment)
// a joined emoji is drawn as one picture
const signCells = (sign: string): number => (sign.includes('\u200d') ? Math.min(2, cells(sign)) : cells(sign))
export const lineCells = (s: string): number => signs(s).reduce((n, sign) => n + signCells(sign), 0)

/** One plain line, cut to at most `width` cells of the terminal, with an ellipsis where it is cut. */
export function fitLine(s: string, width: number): string {
  const line = plainLine(s)
  if (lineCells(line) <= width) return line
  let out = ''
  let used = 0
  for (const sign of signs(line)) {
    used += signCells(sign)
    if (used > width - 1) break
    out += sign
  }
  return `${out}…`
}

/** The same, filled up with blanks to exactly `width` cells. */
export function padLine(s: string, width: number): string {
  const line = fitLine(s, width)
  return line + ' '.repeat(Math.max(0, width - lineCells(line)))
}
