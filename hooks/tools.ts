// One quiet line per finished tool call. Pure: no UI, no state.
import type { Lang } from './i18n'

export type Call = {
  tool: string
  input: unknown
  output?: unknown
  isRunning: boolean
  isErrored: boolean
  isInterrupted: boolean
}
export type ToolLine = { icon: '✓' | '✕' | '■' | '⊘'; verb: string; what: string; note: string } // ■ = interrupted, ⊘ = refused by you

const WHAT_MAX = 200
const NOTE_MAX = 120

// --- untrusted shapes: every read goes through these, none of them throws ---

type Rec = Record<string, unknown>
const rec = (x: unknown): Rec => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Rec) : {})
const str = (x: unknown): string => (typeof x === 'string' ? x : '')
const num = (x: unknown): number | undefined => (typeof x === 'number' && Number.isFinite(x) ? x : undefined)
const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : [])

// the caller cuts to the width; we only keep one line and a sane length
function clean(s: string, max: number): string {
  // colour codes and other control characters of a program's output would be drawn as junk
  const t = s.replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, '').replace(/\s+/g, ' ').replace(/[\x00-\x1f\x7f-\x9f]/g, '').trim()
  return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t
}

const base = (p: string): string => p.replace(/[\\/]+$/, '').split(/[\\/]/).pop() ?? ''

// text of a string, a list of content blocks or an object that carries a message
function textOf(x: unknown): string {
  if (typeof x === 'string') return x
  if (Array.isArray(x)) return x.map(textOf).filter(Boolean).join('\n')
  const o = rec(x)
  for (const k of ['text', 'stderr', 'message', 'error', 'stdout']) {
    const v = o[k]
    const t = typeof v === 'string' || Array.isArray(v) ? textOf(v) : ''
    if (t.trim()) return t
  }
  return ''
}

// a trailing newline does not start another line
function countLines(s: string): number {
  return s === '' ? 0 : s.replace(/\n$/, '').split('\n').length
}

