// The hub's small pictures: what Claude is doing now, how far its task list is, and a week of work as bars.
// Pure: text in, rows of runs out; the same input always gives the same picture.
import type { Run } from './look'

export type Task = { id: string; subject: string; active: string; status: 'pending' | 'in_progress' | 'completed' }
export type Progress = { done: number; total: number; current: string }
export type NowCard = {
  state: 'work' | 'wait' | 'idle'
  think: boolean // a different shape while the model thinks
  title: string
  detail: string
  elapsed: number // seconds: of this turn while working, of the last one when idle
  tasks: Progress | null
  turn?: number // which turn this is: the clock starts again with each
  stopped?: boolean // it ended without an answer: stopped, refused or failed
  timed?: boolean // false: there is no start to count from
  trouble?: 'retry' | 'offline' // Claude cannot be reached: the title says which
}

// the colours of these pictures: the palette's, or the names Claude Code's theme has for them
export type Tones = { accent: string; info: string; good: string; warn: string; bad: string; muted: string; track: string }
export const THEME_TONES: Tones = { accent: 'claude', info: 'suggestion', good: 'success', warn: 'warning', bad: 'error', muted: 'inactive', track: 'inactive' }

export const GROW_FRAMES = 8
export const CHART_ROWS = 4

const rec = (x: unknown): Record<string, unknown> => (typeof x === 'object' && x !== null ? (x as Record<string, unknown>) : {})
const str = (x: unknown) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim() : '')
const isStatus = (s: unknown): s is Task['status'] => s === 'pending' || s === 'in_progress' || s === 'completed'

// Claude's task list as its tools change it; anything unexpected leaves it as it was.
export function applyTask(list: readonly Task[], tool: string, input: unknown, result: unknown): Task[] {
  const i = rec(input)
  const same = list as Task[]
  if (tool === 'TodoWrite') {
    if (!Array.isArray(i.todos)) return same
    return i.todos.map((x, n) => {
      const o = rec(x)
      return { id: String(n), subject: str(o.content), active: str(o.activeForm), status: isStatus(o.status) ? o.status : 'pending' }
    })
  }
  if (tool === 'TaskCreate') {
    const id = str(rec(rec(result).task).id)
    if (id === '') return same
    return [...list.filter(t => t.id !== id), { id, subject: str(i.subject), active: str(i.activeForm), status: 'pending' }]
  }
  if (tool === 'TaskUpdate') {
    const id = str(i.taskId)
    if (!list.some(t => t.id === id)) return same
    if (i.status === 'deleted') return list.filter(t => t.id !== id)
    if (i.status !== undefined && !isStatus(i.status)) return same
    return list.map(t => (t.id !== id ? t : { ...t, subject: str(i.subject) || t.subject, active: str(i.activeForm) || t.active, status: isStatus(i.status) ? i.status : t.status }))
  }
  return same
}

export function progress(list: readonly Task[]): Progress | null {
  if (!Array.isArray(list) || list.length === 0) return null
  const done = list.filter(t => t.status === 'completed').length
  const running = list.find(t => t.status === 'in_progress')
  const next = running ?? list.find(t => t.status === 'pending')
  return { done, total: list.length, current: next === undefined ? '' : (running && next.active) || next.subject }
}

