// Claude Code tells a mod the effort only with a request. Before the next one it is known from what Claude Code prints after
// /effort and /model, and from the level it saved for a model.
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const

const known = (x: unknown): string => ((EFFORTS as readonly string[]).includes(String(x)) ? String(x) : '')

/** The level a printed line tells, '' for one that is not known (auto); null: it tells none. Such a row starts with the tag. */
export function effortSaid(row: string): { level: string; isSession: boolean } | null {
  const text = /^\s*<local-command-stdout>([^]*)/.exec(row)?.[1]
  if (text === undefined) return null
  const line = text.split('\n')[0]!
  const isSession = /\bthis session only\b/.test(line)
  const set = /^Set effort level to (\w+)/.exec(line) ?? (/^Set model to /.test(line) ? /[`*]?\b(low|medium|high|xhigh|max)\b[`*]* effort\b/.exec(line) : null)
  if (set !== null) return { level: known(set[1]), isSession }
  return /^Effort level set to /.test(line) ? { level: known(/^Effort level set to (\w+)/.exec(line)?.[1]), isSession } : null
}

/** The level saved for a model in Claude Code's settings file; '' when there is none. */
export function savedEffort(settings: string, model: string): string {
  try {
    const all = (JSON.parse(settings) as { modelSettings?: Record<string, { effortLevel?: unknown }> }).modelSettings ?? {}
    return known((all[model] ?? all[model.replace(/\[1m\]$/, '')])?.effortLevel)
  } catch {
    return ''
  }
}
