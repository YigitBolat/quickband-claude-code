// The row under the input box: what stands there at which width. Pure.
import { cells, cutMiddle } from './cards'

export type FootIn = {
  columns: number // that are free in the row
  model: string
  effort: string
  mode: string
  modeShort: string
  modes: string // Claude Code's own labels at the right
  panel: string // the word beside the panel's sign
  remote: string // '' without Remote Control
  isRemoteOn: boolean // then it is a filled chip
  files: readonly string[] // names of the attached files
  agents: number
  agentsLabel: string
  hint: string
  isWorking: boolean // the stop button is there
  status?: number // columns the status line takes: it stands over the left half, and the right one makes room for both
}
export type Foot = { panel: string; model: string; effort: string; mode: string; remote: string; files: string[]; more: number; agents: string; hint: string; isUnder?: true }

export const GAP = 2
const CHIPS = 3
const NAME = 24

/** Claude Code says some things again that stand in this row, or that a button does. */
export function hintOf(hint: string, canStop: boolean): string {
  return hint
    .split(' · ')
    .map(part => part.replace(/^.*\(shift\+tab to cycle\)\s*/, '').trim())
    .filter(part => part !== '' && part !== '? for shortcuts' && part !== '← for agents' && !(canStop && part === 'esc to interrupt'))
    .join(' · ')
}

// what Claude Code writes before the row's own things
const PILLS: Readonly<Record<string, string>> = {
  default: '⏸ manual mode on · ',
  acceptEdits: '⏵⏵ accept edits on · ',
  plan: '⏸ plan mode on · ',
  auto: '⏵⏵ auto mode on · ',
  bypassPermissions: '⏵⏵ bypass permissions on · ',
}
export const pillColumns = (mode: string): number => (PILLS[mode] ?? '').length

const sum = (all: number[]): number => {
  const parts = all.filter(n => n > 0)
  return parts.reduce((a, b) => a + b, 0) + GAP * Math.max(0, parts.length - 1)
}

const leftParts = (f: Foot): number[] => [
  1, // +
  3 + (f.panel === '' ? 0 : cells(f.panel) + 1),
  f.agents === '' ? 0 : cells(f.agents) + 2,
  ...f.files.map(n => cells(n) + 4),
  f.more === 0 ? 0 : String(f.more).length + 3,
  cells(f.hint),
]
const rightParts = (f: Foot, i: FootIn): number[] => [
  cells(f.model),
  cells(f.effort),
  cells(i.modes),
  f.remote === '' ? 0 : cells(f.remote) + (i.isRemoteOn ? 2 : 0),
  cells(f.mode),
  i.isWorking ? 3 : 0,
]

/** The columns the row takes: the parts, two blanks between each two. */
export const widthOf = (f: Foot, i: FootIn): number => sum([...leftParts(f), ...rightParts(f, i)])

// "1 shell": something still runs. The rest of a hint is advice.
const isCount = (part: string) => /^\d+ \p{L}/u.test(part)

export function fitFoot(i: FootIn): Foot {
  const status = i.status ?? 0
  const f = fitBeside(i, status)
  if (status === 0 || status + GAP + sum(rightParts(f, i)) <= i.columns) return f
  // no room beside the status line whatever is given up: then Claude Code puts the right half on a row of its own
  return { ...fitBeside(i, null), isUnder: true }
}

// `status` null: each half has a row of its own
function fitBeside(i: FootIn, status: number | null): Foot {
  const f: Foot = {
    panel: i.panel,
    model: i.model,
    effort: i.effort,
    mode: i.mode,
    remote: i.remote,
    files: i.files.slice(0, CHIPS).map(n => cutMiddle(n, NAME)),
    more: Math.max(0, i.files.length - CHIPS),
    agents: i.agents > 0 ? i.agentsLabel : '',
    hint: i.hint,
  }
  // what the left half gives up makes no room beside the status line
  const over = (side: 'left' | 'right') =>
    status === null ? sum(side === 'left' ? leftParts(f) : rightParts(f, i)) > i.columns
      : widthOf(f, i) > i.columns || (side === 'right' && status > 0 && status + GAP + sum(rightParts(f, i)) > i.columns)
  const steps: ['left' | 'right', () => boolean][] = [ // each gives something up; true: it can give up more
    ['left', () => {
      // the advice goes from the end on, what still runs stays
      const parts = f.hint.split(' · ')
      const at = parts.findLastIndex(p => !isCount(p))
      if (at >= 0) parts.splice(at, 1)
      f.hint = parts.join(' · ')
      return parts.some(p => !isCount(p))
    }],
    ['left', () => ((f.panel = ''), false)],
    ['right', () => ((f.mode = i.modeShort), false)],
    ['left', () => ((f.files = f.files.map(n => cutMiddle(n, 12))), false)],
    ['left', () => {
      if (f.files.length === 0) return false
      f.files.pop()
      f.more++
      return f.files.length > 0
    }],
    ['left', () => ((f.agents = f.agents === '' ? '' : String(i.agents)), false)],
    ['right', () => ((f.remote = i.remote.split(' ')[0] ?? ''), false)],
    ['right', () => ((f.model = i.model.split(' ')[0] ?? i.model), false)],
    ['right', () => ((f.mode = cutMiddle(i.modeShort, 4)), false)],
    ['right', () => ((f.effort = cutMiddle(i.effort, 4)), false)],
    ['left', () => ((f.hint = ''), false)],
  ]
  for (const [side, give] of steps) while (over(side) && give());
  return f
}
