// The picture behind the interface, drawn by its own small module: a frame redraws these marks and nothing else.
// Without motion there is no timer at all.
import type { ClientModule } from 'claude-code'
import { SKY_MS, drift, isStill, marks, parted } from './backdrop'
import type { Density, Mark, Scene } from './backdrop'
import { beat } from './beat'

export type SkyProps = {
  scene: Scene
  density: Density
  columns: number
  rows: number
  foot?: number // rows at the bottom that stay empty: the input box and what is around it
  colors: string[] // faint, soft, bright
  isMoving: boolean
  // The picture can be laid in two: the marks as they are most of the time, which are drawn once, and over them the few that
  // look otherwise in this frame.
  layer?: 'rest' | 'live'
}

const timers = new WeakMap<object, () => void>()
const same = (a: readonly Mark[], b: readonly Mark[]) => a.length === b.length && a.every((m, i) => m.x === b[i]!.x && m.y === b[i]!.y && m.glyph === b[i]!.glyph && m.tone === b[i]!.tone)

// the frame it stands at is kept where it starts nothing: the state is written only when the picture is another
const frames = new WeakMap<object, number>()

const Sky: ClientModule<SkyProps, number> = (props, surface) => {
  const { Box, Text } = surface.elements
  const at = (frame: number): Mark[] => {
    const { scene, columns, rows, density, foot } = props
    if (props.layer === undefined) return marks(scene, columns, rows, density, frame, foot)
    return parted(scene, columns, rows, density, frame, foot)[props.layer]
  }
  const moves = props.layer !== 'rest' && props.isMoving && !isStill(props.scene) && !surface.isMotionReduced && surface.isWindowFocused
  // the timer looks at the props of now: another size or scene does not start it anew
  looks.set(surface, at)
  if (moves && !timers.has(surface)) {
    timers.set(surface, beat(surface, SKY_MS, () => {
      const was = frames.get(surface) ?? 0
      const next = drift(was)
      frames.set(surface, next)
      const look = looks.get(surface)
      if (look !== undefined && !same(look(was), look(next))) surface.setState(next)
    }))
  } else if (!moves) {
    timers.get(surface)?.()
    timers.delete(surface)
  }
  return (
    <Box width={props.columns} height={props.rows}>
      {at(frames.get(surface) ?? 0).map(m => (
        <Box key={`${m.x}:${m.y}`} position="absolute" left={m.x} top={m.y}>
          <Text color={props.colors[m.tone] as never}>{m.glyph}</Text>
        </Box>
      ))}
    </Box>
  )
}
const looks = new WeakMap<object, (frame: number) => Mark[]>()

export default Sky
