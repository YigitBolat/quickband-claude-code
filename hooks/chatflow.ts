// How the conversation's own rows are drawn: splitting a reply around its code, and the small marks. Pure.

export type Part = { kind: 'md'; text: string } | { kind: 'code'; language: string; source: string }

export const CODE_FOLD_OVER = 20 // a longer block is folded
export const CODE_FOLDED_LINES = 12 // and shows this much
export const MESSAGE_LINES = 30 // of your own message, outside ctrl+o
export const DRAW_MAX = 50_000 // beyond this the row is left to Claude Code

// the elements refuse control characters other than tab and newline
export const printable = (s: string): string => s.replace(/\r\n?/g, '\n').replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, '')

// a long paste is kept between tags Claude Code does not show
export const unwrapPastes = (s: string): string => s.replace(/^<\/?pasted_content( id="[^"\n]*")?>\n?/gm, '').replace(/^\n+/, '')

// Only fences that open at the margin: one inside a list or a quote stays with its markdown.
// A fence that never closes stays markdown too.
export function splitReply(text: string): Part[] {
  const lines = text.split('\n')
  const parts: Part[] = []
  let md: string[] = []
  const flush = () => {
    const said = md.join('\n').replace(/^\n+|\n+$/g, '')
    if (said !== '') parts.push({ kind: 'md', text: said })
    md = []
  }
  for (let i = 0; i < lines.length; i++) {
    const open = /^(`{3,}|~{3,})[ \t]*([^\s`]*)[^`]*$/.exec(lines[i]!)
    if (open === null) {
      md.push(lines[i]!)
      continue
    }
    const fence = open[1]!
    const closes = new RegExp(`^ {0,3}${fence[0]}{${fence.length},}[ \\t]*$`)
    let end = i + 1
    while (end < lines.length && !closes.test(lines[end]!)) end++
    if (end >= lines.length) {
      md.push(...lines.slice(i))
      break
    }
    const source = lines.slice(i + 1, end).join('\n')
    if (source.trim() === '') md.push(...lines.slice(i, end + 1))
    else {
      flush()
      parts.push({ kind: 'code', language: (open[2] ?? '').toLowerCase(), source })
    }
    i = end
  }
  flush()
  return parts
}

// the same code folds and unfolds as one, wherever it is drawn
export function codeId(language: string, source: string): string {
  let h = 5381
  for (const ch of `${language}\n${source}`) h = ((h * 33) ^ ch.codePointAt(0)!) >>> 0
  return `code:${h.toString(36)}`
}

export function headLines(text: string, max: number): { shown: string; more: number } {
  const lines = text.split('\n')
  return lines.length <= max ? { shown: text, more: 0 } : { shown: lines.slice(0, max).join('\n'), more: lines.length - max }
}

// The tool calls that come straight after something said (yours or Claude's): their row gets a blank
// line above. Rows of calls that follow one another stay together.
export function runStarts(messages: readonly { text: string; toolUses: readonly { tool_use_id: string }[] }[]): Map<string, boolean> {
  const out = new Map<string, boolean>()
  let afterWords = false
  for (const m of messages) {
    if (m.text.trim() !== '') afterWords = true
    for (const u of m.toolUses) {
      out.set(u.tool_use_id, afterWords)
      afterWords = false
    }
  }
  return out
}

export function toolMark(tool: string): string {
  if (tool === 'Read') return '≡'
  if (tool === 'Write' || tool === 'Edit' || tool === 'MultiEdit' || tool === 'NotebookEdit') return '✎'
  if (tool === 'Bash') return '❯'
  if (tool === 'Grep' || tool === 'Glob' || tool === 'ToolSearch') return '⌕'
  if (tool === 'WebFetch' || tool === 'WebSearch') return '◍'
  if (tool === 'Skill') return '✦'
  return '·'
}
