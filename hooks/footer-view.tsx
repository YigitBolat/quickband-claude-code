// The row under the input box in the look of the desktop app: files, panel and agents at the left, the model, the
// effort, the mode and the stop button at the right. Holds no state; what a press does is handed over.
import type { RenderElement } from 'claude-code'
import type { Ink } from './cards-view'
import { GAP } from './footer'
import type { Foot } from './footer'

const button = (k: Ink, key: string, words: unknown, onPress: () => unknown, hover: Record<string, unknown>): RenderElement => {
  const { Box, Button } = k
  return <Box key={`b:${key}`} flexShrink={0}><Button key={key} plain hover={hover as never} onPress={onPress}>{words as never}</Button></Box>
}

export type LeftDoes = {
  add: () => unknown
  panel: () => unknown
  agents: () => unknown
  show: (index: number) => unknown // the file's name was pressed
  remove: (index: number) => unknown
  list: () => unknown // "+2": the files that are not shown here
}

/** +  ◫ Panel  ● 2 agents  not.md ✕. Words without a ground of their own keep the terminal's colour: it may be light. */
export function leftFoot(k: Ink, f: Foot, o: { isPanelUp: boolean }, does: LeftDoes): RenderElement {
  const { Box, Text, colors } = k
  const lit = { color: colors.accent, bold: true }
  const ground = colors.card === undefined ? {} : { backgroundColor: colors.card }
  return (
    <Box flexDirection="row" columnGap={GAP}>
      {button(k, 'files:add', <Text bold>+</Text>, does.add, lit)}
      {button(k, 'panel:toggle', (
        <Text color={o.isPanelUp ? colors.info : colors.muted} bold={o.isPanelUp} {...(o.isPanelUp ? ground : {})}>{` ${o.isPanelUp ? '◨' : '◫'} ${f.panel === '' ? '' : `${f.panel} `}`}</Text>
      ), does.panel, lit)}
      {f.agents === '' ? null : button(k, 'foot:agents', <Text><Text color={colors.good}>● </Text>{f.agents}</Text>, does.agents, lit)}
      {f.files.map((name, i) => (
        <Box key={`chip:${i}`} flexDirection="row" flexShrink={0} paddingX={1} columnGap={1} {...ground}>
          {button(k, `foot:file:${i}`, <Text color={colors.text}>{name}</Text>, () => does.show(i), { underline: true })}
          {button(k, `file:rm:${i}`, <Text color={colors.muted}>✕</Text>, () => does.remove(i), { color: colors.bad, bold: true })}
        </Box>
      ))}
      {f.more === 0 ? null : button(k, 'foot:more', <Text color={colors.muted} {...ground}>{` +${f.more} `}</Text>, does.list, lit)}
      {f.hint === '' ? null : <Text key="hint" color={colors.muted} wrap="truncate-end">{f.hint}</Text>}
    </Box>
  )
}

export type RightDoes = { menu: (id: 'model' | 'effort' | 'mode') => unknown; remote: () => unknown; stop: (() => unknown) | null }

/**
 * Opus 5.5  High  ○ Remote  Auto  ■. The model and the effort stand here and not at the left: that half makes way
 * for what Claude Code has to say, for seconds after a paste.
 */
export function rightFoot(k: Ink, f: Foot, o: { modes: string; link: string; modeColor: string | undefined }, does: RightDoes): RenderElement {
  const { Box, Text, colors } = k
  const isOn = o.link === 'on'
  const lit = { color: colors.accent, bold: true }
  return (
    <Box flexDirection="row" columnGap={GAP}>
      {o.modes === '' ? null : <Text key="modes" color={colors.muted}>{o.modes}</Text>}
      {button(k, 'sel:model', <Text>{f.model}</Text>, () => does.menu('model'), lit)}
      {button(k, 'sel:effort', <Text color={colors.muted}>{f.effort}</Text>, () => does.menu('effort'), lit)}
      {f.remote === '' ? null : button(
        k, 'sel:remote',
        isOn
          ? <Text color={colors.chipText} backgroundColor={colors.edits} bold>{` ${f.remote} `}</Text>
          : <Text color={o.link === 'off' ? colors.muted : colors.edits}>{f.remote}</Text>,
        does.remote, isOn ? { underline: true } : { color: colors.edits, underline: true },
      )}
      {button(k, 'sel:mode', <Text {...(o.modeColor === undefined ? {} : { color: o.modeColor })}>{f.mode}</Text>, () => does.menu('mode'), lit)}
      {does.stop === null ? null : button(k, 'stop', <Text backgroundColor={colors.accent} color={colors.chipText} bold>{' ■ '}</Text>, does.stop, { color: colors.chipText, underline: true })}
    </Box>
  )
}
