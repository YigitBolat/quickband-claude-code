// The small miner that sits beside the input box while the panel is away: a young cat or crab with its pick,
// nine pixels wide and six high, so three rows of half blocks. Pure.
import { drawPixels } from './look'
import type { Run } from './look'
import { PALETTE } from './mine-art'

// 'offline' and 'retry': Claude cannot be reached; it holds the loose end of its cable
export type MiniState = 'work' | 'ask' | 'idle' | 'offline' | 'retry'
export const MINI_WIDTH = 9
export const MINI_ROWS = 3

// e: the eyes, drawn or shut by the state
const CAT = [
  '.f...f.',
  '.ffbff.',
  '.fefef.',
  '.ffnff.',
  '.fhhhf.',
  '.v...v.',
]
const CRAB = [
  '.We.We.',
  '..d.d..',
  'c.ααα.c',
  'cssssdc',
  '.sppps.',
  '.d.d.d.',
]
const STEP: Readonly<Record<'cat' | 'crab', string>> = { cat: '..v.v..', crab: 'd..d..d' }
// the right pincer comes down to hold the plug
const CRAB_HOLDS: Readonly<Record<number, string>> = { 2: 'c.ααα..', 3: 'cssssd.' }
const PLUG: readonly string[] = ['<mm', '<<.', '<mm']
// a red cross where the signal would be
const CROSS: readonly string[] = ['R.R', '.R.', 'R.R']
// three bars of a signal being looked for: the pixels of each, from the shortest
const BARS: readonly (readonly (readonly [number, number])[])[] = [[[6, 2]], [[7, 1], [7, 2]], [[8, 0], [8, 1], [8, 2]]]

export function miniRows(miner: 'cat' | 'crab', state: MiniState, frame: number): Run[][] {
  const lost = state === 'offline' || state === 'retry'
  const art = miner === 'crab' ? (lost ? CRAB.map((r, y) => CRAB_HOLDS[y] ?? r) : CRAB) : CAT
  const grid = art.map(r => [...Array.from(r), '.', '.'])
  const put = (x: number, y: number, k: string) => {
    if (grid[y]?.[x] !== undefined) grid[y]![x] = k
  }
  const beat = state === 'work' ? Math.floor(Math.max(0, frame) / 2) % 2 : 0
  // which quarter of the slow blink or search it is in
  const slow = Math.floor(Math.max(0, frame) / 4) % 4
  // the eyes: open while it works or asks, shut when it sleeps, and while the cross is out
  const shut = state === 'idle' || (state === 'offline' && slow === 3)
  const eye = shut ? (miner === 'crab' ? 'd' : 'h') : 'k'
  for (let y = 0; y < grid.length; y++) for (let x = 0; x < MINI_WIDTH; x++) if (grid[y]![x] === 'e') grid[y]![x] = miner === 'crab' && !shut ? 'e' : eye
  if (state === 'work') {
    if (beat === 1) for (let x = 0; x < 7; x++) put(x, 5, STEP[miner][x]!)
    if (beat === 0) for (const [x, y, k] of [[7, 0, 'm'], [8, 0, 'm'], [8, 1, 'M'], [7, 1, 'w'], [7, 2, 'w'], [7, 3, 'w']] as const) put(x, y, k)
    else for (const [x, y, k] of [[7, 3, 'w'], [8, 2, 'm'], [8, 3, 'm'], [8, 4, 'M'], [8, 0, 'L'], [7, 1, 'W']] as const) put(x, y, k)
  } else if (lost) {
    PLUG.forEach((r, dy) => Array.from(r).forEach((k, dx) => k !== '.' && put(6 + dx, 3 + dy, k)))
    if (state === 'offline') {
      if (slow !== 3) CROSS.forEach((r, dy) => Array.from(r).forEach((k, dx) => k !== '.' && put(6 + dx, dy, k)))
    } else {
      BARS.forEach((bar, i) => bar.forEach(([x, y]) => put(x, y, i <= slow % 3 ? 'Q' : 'S')))
    }
  } else if (state === 'ask') {
    for (const [x, y] of [[7, 0], [8, 0], [8, 1], [7, 2], [7, 4]] as const) put(x, y, 'Q')
  } else {
    for (const [x, y] of [[7, 0], [8, 0], [8, 1], [7, 2], [8, 2]] as const) put(x, y, 'z')
  }
  return drawPixels(grid.map(r => r.join('')), PALETTE)
}
