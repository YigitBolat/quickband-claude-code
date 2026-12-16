// What the little mining scene does for each event. Pure: no UI, no timer, no randomness.
import type { Link } from './net'

export type MineKind = 'dig' | 'place' | 'boom'
export type MineCount = Record<MineKind, number>
export type MineEvent = { n: number; kind: MineKind; material?: Material } // n grows by one for each event of the session
export type MineStatus = 'busy' | 'waiting' | 'idle'
export type Block = 'soil' | 'stone' | 'ore'
// what is in front of the miner: it says what kind of thing is being worked on
export type Material = 'rock' | 'code' | 'text' | 'config' | 'web' | 'data' | 'crystal' | 'powder'
// the loop played while Claude works; 'wait' is the plain one, striking with the pick
export type Job = 'wait' | 'think' | 'carve' | 'plan' | 'inspect' | 'drill' | 'build' | 'fuse' | 'helper'
export type Doing = { job: Job; material: Material }
// what the line that turns while Claude works says it is doing
export type Mood = 'requesting' | 'responding' | 'thinking' | 'tool-input' | 'tool-use'
// 'ask' is only a picture: it stands for waiting for the person.
// 'offline' and 'retry' are loops of their own: the connection is the news then, not the work
export type Act = 'rest' | 'win' | 'tired' | 'ask' | 'offline' | 'retry' | Job | MineKind
// hop: 0 or left out is none, 1..5 the frame of a hop being played over the rest or the calm loop;
// mouse: the act playing is a dig the mouse asked for (a picture only)
export type Scene = {
  act: Act; frame: number; seen: number; queue: MineKind[]; wall: Block[]; mined: number; wasBusy: boolean; hop?: number; mouse?: boolean
  doing: Doing // the loop Claude's work asks for now
  material: Material // what is in front at this moment: the loop's, or that of the tool a burst is for
  loads: Material[] // the material of each queued burst
  busy: number // frames of work in this turn
  rested: number // how many of those there were at the last sit-down
}

export const FRAME_MS = 166
export const LENGTH: Record<Act, number> = {
  rest: 1, ask: 1, win: 10, tired: 24, dig: 6, place: 5, boom: 8,
  wait: 12, think: 24, carve: 12, plan: 16, inspect: 12, drill: 8, build: 12, fuse: 8, helper: 12,
  offline: 24, retry: 16,
}
export const TIRED_AFTER = 720 // two minutes of work at six frames a second
const TIRED_EVERY = 240
const PLAIN: Doing = { job: 'wait', material: 'rock' }
const JOBS: readonly Act[] = ['wait', 'think', 'carve', 'plan', 'inspect', 'drill', 'build', 'fuse', 'helper']
const isLoop = (a: Act) => JOBS.includes(a) || a === 'tired'
const isTrouble = (a: Act) => a === 'offline' || a === 'retry'

// how high the cat is lifted in each frame of a hop: one pixel is all the room above it
export const HOP: readonly number[] = [1, 1, 1, 0, 0]
// the first column of the front block: the art draws the wall from here, and a click from here on is on the wall side
export const FRONT = 13

const WALL = 12 // blocks in view, nearest first
const QUEUE = 3 // tools that may wait for their turn

const MATERIALS: Readonly<Record<string, Material>> = {
  ts: 'code', tsx: 'code', js: 'code', jsx: 'code', mjs: 'code', py: 'code', swift: 'code', go: 'code', rs: 'code', java: 'code',
  c: 'code', h: 'code', cpp: 'code', rb: 'code', sh: 'code', kt: 'code', php: 'code', ipynb: 'code',
  md: 'text', txt: 'text', rst: 'text',
  json: 'config', yaml: 'config', yml: 'config', toml: 'config', env: 'config', ini: 'config', lock: 'config',
  html: 'web', css: 'web', scss: 'web', svg: 'web',
  csv: 'data', sql: 'data', png: 'data', jpg: 'data', jpeg: 'data', gif: 'data', pdf: 'data',
}

export function materialOf(path: string | undefined): Material {
  if (typeof path !== 'string') return 'rock'
  const name = path.slice(path.lastIndexOf('/') + 1)
  const dot = name.lastIndexOf('.')
  if (dot < 0) return 'rock'
  const ext = name.slice(dot + 1).toLowerCase()
  return Object.prototype.hasOwnProperty.call(MATERIALS, ext) ? MATERIALS[ext]! : 'rock'
}

