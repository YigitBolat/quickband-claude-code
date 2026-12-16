// Whether this mod will run in another folder. Going there with /cd makes Claude Code load the mods by that folder's
// settings, and where this one is not among them nobody is left to open the chat: the question is asked before
// anything moves, and only a certain yes counts. Data in, answer out: no $.

type Settings = { enabledPlugins?: unknown; disableAllHooks?: unknown }
export type Scoped = {
  // where this session has the mod from, as Claude Code says it: 'session' for a folder given with --plugin-dir
  scope: string | undefined
  // lowest first, as Claude Code weighs them: yours, the folder's, the folder's local ones, --settings, the managed
  // ones. null: a file that is there and cannot be read
  layers: (Settings | null)[]
  installed: unknown // ~/.claude/plugins/installed_plugins.json; null when it cannot be read
}
export type Runs = 'yes' | 'off' | 'hooks' | 'absent' | 'unsure'

const NAME = 'quickband@'
const table = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})

export function runsThere({ scope, layers, installed }: Scoped): Runs {
  if (layers.includes(null)) return 'unsure' // Claude Code does not load it from there either
  const known = layers as Settings[]
  const last = <T>(pick: (s: Settings) => T | undefined): T | undefined => known.map(pick).findLast(v => v !== undefined)
  if (last(s => s.disableAllHooks) === true) return 'hooks'
  if (scope === 'session') return 'yes' // no settings switch such a folder on or off
  if (scope === undefined) return 'unsure'

  const ids = [...new Set(known.flatMap(s => Object.keys(table(s.enabledPlugins))))].filter(id => id.startsWith(NAME))
  const on = ids.filter(id => last(s => table(s.enabledPlugins)[id]) === true)
  if (on.length === 0) return ids.some(id => last(s => table(s.enabledPlugins)[id]) === false) ? 'off' : 'absent'
  // Switched on is not enough, its files are to be here too. For which folder they were fetched does not matter:
  // Claude Code runs it wherever it is switched on (seen with an install for another folder).
  const managed = table(known.at(-1)?.enabledPlugins)
  const records = table(table(installed).plugins)
  if (on.some(id => managed[id] === true || (Array.isArray(records[id]) && (records[id] as unknown[]).length > 0))) return 'yes'
  return installed === null ? 'unsure' : 'absent'
}
