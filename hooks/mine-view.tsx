// The little mining scene at the foot of the side panel: five rows of picture and one row of counters.
// It owns its frames and its clock, so a frame redraws these six rows and not the whole panel.
import type { ClientModule, ClientPointerEvent } from 'claude-code'
import { CALM_MS, SMOOTH_MS, beat } from './beat'
import { keep } from './bounded'
import { cutRows, joined } from './look'
import type { Run } from './look'
import { calmStep, click, hear, isMoving, lift, newScene, step } from './mine'
import type { Link } from './net'
import type { Doing, MineCount, MineEvent, MineStatus, Scene } from './mine'
import { SCENE_ROWS, drawScene } from './mine-art'
import type { Miner } from './mine-art'

export type MineProps = {
  miner?: Miner // whose picture it is; the cat when not said
  doing?: Doing // what Claude is at: the loop and what stands in front
  link?: Link // whether Claude can be reached; when it cannot, that is the picture
  status: MineStatus
  events: MineEvent[]
  columns: number
  session: MineCount // this conversation
  today: MineCount
  legend: string // what the two numbers are, "chat/today"
  muted?: string // the colour of that word
  // The region can be cut in three: what moves stands in a corner (SPLIT columns, SPLIT_ROWS rows), and the blocks beyond and
  // the ground with the counters are drawn again only when they look otherwise. All are told the same; `n` grows, so they
  // know which of them heard the latest.
  part?: Part
  n?: number
  isStill?: boolean // nothing has happened for a while: a lost connection stands still too
  isCalm?: boolean // three pictures a second instead of six
  asks?: boolean // the hooks module is asked now and then what is new: its answer brings the next props, without a drawing of the panel
  inks?: string[] // the counters' colours where the blocks' own are too pale to read: on a light ground
}

export type Part = 'left' | 'right' | 'ground'
export const SPLIT = 22 // most loops stay before it; a helper, a cheer and a signal reach over, and then the next part moves too
export const SPLIT_ROWS = SCENE_ROWS - 1

type Held = { scene: Scene; status: MineStatus; heard: string; ticks: number }

// the counters take the colours of the blocks they count
const COUNTERS = [
  { kind: 'dig', mark: '▼', color: '#b57fa6' },
  { kind: 'place', mark: '▲', color: '#7aa6cc' },
  { kind: 'boom', mark: '✸', color: '#f2a93b' },
] as const

// The module function runs again for its own setState, so the one timer is kept here, by the surface
// (the same object on every call), and never started twice.
const timers = new WeakMap<object, () => void>()

function release(surface: object) {
  timers.get(surface)?.()
  timers.delete(surface)
}

function tick(surface: { state: Held | undefined; setState: (h: Held) => void; post: (data: { ask: true }) => void; isMotionReduced: boolean }, isCalm: boolean, asks: boolean) {
  const held = surface.state
  if (held === undefined) return
  const scene = (isCalm ? calmStep : step)(held.scene, held.status)
  const ticks = (held.ticks + 1) % (isCalm ? 2 : 4)
  if (asks && ticks === 0) surface.post({ ask: true })
  surface.setState({ ...held, scene, ticks })
  if (!isMoving(scene, held.status)) release(surface)
  if (surface === shared.left) tellOthers({ ...held, scene }, surface.isMotionReduced)
}

// a left click on the picture: the cat hops, or digs on the wall side. Only a picture: nothing is counted or sent.
// The state is read at the click, so a click lands on the scene as it is now; the timer is started by the redraw
// that the new state brings.
function press(surface: { state: Held | undefined; setState: (h: Held) => void; isMotionReduced: boolean }, x: number, y: number) {
  const held = surface.state
  if (held === undefined || surface.isMotionReduced) return
  if (y >= SCENE_ROWS) return // the counter row is not part of the picture
  const scene = click(held.scene, x)
  if (scene !== held.scene) surface.setState({ ...held, scene })
}

// the listener stays until another takes its place: set once for each region
const listening = new WeakSet<object>()
function listen(surface: { onPointer: (fn: (e: ClientPointerEvent) => void) => unknown }, hit: (x: number, y: number) => unknown) {
  if (listening.has(surface)) return
  listening.add(surface)
  surface.onPointer(e => {
    if (e.type === 'down' && e.button === 'left') hit(e.x, e.y)
  })
}