// The loop for this moment: the tool that is running, or else what the model is doing.
export function doingFor(tool: string | null, path: string | undefined, mood: Mood | undefined): Doing {
  if (tool !== null) {
    if (tool === 'Agent' || tool === 'Task') return { job: 'helper', material: 'rock' }
    const kind = kindOf(tool)
    if (kind === 'boom') return { job: 'fuse', material: 'powder' }
    if (kind === 'place') return { job: 'build', material: materialOf(path) }
    if (kind === 'dig') {
      return tool === 'Read' || tool === 'Grep' || tool === 'Glob'
        ? { job: 'inspect', material: materialOf(path) }
        : { job: 'drill', material: 'crystal' }
    }
    return PLAIN
  }
  if (mood === 'thinking') return { job: 'think', material: 'rock' }
  if (mood === 'responding') return { job: 'carve', material: 'text' }
  if (mood === 'tool-input') return { job: 'plan', material: 'text' }
  return PLAIN
}

export function kindOf(tool: string): MineKind | null {
  // a switch, not a lookup object: a tool called "constructor" must not find anything
  switch (tool) {
    case 'Read':
    case 'Grep':
    case 'Glob':
    case 'WebSearch':
    case 'WebFetch':
      return 'dig'
    case 'Write':
    case 'Edit':
    case 'MultiEdit':
    case 'NotebookEdit':
      return 'place'
    case 'Bash':
      return 'boom'
    default:
      // a connected (MCP) tool is mostly a lookup; whatever it does, it is work being done
      return typeof tool === 'string' && tool.startsWith('mcp__') ? 'dig' : null
  }
}

// Whether the call really happened, so that it may be counted and played. A refusal at the prompt and a tool
// that failed come back as an error, and nothing was done. The one error that did happen: a command that ran and
// ended with an exit code other than 0, whose text starts with "Exit code N". When in doubt: not counted.
export function ran(tool: string, result: unknown): boolean {
  const r = (typeof result === 'object' && result !== null ? result : null) as { deny?: unknown; isError?: unknown; text?: unknown; result?: unknown } | null
  if (r === null || r.deny !== undefined) return false
  if (r.isError !== true) return true
  if (tool !== 'Bash') return false
  const text = typeof r.text === 'string' ? r.text : typeof r.result === 'string' ? r.result : ''
  const code = /^\s*(?:error:\s*)?exit code\s+(\d+)/i.exec(text)?.[1]
  return code !== undefined && Number(code) > 0
}

// a fixed shuffle of the index, so the wall looks random and is the same every time
export function blockAt(i: number): Block {
  const k = Number.isFinite(i) && i > 0 ? Math.trunc(i) : 0
  let h = Math.imul(k + 1, 0x9e3779b1)
  h ^= h >>> 15
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  const r = (h >>> 0) % 10
  return r < 5 ? 'soil' : r < 8 ? 'stone' : 'ore'
}

const wallFrom = (from: number, n: number): Block[] => Array.from({ length: n }, (_, j) => blockAt(from + j))

const isKind = (k: unknown): k is MineKind => k === 'dig' || k === 'place' || k === 'boom'
const isEvent = (e: unknown): e is MineEvent => {
  const o = e as MineEvent | null
  return typeof o === 'object' && o !== null && typeof o.n === 'number' && Number.isFinite(o.n) && isKind(o.kind)
}
// the events that are well formed, oldest first
const clean = (events: unknown): MineEvent[] => (Array.isArray(events) ? events.filter(isEvent).sort((a, b) => a.n - b.n) : [])

export function newScene(events: readonly MineEvent[]): Scene {
  const seen = clean(events).reduce((m, e) => Math.max(m, e.n), 0)
  return { act: 'rest', frame: 0, seen, queue: [], wall: wallFrom(0, WALL), mined: WALL, wasBusy: false, doing: PLAIN, material: 'rock', loads: [], busy: 0, rested: 0 }
}