export function clock(seconds: number): string {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const two = (n: number) => String(n).padStart(2, '0')
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`
}

const base = (p: string) => p.slice(p.lastIndexOf('/') + 1)

// What a tool is working on, in a few words. A command is never shown as it is: it can carry a secret; only the
// words Claude gave it are.
export function detailOf(tool: string, input: unknown): string {
  const i = rec(input)
  const file = str(i.file_path) || str(i.notebook_path)
  if (file !== '') return base(file)
  if (tool === 'Bash' || tool === 'Agent' || tool === 'Task') return str(i.description)
  if (tool === 'WebSearch') return str(i.query)
  if (tool === 'WebFetch') return /^[a-z]+:\/\/(?:[^/@?#]*@)?([^/:?#]+)/i.exec(str(i.url))?.[1] ?? ''
  if (tool === 'Grep' || tool === 'Glob') return str(i.pattern)
  if (tool.startsWith('mcp__')) return (tool.split('__')[1] ?? '').replace(/^(claude_ai|plugin)_/, '').replace(/_/g, ' ')
  return ''
}

export type NowKey =
  | 'now_read' | 'now_search' | 'now_write' | 'now_edit' | 'now_bash' | 'now_web' | 'now_agent' | 'now_tool'
  | 'now_think' | 'now_answer' | 'now_prepare' | 'now_work'

// the words for what is happening: the tool that runs, or else what the model is at
export function nowKey(tool: string | null, mood: string): NowKey {
  switch (tool) {
    case 'Read': return 'now_read'
    case 'Grep':
    case 'Glob': return 'now_search'
    case 'Write': return 'now_write'
    case 'Edit':
    case 'MultiEdit':
    case 'NotebookEdit': return 'now_edit'
    case 'Bash': return 'now_bash'
    case 'WebSearch':
    case 'WebFetch': return 'now_web'
    case 'Agent':
    case 'Task': return 'now_agent'
    case null: return mood === 'thinking' ? 'now_think' : mood === 'responding' ? 'now_answer' : mood === 'tool-input' ? 'now_prepare' : 'now_work'
    default: return tool.startsWith('mcp__') ? 'now_tool' : 'now_work'
  }
}

// runs cut or padded to exactly `columns`
function fit(parts: readonly Run[], columns: number): Run[] {
  const out: Run[] = []
  let used = 0
  for (const p of parts) {
    const chars = Array.from(p.text).slice(0, Math.max(0, columns - used))
    if (chars.length === 0) continue
    out.push({ ...p, text: chars.join('') })
    used += chars.length
  }
  if (used < columns) out.push({ text: ' '.repeat(columns - used) })
  return out
}

const cut = (s: string, room: number) => {
  const chars = Array.from(s)
  return chars.length <= room ? s : room <= 1 ? '' : `${chars.slice(0, room - 1).join('')}…`
}

const TURN = ['◐', '◓', '◑', '◒']
const PULSE = ['◇', '◈', '◆', '◈']

/** `isCalm`: every second frame is drawn, so the wheel turns a quarter with each of them and not half way round. */
export function nowRows(c: NowCard, frame: number, columns: number, tones: Tones = THEME_TONES, isCalm = false): Run[][] {
  const f = Math.max(0, Math.trunc(Number.isFinite(frame) ? frame : 0))
  const work = c.state === 'work'
  const idle = c.state === 'idle'
  const color = c.trouble === 'offline' ? tones.bad : c.trouble === 'retry' ? tones.warn
    : work ? tones.accent : c.state === 'wait' || (idle && c.stopped) ? tones.warn : c.elapsed > 0 ? tones.good : tones.muted
  const glyph = c.trouble === 'offline' ? '✕' : c.trouble === 'retry' ? '↻'
    : work ? (c.think ? PULSE[Math.floor(f / 2) % 4]! : TURN[(isCalm ? Math.floor(f / 2) : f) % 4]!) : c.state === 'wait' ? '?' : c.stopped ? '■' : c.elapsed > 0 ? '✓' : '○'
  let time = c.timed !== false && (c.elapsed > 0 || work) ? clock(c.elapsed) : ''
  // what is wrong matters more than the clock: it goes before the words are cut
  if (c.trouble !== undefined && 2 + Array.from(c.title).length + 1 + time.length > columns) time = ''
  const room = Math.max(0, columns - 2 - (time ? time.length + 1 : 0))
  const title = cut(c.title, room)
  const detail = cut(c.detail, Math.max(0, room - Array.from(title).length - 1))
  const used = 2 + Array.from(title).length + (detail ? Array.from(detail).length + 1 : 0)
  const top: Run[] = [
    { text: `${glyph} `, color },
    { text: title, color },
    ...(detail ? [{ text: ` ${detail}`, color: tones.muted }] : []),
    ...(time ? [{ text: ' '.repeat(Math.max(1, columns - used - time.length)) }, { text: time, color: tones.muted }] : []),
  ]
  return [fit(top, columns), fit(below(c, f, columns, color, tones), columns)]
}

// the second row: how far the task list is, or else a line that runs while something does
function below(c: NowCard, f: number, columns: number, color: string, tones: Tones): Run[] {
  const t = c.tasks
  if (t !== null && t.total > 0) {
    const count = ` ${t.done}/${t.total}`
    const bar = Math.max(4, Math.min(12, columns - count.length - 12))
    const full = Math.round((Math.max(0, Math.min(t.done, t.total)) / t.total) * bar)
    const name = cut(t.current, Math.max(0, columns - bar - count.length - 1))
    return [
      { text: '━'.repeat(full), color: t.done >= t.total ? tones.good : tones.accent },
      { text: '─'.repeat(bar - full), color: tones.track },
      { text: count, color: tones.muted },
      ...(name ? [{ text: ` ${name}` }] : []),
    ]
  }
  if (c.trouble === 'offline') return [{ text: '╌'.repeat(columns), color }] // a broken line
  if (c.state !== 'work' && c.trouble !== 'retry') return [{ text: '─'.repeat(columns), color: c.state === 'wait' ? color : tones.track }]
  // a short bright piece slides along the line and comes in again from the left
  const piece = Math.max(3, Math.round(columns / 6))
  const head = f % (columns + piece)
  const from = Math.max(0, head - piece)
  const to = Math.min(columns, head)
  return [
    { text: '─'.repeat(from), color: tones.track },
    { text: '━'.repeat(Math.max(0, to - from)), color },
    { text: '─'.repeat(columns - to), color: tones.track },
  ]
}

/**
 * The one row above the box while the panel is closed. Beside the mod's own working line, which names the work and its
 * time, it says only what that line does not: that Claude waits for you, what is wrong, or (row 1) how far the tasks are.
 */
export function stripOf(c: NowCard, hasLine: boolean): { card: NowCard; row: 0 | 1 } | null {
  if (!hasLine) return { card: c, row: 0 }
  if (c.state === 'wait' || c.trouble !== undefined) return { card: { ...c, timed: false }, row: 0 }
  return c.tasks !== null && c.tasks.total > 0 ? { card: c, row: 1 } : null
}

const BAR = 3 // columns of one day's bar

// Seven days as bars, today last: CHART_ROWS rows of bars in half steps, the counts, the day names.
export function chartRows(values: readonly number[], labels: readonly string[], columns: number, grow: number, tones: Tones = THEME_TONES): Run[][] {
  // from one day to the next: wider when there is room; a narrow panel loses the oldest days, never today
  const STEP = columns >= 7 * 5 - 2 ? 5 : 4
  const fits = Math.max(1, Math.min(7, Math.floor((columns + STEP - BAR) / STEP)))
  const all = values.slice(0, 7)
  const names = labels.slice(0, 7).slice(-Math.min(fits, all.length))
  const days = all.slice(-fits).map(v => (Number.isFinite(v) && v > 0 ? v : 0))
  const most = Math.max(1, ...days)
  const g = Math.max(0, Math.min(1, grow / GROW_FRAMES))
  // in half rows; a day with any work shows at least one
  const height = days.map(v => (v === 0 ? 0 : Math.round(Math.max(1, (v / most) * CHART_ROWS * 2) * g)))
  const tint = (i: number) => (i === days.length - 1 ? tones.accent : tones.info)
  const rows: Run[][] = []
  for (let row = 0; row < CHART_ROWS; row++) {
    const low = (CHART_ROWS - 1 - row) * 2
    const parts: Run[] = []
    height.forEach((h, i) => {
      parts.push(
        h >= low + 2 ? { text: ' '.repeat(BAR), backgroundColor: tint(i) }
          : h === low + 1 ? { text: '▄'.repeat(BAR), color: tint(i) }
            : { text: ' '.repeat(BAR) },
        { text: ' '.repeat(STEP - BAR) },
      )
    })
    rows.push(fit(parts, columns))
  }
  const under = (list: readonly string[], color: (i: number) => string) =>
    fit(days.map((_, i) => ({ text: cut(list[i] ?? '', STEP - 1).padEnd(STEP), color: color(i) })), columns)
  rows.push(under(days.map(String), i => (days[i] === 0 ? tones.muted : tint(i))))
  rows.push(under(names, () => tones.muted))
  return rows
}
