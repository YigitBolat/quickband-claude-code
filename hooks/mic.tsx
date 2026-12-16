// The microphone at the right of the input box. The site beside the box draws no Button, so this
// surface module draws the icon and hears the pointer itself, and tells the band what was clicked.
import type { ClientModule } from 'claude-code'

export type MicProps = {
  recording: boolean
  accent: string
  bad: string
  good: string
  chipText: string
  columns: number
  time: string // how long it has been recording, "0:07"
  wave: string // moves while recording; it does not measure your voice
  cancel: string
  send: string
}

const ICON = [' ▗█▖ ', '╰▝▀▘╯', ' ─┴─ '] // capsule, holder, foot

type Over = 'mic' | 'cancel' | 'send' | undefined

const Mic: ClientModule<MicProps, { over: Over }> = (props, surface) => {
  const { Box, Text } = surface.elements
  const over = surface.state?.over

  // the two buttons share the cell: "cancel" on the left, "send" on the right
  const split = Math.floor((props.columns - 1) / 2)
  const sideAt = (x: number): 'cancel' | 'send' => (x < split ? 'cancel' : 'send')

  surface.onPointer(e => {
    if (e.type === 'leave') surface.setState({ over: undefined })
    else if (e.type === 'enter' || e.type === 'move') {
      const next: Over = !props.recording ? 'mic' : e.y > 0 ? sideAt(e.x) : undefined
      if (next !== over) surface.setState({ over: next })
    } else if (e.type === 'down') {
      // the top row while recording is the timer: a click there does nothing
      if (!props.recording) surface.post({ mic: 'start' })
      else if (e.y > 0) surface.post({ mic: sideAt(e.x) })
    }
  })

  if (props.recording) {
    return (
      <Box flexDirection="column" width={props.columns}>
        <Box flexDirection="row" justifyContent="center" columnGap={1}>
          <Text color={props.bad as never}>●</Text>
          <Text bold>{props.time}</Text>
          {props.wave ? <Text color={props.accent as never}>{props.wave}</Text> : null}
        </Box>
        <Box flexDirection="row" columnGap={1}>
          <Box width={split} justifyContent="center">
            <Text color={props.bad as never} bold={over === 'cancel'} underline={over === 'cancel'}>{props.cancel}</Text>
          </Box>
          <Box width={props.columns - split - 1} justifyContent="center" backgroundColor={props.good as never}>
            <Text color={props.chipText as never} bold underline={over === 'send'}>{props.send}</Text>
          </Box>
        </Box>
      </Box>
    )
  }
  const isOver = over === 'mic'
  return (
    <Box flexDirection="column" alignItems="center" width={props.columns}>
      {ICON.map((line, i) => (
        <Text key={`l${i}`} color={(isOver ? props.accent : undefined) as never} bold={isOver}>{line}</Text>
      ))}
    </Box>
  )
}

export default Mic
