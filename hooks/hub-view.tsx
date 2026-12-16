// The hub's moving pictures: the card of what Claude is doing and the week's bars. It owns its frames and its
// clock, so a frame redraws these rows and not the whole panel; when nothing moves there is no timer.
import type { ClientModule } from 'claude-code'
import { CALM_MS, SMOOTH_MS, beat } from './beat'
import { keep } from './bounded'
import { FRAME_MS } from './mine'
import { GROW_FRAMES, chartRows, nowRows } from './hub'
import { miniRows } from './mini'
import type { MiniState } from './mini'
import type { NowCard, Tones } from './hub'
import type { Run } from './look'

// isCalm: three pictures a second, of every second frame; asks: the hooks module is asked now and then what is new
// isStill: nothing has happened for a while
export type HubProps = { isCalm?: boolean; asks?: boolean; isStill?: boolean } & (
  | { kind: 'now' | 'strip'; columns: number; tones?: Tones; card: NowCard; row?: 0 | 1 } // the strip is one row of the card, the first if none is named
  | { kind: 'mini'; columns: number; miner: 'cat' | 'crab'; state: MiniState }
  | { kind: 'chart'; columns: number; tones?: Tones; values: number[]; labels: string[] }
)

// frame counts on; `since` is the frame at which the time now in the props arrived, `said` which time that was
type Held = { frame: number; said: string; since: number }

const timers = new WeakMap<object, () => void>()
const pieces = new Map<string, unknown>()
const PIECES_MOST = 160
export const ASK_FRAMES = 4 // two thirds of a second: how old what a picture says can be

function release(surface: object) {
  timers.get(surface)?.()
  timers.delete(surface)
}

// what still moves at this frame
const moving = (p: HubProps, held: Held) =>
  p.kind === 'chart' ? held.frame < GROW_FRAMES : p.kind === 'mini' ? p.state !== 'idle' && p.state !== 'ask' && !(p.isStill && p.state !== 'work') : p.card?.state === 'work' && !(p.kind === 'strip' && p.row === 1)
const hasCard = (p: HubProps): p is Extract<HubProps, { card: NowCard }> => p.kind === 'now' || p.kind === 'strip'

const Hub: ClientModule<HubProps, Held> = (props, surface) => {
  const { Box, Text } = surface.elements
  const columns = Math.max(0, Math.trunc(Number.isFinite(props.columns) ? props.columns : 0))
  const elapsed = hasCard(props) && Number.isFinite(props.card?.elapsed) ? Math.trunc(props.card.elapsed) : 0
  // another turn, another state or another time: the count on top of it starts again
  const said = hasCard(props) ? `${props.card?.state}:${props.card?.turn ?? 0}:${elapsed}` : ''

  let held = surface.state
  if (held === undefined) {
    held = { frame: 0, said, since: 0 }
    surface.setState(held)
  } else if (held.said !== said) {
    held = { ...held, said, since: held.frame }
    surface.setState(held)
  }

  const { isCalm = false, asks = false } = props
  // the timer reads the state at its own time: the props of this call may be old by then
  if (moving(props, held) && !surface.isMotionReduced) {
    if (!timers.has(surface)) {
      timers.set(surface, beat(surface, isCalm ? CALM_MS : SMOOTH_MS, () => {
        const h = surface.state
        if (h === undefined) return
        const next = { ...h, frame: h.frame + (isCalm ? 2 : 1) }
        if (asks && next.frame % ASK_FRAMES === 0) surface.post({ ask: true })
        surface.setState(next)
      }))
    }
  } else release(surface)

  let rows: Run[][]
  if (hasCard(props)) {
    const passed = props.card.state === 'work' ? Math.floor(((held.frame - held.since) * FRAME_MS) / 1000) : 0
    rows = nowRows({ ...props.card, elapsed: elapsed + passed }, surface.isMotionReduced ? 0 : held.frame, columns, props.tones, isCalm)
    if (props.kind === 'strip') rows = rows.slice(props.row ?? 0, (props.row ?? 0) + 1)
  } else if (props.kind === 'mini') {
    rows = miniRows(props.miner, props.state, surface.isMotionReduced ? 0 : held.frame)
  } else {
    rows = chartRows(props.values ?? [], props.labels ?? [], columns, surface.isMotionReduced ? GROW_FRAMES : held.frame, props.tones)
  }
  return (
    <Box flexDirection="column" width={columns}>
      {rows.map((row, y) => (
        <Text key={`r${y}`} wrap="truncate-end">
          {row.map((r, x) => {
            // making an element is the dear part, and from one picture to the next most pieces are the same
            const key = `${x}|${r.color}|${r.backgroundColor}|${r.text}`
            let piece = pieces.get(key)
            if (piece === undefined) keep(pieces, key, (piece = <Text key={`c${x}`} color={r.color as never} backgroundColor={r.backgroundColor as never}>{r.text}</Text>), PIECES_MOST)
            return piece as never
          })}
        </Text>
      ))}
    </Box>
  )
}

export default Hub