// what the props said last, to know when there is news for the scene
const heardOf = (p: MineProps) => `${p.status}|${p.link ?? 'ok'}|${p.doing?.job}:${p.doing?.material}|${p.events.map(e => `${e.n}${e.kind}`).join(',')}`

const count = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0)

// the counter row, exactly `columns` wide: the legend goes first when the room is short, then the counters are cut
function counterRow(p: MineProps, columns: number): Run[] {
  const parts: Run[] = []
  for (const [i, c] of COUNTERS.entries()) {
    if (parts.length > 0) parts.push({ text: '  ' })
    parts.push({ text: `${c.mark} ${count(p.session[c.kind])}/${count(p.today[c.kind])}`, color: p.inks?.[i] ?? c.color })
  }
  const out: Run[] = []
  let used = 0
  for (const r of parts) {
    const room = columns - used
    if (room <= 0) break
    const text = Array.from(r.text).slice(0, room).join('')
    out.push({ ...r, text })
    used += Array.from(text).length
  }
  const legend = typeof p.legend === 'string' ? p.legend : ''
  const legendWidth = Array.from(legend).length
  if (legendWidth > 0 && columns - used >= legendWidth + 2) {
    out.push({ text: ' '.repeat(columns - used - legendWidth) }, { text: legend, color: p.muted ?? 'inactive' })
  } else if (used < columns) {
    out.push({ text: ' '.repeat(columns - used) })
  }
  return out
}

// What stands on screen of this scene. Waiting for you it stands with a question (a click still plays); reduced motion: the
// picture of the rest, or a still one of the lost connection. Either way the real scene waits in the state.
function shownOf(held: Pick<Held, 'scene' | 'status'>, isStill: boolean): { scene: Scene; up: number } {
  const lost = held.scene.act === 'offline' || held.scene.act === 'retry'
  if (isStill) return { scene: { ...held.scene, act: lost ? held.scene.act : 'rest', frame: 0 }, up: 0 }
  const up = lift(held.scene)
  const asking = held.status === 'waiting' && up === 0 && held.scene.mouse !== true
  return { scene: asking ? { ...held.scene, act: 'ask', frame: 0 } : held.scene, up }
}

// Rows ready to be drawn, whole or a part of them, what they say in one word, and their elements.
type Rows = { rows: Run[][]; said: string; tree?: unknown }
type Picture = (part?: Part) => Rows
// A loop's pictures come round again and again: each is made once, and cut once.
const made = new Map<string, Picture>()
const MADE_MOST = 40 // the longest loop, what is played between, and the counters
function cutOnce(key: string, columns: number, make: () => Run[][]): Picture {
  let p = made.get(key)
  if (p === undefined) {
    let all: Run[][] | undefined
    const parts = new Map<Part | undefined, Rows>()
    p = part => {
      let cut = parts.get(part)
      if (cut === undefined) {
        all ??= make()
        const rows = (part === undefined ? all : part === 'ground' ? all.slice(SPLIT_ROWS) : cutRows(all.slice(0, SPLIT_ROWS), part === 'left' ? 0 : SPLIT, part === 'left' ? SPLIT : columns)).map(joined)
        parts.set(part, (cut = { rows, said: JSON.stringify(rows) }))
      }
      return cut
    }
    keep(made, key, p, MADE_MOST)
  }
  return p
}
const sceneOf = ({ scene: s, up }: { scene: Scene; up: number }, columns: number, miner: Miner | undefined): Picture =>
  cutOnce(`${columns}|${miner}|${s.act}|${s.frame}|${up}|${s.material}|${s.mined}|${s.wall.join()}`, columns, () => drawScene(s, columns, up, miner))
const countsOf = (p: MineProps, columns: number): Picture =>
  cutOnce(`counts|${columns}|${JSON.stringify([p.session, p.today, p.legend, p.muted, p.inks])}`, columns, () => [...Array.from({ length: SPLIT_ROWS }, () => []), counterRow(p, columns)])