// what comes after an act that is over (or has to give way) when the turn is over
function settle(s: Scene): Scene {
  const still = { ...s, frame: 0, queue: [], loads: [], material: 'rock' as Material, busy: 0, rested: 0 }
  if (s.act === 'win' || !s.wasBusy) return { ...still, act: 'rest', wasBusy: false }
  return { ...still, act: 'win' }
}

// the next act after one has ended, or when the calm loop has to give way
function next(s: Scene, status: MineStatus): Scene {
  if (status === 'idle') return settle(s)
  const [kind, ...queue] = s.queue
  if (kind) {
    const [material, ...loads] = s.loads
    return { ...s, act: kind, frame: 0, queue, loads, material: material ?? 'rock' }
  }
  return { ...s, act: s.doing.job, frame: 0, material: s.doing.material }
}

// the wall after an action is done
function mine(s: Scene): Scene {
  if (s.act === 'dig') return { ...s, wall: [...s.wall.slice(1), blockAt(s.mined)], mined: s.mined + 1 }
  if (s.act === 'place') return { ...s, wall: [blockAt(s.mined), ...s.wall.slice(0, -1)], mined: s.mined + 1 }
  if (s.act === 'boom') return { ...s, wall: [...s.wall.slice(2), blockAt(s.mined), blockAt(s.mined + 1)], mined: s.mined + 2 }
  return s
}

// new props arrived
export function hear(s: Scene, events: readonly MineEvent[], status: MineStatus, doing: Doing = PLAIN, link: Link = 'ok'): Scene {
  const fresh = clean(events).filter(e => e.n > s.seen)
  const seen = fresh.reduce((m, e) => Math.max(m, e.n), s.seen)
  // a lost connection takes over at once: nothing is queued, a hop or a click ends, and no cheer is owed
  // for a turn that ended while it was lost
  if (link !== 'ok') {
    return {
      ...plain(s), seen, doing, wall: [...s.wall], queue: [], loads: [], material: 'rock', busy: status === 'idle' ? 0 : s.busy,
      act: link, frame: s.act === link ? s.frame : 0, wasBusy: status === 'busy' || (status === 'waiting' && s.wasBusy),
    }
  }
  // it is back: from the rest, the news decide what comes
  const back = isTrouble(s.act) ? { ...s, act: 'rest' as Act, frame: 0 } : s
  let t: Scene = {
    ...back, seen, doing, wall: [...back.wall],
    queue: [...back.queue, ...fresh.map(e => e.kind)].slice(-QUEUE),
    loads: [...back.loads, ...fresh.map(e => e.material ?? 'rock')].slice(-QUEUE),
  }
  // a hop is not cut: what the news means is decided when it is over
  if (hopping(t)) {
    if (status === 'idle') { t.queue = []; t.loads = [] }
    if (status === 'busy') t.wasBusy = true
    return t
  }
  if (status === 'idle') {
    t.queue = []
    t.loads = []
    // a playing action (and the cheer) goes on; the loop and the rest are decided now
    if (t.act === 'rest') return { ...t, wasBusy: false }
    if (isLoop(t.act)) return settle(t)
    return t
  }
  if (status === 'busy') {
    t.wasBusy = true
    if (t.act === 'rest' || t.act === 'win' || isLoop(t.act)) {
      // a loop already running is left alone when there is nothing new to play and the work is the same
      const same = isLoop(t.act) && t.queue.length === 0 && (t.act === doing.job || t.act === 'tired') && t.material === doing.material
      if (same) return t
      t = next(t, status)
    }
  }
  return t
}

