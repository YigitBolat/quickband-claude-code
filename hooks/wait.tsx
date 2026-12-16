// The line that turns while Claude works: three dots a light runs over, what is being done, and for how long.
// It keeps its own clock, so a second costs this row and nothing else.
import type { ClientModule } from 'claude-code'
import { CALM_MS, beat } from './beat'
import { tookText } from './look'
import type { Lang } from './i18n'

export type WaitProps = {
  word: string
  passed: number // milliseconds the turn had lasted when the props were made; under zero: not known
  language: Lang
  tones: string[] // bright, half, faint
  text?: string // none: the terminal's own
  muted: string
  isMoving: boolean
  isCalm?: boolean // the light goes on three times a second
}

export const WAIT_MS = 240
type Held = { frame: number; since: number; passed: number; word: string }

// the light goes over the dots and is away for two frames
export function dots(frame: number, tones: readonly string[]): string[] {
  return [0, 1, 2].map(i => {
    const back = (((frame - i) % 5) + 5) % 5
    return tones[back === 0 ? 0 : back === 1 ? 1 : 2] ?? tones[0] ?? ''
  })
}

const STILL_MS = 1000 // where nothing may move only the time goes on
const paces = new WeakMap<object, number>() // how often a line is drawn; it stays what it was at the first drawing

const Wait: ClientModule<WaitProps, Held> = (props, surface) => {
  const { Box, Text } = surface.elements
  let held = surface.state
  if (held === undefined || held.passed !== props.passed || held.word !== props.word) {
    held = { frame: held?.frame ?? 0, since: held?.frame ?? 0, passed: props.passed, word: props.word }
    surface.setState(held)
  }
  const moves = props.isMoving && !surface.isMotionReduced
  let pace = paces.get(surface)
  if (pace === undefined) {
    pace = !moves ? STILL_MS : props.isCalm ? CALM_MS : WAIT_MS
    paces.set(surface, pace)
    beat(surface, pace, () => {
      const h = surface.state
      if (h !== undefined) surface.setState({ ...h, frame: h.frame + 1 })
    })
  }
  const lit = moves ? dots(held.frame, props.tones) : [props.tones[0], props.tones[0], props.tones[0]]
  const ms = props.passed < 0 ? -1 : props.passed + (held.frame - held.since) * pace
  return (
    <Box flexDirection="row">
      <Text wrap="truncate-end">
        {lit.map((c, i) => <Text key={`d${i}`} color={c as never}>•</Text>)}
        <Text {...(props.text === undefined ? {} : { color: props.text as never })} bold>{` ${props.word}…`}</Text>
        {ms < 1000 ? null : <Text color={props.muted as never}>{`  ${tookText(ms, props.language)}`}</Text>}
      </Text>
    </Box>
  )
}

export default Wait