const hostOf = (url: string): string => {
  const m = /^(?:[a-z][a-z0-9+.-]*:\/\/)?(?:[^/@?#]*@)?([^/:?#]+)/i.exec(url.trim())
  return (m?.[1] ?? '').toLowerCase()
}

// --- words ---

const W = {
  tr: {
    command: 'Komut', read: 'Okundu', created: 'Oluşturuldu', updated: 'Güncellendi', written: 'Yazıldı',
    edited: 'Değiştirildi', searched: 'Arandı', page: 'Sayfa okundu', web: "Web'de arandı", skill: 'Beceri',
    toolSearch: 'Araç arandı', tool: 'Araç',
    lines: (n: number) => `${n} satır`, added: (n: number) => `+${n} satır`, files: (n: number) => `${n} dosya`,
    matches: (n: number) => `${n} eşleşme`, results: (n: number) => `${n} sonuç`, tools: (n: number) => `${n} araç`,
    cells: (n: number) => `${n} hücre`,
    background: 'arka planda', image: 'görsel', pdf: 'PDF', stopped: 'durduruldu', error: 'hata', empty: 'boş', refused: 'reddettin, çalışmadı',
    exitCode: (n: string) => `çıkış kodu ${n}`, cellAdded: 'hücre eklendi', cellDeleted: 'hücre silindi', cellChanged: 'hücre değişti',
  },
  en: {
    command: 'Command', read: 'Read', created: 'Created', updated: 'Updated', written: 'Written',
    edited: 'Edited', searched: 'Searched', page: 'Page read', web: 'Web search', skill: 'Skill',
    toolSearch: 'Tool search', tool: 'Tool',
    lines: (n: number) => `${n} ${n === 1 ? 'line' : 'lines'}`, added: (n: number) => `+${n} ${n === 1 ? 'line' : 'lines'}`,
    files: (n: number) => `${n} ${n === 1 ? 'file' : 'files'}`, matches: (n: number) => `${n} ${n === 1 ? 'match' : 'matches'}`,
    results: (n: number) => `${n} ${n === 1 ? 'result' : 'results'}`, tools: (n: number) => `${n} ${n === 1 ? 'tool' : 'tools'}`,
    cells: (n: number) => `${n} ${n === 1 ? 'cell' : 'cells'}`,
    background: 'in the background', image: 'image', pdf: 'PDF', stopped: 'stopped', error: 'error', empty: 'empty', refused: 'you refused it, not run',
    exitCode: (n: string) => `exit code ${n}`, cellAdded: 'cell added', cellDeleted: 'cell deleted', cellChanged: 'cell changed',
  },
} as const

// --- errors ---

// first line that says something; a bare "Exit code N" only counts when nothing else follows
function errorNote(output: unknown, lang: Lang): string {
  const w = W[lang]
  const lines = textOf(output)
    .replace(/<\/?[a-zA-Z_][\w-]*\s*\/?>/g, '\n')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim().replace(/^error:\s*/i, ''))
    .filter(Boolean)
  const exit = /^exit code (\d+)$/i
  const say = lines.find((l) => !exit.test(l))
  if (say) return clean(say, NOTE_MAX)
  const code = lines.map((l) => exit.exec(l)?.[1]).find(Boolean)
  return code ? w.exitCode(code) : w.error
}

// --- a call you said no to ---

const REFUSED = /^\s*(?:<tool_use_error>\s*)?(?:Error:\s*)?(?:User rejected tool use\b|The user doesn['’]t want to (?:proceed with this tool use|take this action right now)\b)/
const REFUSED_WITH = /\bthe user said:\s*([\s\S]*)$/

/** You refused this call, so it never ran: the words you gave with it, '' without any; null for every other call. */
export function refusedWith(c: Call): string | null {
  if (!c.isErrored && !c.isInterrupted) return null
  const said = textOf(c.output)
  if (!REFUSED.test(said)) return null
  return (REFUSED_WITH.exec(said)?.[1] ?? '').replace(/<\/tool_use_error>\s*$/, '').trim()
}

// what a refused call says beside its name
export function refusedNote(said: string, lang: Lang): string {
  const words = clean(said, NOTE_MAX)
  return words === '' ? W[lang].refused : `${W[lang].refused}: ${words}`
}

// --- one tool ---

type Part = { verb: string; what: string; note: string }

function mcpPart(tool: string, lang: Lang): Part | null {
  const m = /^mcp__(.+?)__(.+)$/.exec(tool)
  if (!m) return null
  const nice = (s: string) => s.replace(/_/g, ' ').trim()
  const server = nice((m[1] ?? '').replace(/^(claude_ai|plugin)_/, ''))
  return { verb: W[lang].tool, what: `${server} · ${nice(m[2] ?? '')}`, note: '' }
}

/** "12 B", "341 KB", "5,1 MB" */
export function fileSize(bytes: number, lang: Lang): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', lang === 'tr' ? ',' : '.')} MB`
}

// of "data:image/png;base64,…"
const imageBytes = (data: string) => Math.floor(((data.length - data.indexOf(',') - 1) * 3) / 4)

function bashPart(i: Rec, o: unknown, lang: Lang): Part {
  const w = W[lang]
  const cmd = str(i.command).split('\n').find((l) => l.trim()) ?? ''
  const out = rec(o)
  const background = typeof out.backgroundTaskId === 'string' || out.backgroundedByUser === true
  const text = typeof o === 'string' ? o : str(out.stdout)
  const n = countLines(text.trim())
  const whole = num(out.persistedOutputSize) // what is here is a part of it: its lines say nothing
  const note = background ? w.background
    : out.isImage === true ? `${w.image} · ${fileSize(whole ?? imageBytes(text), lang)}`
      : whole !== undefined && whole > text.length ? fileSize(whole, lang)
        : n ? w.lines(n) : ''
  return { verb: w.command, what: str(i.description) || cmd, note }
}

function readPart(i: Rec, o: unknown, lang: Lang): Part {
  const w = W[lang]
  const out = rec(o)
  const file = rec(out.file)
  let note = ''
  if (out.type === 'image') note = w.image
  else if (out.type === 'pdf' || out.type === 'parts') note = w.pdf
  else if (out.type === 'notebook') note = w.cells(arr(file.cells).length)
  else if (out.type === 'text') {
    const n = countLines(str(file.content)) || (num(file.numLines) ?? 0) // numLines counts a last empty line too
    note = n ? w.lines(n) : ''
  }
  return { verb: w.read, what: base(str(i.file_path)), note }
}

// + and - lines of the structured patch; undefined when there is none to count
function patchCount(o: unknown): { a: number; r: number } | undefined {
  const patch = arr(rec(o).structuredPatch)
  if (!patch.length) return undefined
  let a = 0
  let r = 0
  for (const hunk of patch) {
    for (const l of arr(rec(hunk).lines)) {
      if (typeof l !== 'string') continue
      if (l.startsWith('+')) a++
      else if (l.startsWith('-')) r++
    }
  }
  return { a, r }
}

function writePart(i: Rec, o: unknown, lang: Lang): Part {
  const w = W[lang]
  const out = rec(o)
  const verb = out.type === 'create' ? w.created : out.type === 'update' ? w.updated : w.written
  const what = base(str(i.file_path))
  // an update shows what changed; a new file is all added
  const changed = out.type === 'update' ? patchCount(o) : undefined
  if (changed !== undefined) return { verb, what, note: `+${changed.a} −${changed.r}` }
  const n = countLines(str(i.content) || str(out.content))
  return { verb, what, note: n ? w.added(n) : out.type === 'create' ? w.empty : '' }
}

function editPart(i: Rec, o: unknown, lang: Lang): Part {
  const w = W[lang]
  let c = patchCount(o)
  if (!c) {
    // no patch: compare what was asked for
    const pairs = Array.isArray(i.edits) ? arr(i.edits).map(rec) : [i]
    c = { a: 0, r: 0 }
    for (const p of pairs) {
      c.a += countLines(str(p.new_string))
      c.r += countLines(str(p.old_string))
    }
  }
  return { verb: w.edited, what: base(str(i.file_path)), note: c.a || c.r ? `+${c.a} −${c.r}` : '' }
}

function notebookPart(i: Rec, o: unknown, lang: Lang): Part {
  const w = W[lang]
  const mode = str(i.edit_mode) || str(rec(o).edit_mode)
  const note = mode === 'insert' ? w.cellAdded : mode === 'delete' ? w.cellDeleted : w.cellChanged
  return { verb: w.edited, what: base(str(i.notebook_path)), note }
}

function searchPart(tool: string, i: Rec, o: unknown, lang: Lang): Part {
  const w = W[lang]
  const out = rec(o)
  let note = ''
  const files = num(out.numFiles) ?? (Array.isArray(out.filenames) ? out.filenames.length : undefined)
  if (typeof o === 'string') {
    const n = /^no (files|matches)/i.test(o.trim()) ? 0 : countLines(o.trim())
    note = tool === 'Grep' && (str(i.output_mode) === 'content') ? w.lines(n) : w.files(n)
  } else if (tool === 'Grep' && (out.mode === 'content' || str(i.output_mode) === 'content')) {
    const n = num(out.numLines) ?? countLines(str(out.content))
    note = w.lines(n)
  } else if (tool === 'Grep' && (out.mode === 'count' || num(out.numMatches) !== undefined)) {
    note = w.matches(num(out.numMatches) ?? 0)
  } else if (files !== undefined) {
    note = w.files(files)
  }
  return { verb: w.searched, what: str(i.pattern), note }
}

function webSearchPart(i: Rec, o: unknown, lang: Lang): Part {
  const w = W[lang]
  let n = 0
  for (const r of arr(rec(o).results)) n += arr(rec(r).content).length
  return { verb: w.web, what: str(i.query), note: n ? w.results(n) : '' }
}

function fetchPart(i: Rec, o: unknown, lang: Lang): Part {
  const code = num(rec(o).code)
  const url = str(i.url)
  return { verb: W[lang].page, what: hostOf(url) || url, note: code !== undefined && (code < 200 || code >= 300) ? `HTTP ${code}` : '' }
}

function part(c: Call, lang: Lang): Part | null {
  const i = rec(c.input)
  const o = c.output
  const w = W[lang]
  switch (c.tool) {
    case 'Bash': return bashPart(i, o, lang)
    case 'Read': return readPart(i, o, lang)
    case 'Write': return writePart(i, o, lang)
    case 'Edit':
    case 'MultiEdit': return editPart(i, o, lang)
    case 'NotebookEdit': return notebookPart(i, o, lang)
    case 'Glob':
    case 'Grep': return searchPart(c.tool, i, o, lang)
    case 'WebFetch': return fetchPart(i, o, lang)
    case 'WebSearch': return webSearchPart(i, o, lang)
    case 'Skill': return { verb: w.skill, what: str(i.skill) || str(i.command) || str(rec(o).commandName), note: '' }
    case 'ToolSearch': {
      const n = arr(rec(o).matches).length
      return { verb: w.toolSearch, what: str(i.query), note: n ? w.tools(n) : '' }
    }
    default: return c.tool.startsWith('mcp__') ? mcpPart(c.tool, lang) : null
  }
}

/** A command that was running when the stop button ended the turn: Claude Code calls it moved to the background. */
export const isCutOff = (c: Call): boolean => rec(c.output).backgroundedByTurnAbort === true

export function toolLine(c: Call, lang: Lang): ToolLine | null {
  try {
    if (!c || typeof c.tool !== 'string' || c.isRunning) return null
    const p = part(c, lang)
    if (!p) return null
    const what = clean(p.what, WHAT_MAX)
    // a failure must never look like a success, so it always carries a note
    const refused = refusedWith(c)
    if (refused !== null) return { icon: '⊘', verb: p.verb, what, note: refusedNote(refused, lang) }
    if (c.isInterrupted || isCutOff(c)) return { icon: '■', verb: p.verb, what, note: W[lang].stopped }
    // of a command the code says why; its first line is only what it happened to print first
    if (c.isErrored) return { icon: '✕', verb: p.verb, what, note: c.tool === 'Bash' && hasExitCode(c.output) ? exitNote(c.output, lang) : errorNote(c.output, lang) }
    return { icon: '✓', verb: p.verb, what, note: clean(p.note, NOTE_MAX) }
  } catch {
    // a shape we did not foresee: leave the row to Claude Code rather than guess
    return null
  }
}

/** What a call is done to, also while it runs; null for a tool the mod has no words for. */
export function toolWhat(c: Call, lang: Lang): { what: string; note: string } | null {
  const p = typeof c?.tool === 'string' ? part(c, lang) : null
  return p === null ? null : { what: clean(p.what, WHAT_MAX), note: '' }
}

const EXIT = /^\s*(?:Error:\s*)?Exit code (\d+)/i
const hasExitCode = (output: unknown): boolean => EXIT.test(textOf(output))

/** A failed command's exit code, or just that it failed: its words are shown under it. */
export function exitNote(output: unknown, lang: Lang): string {
  const code = EXIT.exec(textOf(output))?.[1]
  return code === undefined ? W[lang].error : W[lang].exitCode(code)
}

// --- a folded run of calls ---

// [tr, en one, en many]; the Turkish form does not change with the number
const MCP: [string, string, string] = ['araç', 'tool', 'tools']
const KIND: Record<string, [string, string, string]> = {
  Bash: ['komut', 'command', 'commands'],
  Read: ['dosya okundu', 'file read', 'files read'],
  Write: ['dosya yazıldı', 'file written', 'files written'],
  Edit: ['dosya değiştirildi', 'file edited', 'files edited'],
  Search: ['arama', 'search', 'searches'],
  WebFetch: ['sayfa okundu', 'page read', 'pages read'],
  WebSearch: ['web araması', 'web search', 'web searches'],
  Skill: ['beceri', 'skill', 'skills'],
  ToolSearch: ['araç araması', 'tool search', 'tool searches'],
}

function kindOf(tool: string): string {
  if (tool === 'MultiEdit' || tool === 'NotebookEdit') return 'Edit'
  if (tool === 'Glob' || tool === 'Grep') return 'Search'
  return tool.startsWith('mcp__') ? 'Mcp' : tool
}

/** "3 komut · 2 dosya okundu", in the order they first came. */
export function countText(calls: readonly Call[], lang: Lang): string {
  const counts = new Map<string, number>()
  for (const c of calls) {
    const k = kindOf(c.tool)
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return [...counts]
    .map(([k, n]) => {
      const names = KIND[k] ?? MCP
      return `${n} ${lang === 'tr' ? names[0] : n === 1 ? names[1] : names[2]}`
    })
    .join(' · ')
}

export function groupLine(calls: readonly Call[], lang: Lang): { icon: ToolLine['icon']; text: string; note: string } | null {
  if (!Array.isArray(calls) || !calls.length) return null
  const lines: ToolLine[] = []
  for (const c of calls) {
    const l = toolLine(c, lang)
    if (!l) return null
    lines.push(l)
  }
  const failed = lines.filter((l) => l.icon === '✕')
  const refused = lines.filter((l) => l.icon === '⊘').length
  const isStopped = lines.some((l) => l.icon === '■')
  const icon = failed.length ? '✕' : isStopped ? '■' : refused ? '⊘' : '✓'

  const [l] = lines
  if (lines.length === 1 && l !== undefined) {
    return { icon, text: l.what ? `${l.verb}: ${l.what}` : l.verb, note: l.note }
  }

  const text = countText(calls, lang)

  // one does not hide the other: what failed, what was stopped and what you refused are all told
  const notes: string[] = []
  if (isStopped) notes.push(W[lang].stopped)
  if (refused) notes.push(lang === 'tr' ? `${refused} reddettin` : `you refused ${refused}`)
  if (failed.length) {
    const n = failed.length
    notes.unshift(lang === 'tr' ? `${n} hata` : `${n} ${n === 1 ? 'error' : 'errors'}`)
    const why = failed[0]?.note
    if (why && why !== W[lang].error) notes.push(why)
  }
  return { icon, text, note: clean(notes.join(' · '), NOTE_MAX) }
}