// the parts of the one miner of the panel, for each other: the first one moves, the others follow
type Follower = { surface: { state: unknown; setState: (n: never) => void }; said: string }
type Seen = Pick<Held, 'scene' | 'status'>
const shared: { left?: object; held?: Seen; props?: MineProps; followers: Map<Part, Follower> } = { followers: new Map() }
const partSaid = (part: Part, held: Seen, isStill: boolean, p: MineProps) => sceneOf(shownOf(held, isStill), p.columns, p.miner)(part).said + (part === 'ground' ? countsOf(p, p.columns)(part).said : '')
function tellOthers(held: Seen, isStill: boolean) {
  shared.held = held
  const p = shared.props
  if (p === undefined) return
  for (const [part, f] of shared.followers) {
    const said = partSaid(part, held, isStill, p)
    if (said === f.said) continue
    f.said = said
    try {
      f.surface.setState((Number(f.surface.state ?? 0) + 1) as never)
    } catch {
      shared.followers.delete(part) // it is gone; the next drawing of the panel brings another
    }
  }
}

const latest = (p: MineProps): MineProps => (shared.props !== undefined && (shared.props.n ?? 0) > (p.n ?? 0) ? shared.props : p)

const Mine: ClientModule<MineProps, Held> = (given, surface) => {
  const { Box, Text } = surface.elements
  const events = Array.isArray(given.events) ? given.events : []
  const columns = Math.max(0, Math.trunc(Number.isFinite(given.columns) ? given.columns : 0))
  const props = { ...given, events, columns }
  // making the elements is most of the work of a picture: they are kept with it
  const draw = (rows: Rows, under: Rows | null, width: number) => {
    const key = under === null ? '' : under.said
    const had = rows.tree as { key: string; tree: ReturnType<typeof Box> } | undefined
    if (had?.key === key) return had.tree
    const tree = (
      <Box flexDirection="column" width={width}>
        {[...rows.rows, ...(under?.rows.filter(r => r.length > 0) ?? [])].map((row, y) => (
          <Text key={`r${y}`}>
            {row.map((r, x) => (
              <Text key={`c${x}`} color={r.color as never} backgroundColor={r.backgroundColor as never}>{r.text}</Text>
            ))}
          </Text>
        ))}
      </Box>
    )
    rows.tree = { key, tree }
    return tree
  }

  if (props.part === 'right' || props.part === 'ground') {
    const { part } = props
    const own = { ...latest(props), columns }
    const held = shared.held ?? { scene: newScene(events), status: props.status }
    shared.followers.set(part, { surface: surface as unknown as Follower['surface'], said: partSaid(part, held, surface.isMotionReduced, own) })
    listen(surface, (x, y) => shared.left !== undefined && press(shared.left as never, part === 'right' ? x + SPLIT : x, part === 'ground' ? y + SPLIT_ROWS : y))
    const scene = sceneOf(shownOf(held, surface.isMotionReduced), columns, props.miner)(part)
    return part === 'right' ? draw(scene, null, columns - SPLIT) : draw(scene, countsOf(own, columns)(part), columns)
  }

  const heard = heardOf(props)
  // new props go through `hear` first: it is what wakes the scene, and `isMoving` of a scene that
  // has not heard them is false
  let held = surface.state
  if (held === undefined || held.heard !== heard) {
    held = { scene: hear(held?.scene ?? newScene(events), events, props.status, props.doing, props.link), status: props.status, heard, ticks: held?.ticks ?? 0 }
    surface.setState(held)
  }

  listen(surface, (x, y) => press(surface, x, y))

  const isWaiting = props.isStill === true && held.status === 'idle' && (held.scene.act === 'offline' || held.scene.act === 'retry')
  const wanted = isMoving(held.scene, held.status) && !surface.isMotionReduced && !isWaiting
  if (wanted && !timers.has(surface)) timers.set(surface, beat(surface, props.isCalm ? CALM_MS : SMOOTH_MS, () => tick(surface, props.isCalm === true, props.asks === true)))
  else if (!wanted) release(surface)

  const scene = sceneOf(shownOf(held, surface.isMotionReduced), columns, props.miner)
  if (props.part !== 'left') return draw(scene(), countsOf(props, columns)(), columns)
  shared.left = surface
  shared.held = held
  shared.props = props
  return draw(scene('left'), null, SPLIT)
}

export default Mine