// one frame later
export function step(s: Scene, status: MineStatus): Scene {
  if (hopping(s)) {
    // the loop under the hop goes on, unless Claude waits for the person
    const frame = isLoop(s.act) && status !== 'waiting' ? (s.frame + 1) % LENGTH[s.act] : s.frame
    if (s.hop! < HOP.length) return { ...s, hop: s.hop! + 1, frame, queue: [...s.queue], wall: [...s.wall] }
    return hear(plain({ ...s, frame }), [], status, s.doing)
  }
  // goes round until the news say otherwise, whether or not Claude works
  if (isTrouble(s.act)) return status === 'waiting' ? s : { ...s, frame: (s.frame + 1) % LENGTH[s.act], queue: [], wall: [...s.wall] }
  if (s.mouse && s.frame + 1 >= LENGTH.dig) {
    const done = mine(plain({ ...s, queue: [...s.queue], wall: [...s.wall] }))
    // waiting stands still: go back to what it was
    return status === 'waiting' ? { ...done, act: done.wasBusy ? done.doing.job : 'rest', frame: 0 } : next(done, status)
  }
  if ((status === 'waiting' && !s.mouse) || s.act === 'rest') return s
  if (status === 'idle' && isLoop(s.act)) return settle({ ...s, queue: [], wall: [...s.wall] })
  const counted = status === 'busy' ? s.busy + 1 : s.busy
  if (s.frame + 1 < LENGTH[s.act]) return { ...s, busy: counted, frame: s.frame + 1, queue: [...s.queue], wall: [...s.wall] }
  const done = mine({ ...s, busy: counted, queue: [...s.queue], wall: [...s.wall] })
  // a long turn: at the end of a plain or a thinking loop it sits down for a moment, now and then
  const due = status === 'busy' && counted >= TIRED_AFTER && counted - done.rested >= TIRED_EVERY
  if (due && done.queue.length === 0 && (done.act === 'wait' || done.act === 'think')) return { ...done, act: 'tired', frame: 0, rested: counted }
  return next(done, status)
}

// Three pictures a second instead of six: not every other one, but the ones that tell the movement - the pick up, the
// spark, the pick back - so a blow is seen and a step is never left out. The time a loop takes stays about the same.
export const CALM: Readonly<Record<Act, readonly number[]>> = {
  rest: [0], ask: [0], win: [0, 1, 3, 5, 7, 9], tired: [0, 2, 4, 6, 8, 10, 12, 14, 17, 18, 19, 21], dig: [1, 3, 5], place: [1, 3, 4], boom: [0, 2, 4, 5, 7],
  wait: [1, 3, 4, 7, 9, 11], think: [0, 2, 4, 6, 8, 10, 13, 15, 16, 18, 21, 22], carve: [0, 1, 3, 4, 6, 7, 9, 11], plan: [0, 2, 4, 6, 8, 10, 13, 15],
  inspect: [0, 2, 4, 6, 8, 10], drill: [0, 2, 5, 7], build: [0, 3, 4, 7, 9, 10], fuse: [0, 2, 5, 7], helper: [0, 3, 5, 6, 7, 10],
  offline: [2, 5, 6, 8, 10, 13, 15, 16, 18, 20, 22, 23], retry: [1, 3, 4, 6, 8, 10, 12, 14],
}

/** The next picture of the calm kind. The scene is the same one, some of its frames are passed over. */
export function calmStep(s: Scene, status: MineStatus): Scene {
  // a hop is five frames: up for two pictures, down for one
  if (hopping(s)) return step(step(s, status), status)
  let next = step(s, status)
  for (let i = 0; i < 5 && isMoving(next, status) && !hopping(next) && !CALM[next.act].includes(next.frame); i++) next = step(next, status)
  return next
}

// whether a timer is needed
export function isMoving(s: Scene, status: MineStatus): boolean {
  if (hopping(s) || s?.mouse === true) return true
  return s.act !== 'rest' && status !== 'waiting'
}

// the scene without the mouse's marks, as it was before the click
function plain(s: Scene): Scene {
  const { hop: _hop, mouse: _mouse, ...rest } = s
  return rest
}

const hopping = (s: Scene) => typeof s?.hop === 'number' && s.hop >= 1 && s.hop <= HOP.length

// how many pixels the cat is lifted now
export function lift(s: Scene): number {
  return hopping(s) ? HOP[s.hop! - 1]! : 0
}

// a left click at column x of the region (at rest and while waiting it plays the same): the cat hops, or digs when the click is on the wall side
export function click(s: Scene, x: number): Scene {
  if (typeof s !== 'object' || s === null || hopping(s) || s.mouse === true) return s
  if (s.act !== 'rest' && !isLoop(s.act)) return s // an action or the cheer is on: clicks do not pile up
  if (Number.isFinite(x) && x >= FRONT) return { ...s, act: 'dig', frame: 0, mouse: true, queue: [...s.queue], wall: [...s.wall] }
  return { ...s, hop: 1, queue: [...s.queue], wall: [...s.wall] }
}
