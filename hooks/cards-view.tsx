// How the conversation is drawn in the look of the desktop app: your message on a rounded plate, every step of
// Claude's on a thin line with a dot of its state, a command on a plate with its output. Holds no state and calls
// nothing; what a click does is handed over.
import type { Elements, RenderElement } from 'claude-code'
import type { Key } from './i18n'
import { plateOf, saidGround } from './palette'
import type { Palette } from './palette'
import { COMMAND_LINES, OPEN_LINES, SAID_LINES, cells, cutEnd, commandLines, foldLines, foldRows, saidRows } from './cards'
import type { Card, CallState, DiffRow } from './cards'

export type Ink = {
  Box: Elements['terminal']['Box']
  Text: Elements['terminal']['Text']
  Button: Elements['terminal']['Button']
  t: (key: Key, ...values: (string | number)[]) => string
  colors: Palette
}
type Drawn = RenderElement | null

// Two columns for the dot and the line, one left free at the right edge.
export const GUTTER = 2
export const EDGE = 1
const PAD = 2 // inside a plate, so that its words stand under yours

/** Columns a plate's words have, in a conversation this wide. */
export const roomIn = (columns: number, gutter = GUTTER) => Math.max(12, columns - gutter - EDGE - PAD * 2)

// a frame takes one column at each side itself
const padOf = (p: Palette) => (p.card === undefined ? PAD - 1 : PAD)
const isHex = (c: string | undefined): c is string => c !== undefined && c.startsWith('#')

// One character across all the room there is. The room is not known to the cell, so more are drawn and the rest is cut.
function across(k: Ink, ch: string, columns: number, color: string, inverse?: true): RenderElement {
  const { Box, Text } = k
  return (
    <Box flexGrow={1} flexShrink={1} height={1} overflow="hidden">
      <Text color={color} {...(inverse ? { inverse } : {})}>{ch.repeat(Math.max(40, columns + 24))}</Text>
    </Box>
  )
}

// The rounded edge of a plate: half a row, its corners cut by a quarter cell. The lower one is drawn inside out, as
// Terminal.app draws a block a little low in its cell and a gap would show above it.
function edge(k: Ink, columns: number, ground: string, isTop: boolean): RenderElement {
  const { Box, Text } = k
  const inverse = isTop ? {} : ({ inverse: true } as const)
  const corner = (ch: string) => (
    <Box width={1} flexShrink={0}><Text color={ground} {...inverse}>{ch}</Text></Box>
  )
  return (
    <Box flexDirection="row" height={1} overflow="hidden">
      {corner(isTop ? '▗' : '▙')}
      {across(k, '▄', columns, ground, isTop ? undefined : true)}
      {corner(isTop ? '▖' : '▟')}
    </Box>
  )
}

/** A filled plate with rounded corners, its parts under one another with a line between them. */
export function plate(k: Ink, columns: number, parts: unknown[], ground = k.colors.card): RenderElement {
  const { Box, Text, colors } = k
  const shown = parts.filter(p => p !== null)
  const rule = (i: number) => <Box key={`rule:${i}`} height={1} overflow="hidden"><Text color={colors.track}>{'─'.repeat(Math.max(40, columns + 24))}</Text></Box>
  // Claude Code's own look has no ground for a plate: a thin frame instead
  if (ground === undefined) {
    return (
      <Box flexDirection="column" borderStyle="round" borderColor={colors.track}>
        {shown.flatMap((p, i) => [i === 0 ? null : rule(i), <Box key={`part:${i}`} flexDirection="column">{p as never}</Box>]) as never}
      </Box>
    )
  }
  return (
    <Box flexDirection="column">
      {edge(k, columns, ground, true)}
      <Box flexDirection="column" backgroundColor={ground}>
        {shown.flatMap((p, i) => [i === 0 ? null : rule(i), <Box key={`part:${i}`} flexDirection="column">{p as never}</Box>]) as never}
      </Box>
      {edge(k, columns, ground, false)}
    </Box>
  )
}

/** Your message: three rows of it, a click shows the rest. */
export function saidPlate(k: Ink, o: { text: string; columns: number; isOpen: boolean; canFold: boolean; onToggle: () => unknown }): RenderElement {
  const { Box, Text, Button, t, colors } = k
  const rows = saidRows(o.text, roomIn(o.columns, 0))
  const isLong = o.canFold && rows > SAID_LINES + 1
  return (
    <Box flexDirection="column" marginTop={1} marginRight={EDGE}>
      {plate(k, o.columns, [
        <Box flexDirection="column" paddingX={padOf(colors)}>
          <Text color={colors.text} {...(isLong && !o.isOpen ? { maxLines: SAID_LINES } : {})}>{o.text}</Text>
          {!isLong ? null : (
            <Button key="said" plain hover={{ color: colors.accent }} onPress={o.onToggle}>
              <Text color={colors.muted}>{o.isOpen ? `⌃ ${t('card_less')}` : `⌄ ${t('card_more', rows - SAID_LINES)}`}</Text>
            </Button>
          )}
        </Box>,
      ], saidGround(colors))}
    </Box>
  )
}

/** One step: the line that comes from the step before, the dot, and beside the rest of it the line that goes on. */
export function step(k: Ink, o: { dot: string; color: string; above: boolean; beside: number }, body: unknown): RenderElement {
  const { Box, Text, colors } = k
  return (
    <Box flexDirection="column" marginRight={EDGE}>
      <Text color={colors.track}>{o.above ? '│' : ' '}</Text>
      <Box flexDirection="row">
        <Box key="mark" width={GUTTER} flexShrink={0} overflow="hidden">
          <Text color={o.color}>{o.dot}</Text>
          {o.beside <= 0 ? null : (
            <Box position="absolute" top={1} left={0} width={1}>
              <Text color={colors.track}>{'│\n'.repeat(Math.min(3000, o.beside)).trimEnd()}</Text>
            </Box>
          )}
        </Box>
        <Box flexDirection="column" flexGrow={1} flexShrink={1}>{body as never}</Box>
      </Box>
    </Box>
  )
}

export const stateColor = (p: Palette, s: CallState): string => (s === 'ok' ? p.good : s === 'back' || s === 'no' ? p.muted : s === 'bad' ? p.bad : s === 'stop' ? p.warn : p.accent)

export type Does = { toggle: () => unknown; open: (path: string) => unknown; copy: (text: string) => unknown; reveal: (path: string) => unknown }
export type CardAt = {
  id: string // ends the keys of its buttons, where several cards stand in one drawing
  columns: number // of the conversation
  above: boolean
  isOpen: boolean
  canFold: boolean // the classic layout has no mouse: there ctrl+o shows the rest
  isQuiet: boolean // its group may still take in more calls: the command alone, so that nothing grows and shrinks
}

// "206 more lines ⌄ ─────────── copy"
function moreRow(k: Ink, at: CardAt, hidden: number | 'unknown', does: Does, side: { key: string; label: string; onPress: () => unknown } | null): RenderElement {
  const { Box, Text, Button, t, colors } = k
  if (!at.canFold) return hidden === 'unknown' ? <Box key="more" /> : <Text key="more" color={colors.muted}>{hidden > 0 ? t('card_rest', hidden) : t('card_full')}</Text>
  const label = at.isOpen ? `${t('card_less')} ⌃` : hidden === 'unknown' ? `${t('card_on')} ⌄` : hidden > 0 ? `${t('card_more', hidden)} ⌄` : `${t('card_all')} ⌄`
  return (
    <Box key="more" flexDirection="row" columnGap={1}>
      <Box flexShrink={0}>
        <Button key={`unfold${at.id}`} plain hover={{ color: colors.accent }} onPress={does.toggle}>
          <Text color={colors.muted}>{label}</Text>
        </Button>
      </Box>
      {across(k, '─', at.columns, colors.track)}
      {side === null ? null : (
        <Box flexShrink={0}>
          <Button key={side.key} plain hover={{ color: colors.accent }} onPress={side.onPress}>
            <Text color={colors.muted} underline>{side.label}</Text>
          </Button>
        </Box>
      )}
    </Box>
  )
}

const tall = (lines: readonly string[], width: number) => lines.reduce((n, l) => n + Math.max(1, Math.ceil(cells(l) / width)), 0)

function shell(k: Ink, card: Card, at: CardAt, does: Does): { plate: Drawn; rows: number; isFoldable: boolean } {
  const { Box, Text, t, colors } = k
  if (card.body?.kind !== 'shell') return { plate: null, rows: 0, isFoldable: false }
  const width = roomIn(at.columns)
  const { command, out, err } = card.body
  const cut = at.isQuiet ? null : card.body.cut
  if (command === '' && !at.isOpen) return { plate: null, rows: 0, isFoldable: true }
  const cmd = commandLines(command, width - 2, at.isOpen ? OPEN_LINES : COMMAND_LINES)
  const raw = [out, err].filter(x => x.trim() !== '').join('\n')
  const f = foldLines(at.isQuiet ? '' : raw, { isOpen: at.isOpen, width, cut })
  const isFoldable = !at.isQuiet && (f.isFoldable || cmd.more > 0 || at.isOpen)
  // of a cut output nothing is copied as if it were the whole, and the lines that are missing are not counted
  const saved = cut?.path ?? null
  const side = cut !== null ? (saved === null ? null : { key: `reveal${at.id}`, label: t('card_reveal'), onPress: () => does.reveal(saved) })
    : raw === '' ? null : { key: `copy${at.id}`, label: t('code_copy'), onPress: () => does.copy(raw) }
  const fold = isFoldable || side?.key.startsWith('reveal') ? moreRow(k, at, cut !== null ? 'unknown' : f.hidden, does, side) : null
  const text = (key: string, lines: string[]) =>
    lines.length === 0 ? null : <Text key={key} color={colors.text} wrap={at.isOpen ? 'wrap' : 'truncate-end'}>{lines.map(l => (l === '' ? ' ' : l)).join('\n')}</Text>
  const isMiddle = (f.hidden > 0 || cut !== null) && !at.isOpen
  return {
    isFoldable,
    rows: cmd.rows.length + (at.isOpen ? tall(f.head, width) : f.head.length) + f.tail.length + 7,
    plate: plate(k, at.columns, [
      cmd.rows.length === 0 ? null : <Box flexDirection="column" paddingX={padOf(colors)}>
        {cmd.rows.map((row, i) => (
          <Text key={`cmd:${i}`} color={colors.text} wrap="truncate-end">
            <Text color={colors.muted}>{i === 0 ? '$ ' : '↳ '}</Text>
            {cmd.more > 0 && i === cmd.rows.length - 1 ? `${row} …` : row}
          </Text>
        ))}
        {f.head.length === 0 && cut === null ? fold : null}
      </Box>,
      f.head.length === 0 && cut === null ? null : (
        <Box flexDirection="column" paddingX={padOf(colors)}>
          {text('head', f.head)}
          {isMiddle ? fold : null}
          {text('tail', f.tail)}
          {at.isOpen && f.hidden > 0 && cut === null ? <Text color={colors.muted}>{t('card_rest', f.hidden)}</Text> : null}
          {cut === null ? null : <Text color={colors.warn}>{cut.size === '' ? t('card_cutOnly') : t('card_cut', cut.size)}</Text>}
          {isMiddle ? null : fold}
        </Box>
      ),
    ]),
  }
}

function diff(k: Ink, card: Card, at: CardAt, does: Does): { plate: Drawn; rows: number; isFoldable: boolean } {
  const { Box, Text, t, colors } = k
  if (card.body?.kind !== 'diff' || at.isQuiet) return { plate: null, rows: 0, isFoldable: false }
  const f = foldRows(card.body.rows, at.isOpen)
  const digits = f.rows.reduce((n, r) => Math.max(n, r.at === null ? 0 : String(r.at).length), 0)
  const tint = (r: DiffRow) => {
    const own = r.sign === '+' ? colors.good : r.sign === '-' ? colors.bad : undefined
    return isHex(own) && isHex(colors.card) ? { backgroundColor: plateOf(colors, colors.card, own, 0.16) } : {}
  }
  const file = card.file
  return {
    isFoldable: f.isFoldable,
    rows: f.rows.length + 5,
    plate: plate(k, at.columns, [
      <Box flexDirection="column">
        {f.rows.map((r, i) => (
          <Box key={`d:${i}`} paddingX={padOf(colors)} {...tint(r)}>
            <Text wrap="truncate-end" color={r.sign === ' ' ? colors.muted : colors.text}>
              {digits === 0 ? null : <Text color={colors.muted}>{`${(r.at === null ? '' : String(r.at)).padStart(digits)} `}</Text>}
              <Text color={r.sign === '+' ? colors.good : r.sign === '-' ? colors.bad : colors.muted}>{r.sign === '-' ? '− ' : `${r.sign} `}</Text>
              {r.text === '' ? ' ' : r.text}
            </Text>
          </Box>
        ))}
        {at.isOpen && f.hidden > 0 ? <Box paddingX={padOf(colors)}><Text color={colors.muted}>{t('card_rest', f.hidden)}</Text></Box> : null}
        {f.isFoldable ? <Box paddingX={padOf(colors)} flexDirection="column">{moreRow(k, at, f.hidden, does, file === null ? null : { key: `edit${at.id}`, label: t('card_open'), onPress: () => does.open(file) })}</Box> : null}
      </Box>,
    ]),
  }
}

/** A call as a step: its dot, the tool's name, what it was done to, and the plate under it. */
export function callStep(k: Ink, card: Card, at: CardAt, does: Does): RenderElement {
  const { Box, Text, Button, colors } = k
  const body = card.body === null ? null : card.body.kind === 'shell' ? shell(k, card, at, does) : diff(k, card, at, does)
  const isAnswer = card.body?.kind === 'shell' && card.body.command === '' // of another tool: there is nothing to see until it is opened
  const color = stateColor(colors, card.state)
  const file = card.file
  const note = card.note === '' ? null : card.state === 'bad' ? `✕ ${card.note}` : card.state === 'stop' ? `■ ${card.note}` : card.state === 'no' ? `⊘ ${card.note}` : card.note
  const name = <Text color={colors.muted}>{card.name}</Text>
  // what it was done to stays readable beside a long complaint
  const what = cutEnd(card.what, Math.max(12, Math.floor((at.columns - GUTTER - EDGE) * (note === null ? 1 : 0.6)) - cells(card.name) - 4))
  return step(k, { dot: '●', color, above: at.above, beside: body?.plate ? body.rows : 0 }, [
    <Box key="head" flexDirection="row" columnGap={2}>
      <Box key="b:name" flexShrink={0}>
        {body?.isFoldable && at.canFold ? <Button key={`name${at.id}`} plain hover={{ color: colors.accent }} onPress={does.toggle}>{name}</Button> : name}
      </Box>
      {card.what === '' ? null : (
        <Box key="b:what" flexShrink={0}>
          {file === null
            ? <Text color={colors.muted} wrap="truncate-end">{what}</Text>
            : <Button key={`file${at.id}`} plain hover={{ color: colors.accent, underline: true }} onPress={() => does.open(file)}><Text wrap="truncate-end">{what}</Text></Button>}
        </Box>
      )}
      {card.plus + card.minus === 0 ? null : (
        <Box key="b:count" flexShrink={0}>
          <Text>
            <Text color={colors.good}>{`+${card.plus}`}</Text>
            {card.minus === 0 ? null : <Text color={colors.bad}>{` −${card.minus}`}</Text>}
          </Text>
        </Box>
      )}
      {!isAnswer || !at.canFold ? null : (
        <Box key="b:unfold" flexShrink={0}>
          <Button key={`open${at.id}`} plain hover={{ color: colors.accent }} onPress={does.toggle}><Text color={colors.muted}>{at.isOpen ? '⌃' : '⌄'}</Text></Button>
        </Box>
      )}
      {note === null ? null : (
        <Box key="b:note" flexShrink={1}>
          <Text color={card.state === 'bad' || card.state === 'stop' || card.state === 'run' ? color : colors.muted} wrap="truncate-end">{note}</Text>
        </Box>
      )}
    </Box>,
    body?.plate ?? null,
  ])
}

/** A run of calls on one line; while it is at work, the call it is at stands under it on a line of its own. */
export function groupStep(k: Ink, o: { text: string; note: string; state: CallState; columns: number; above: boolean; isOpen: boolean; now: Card | null }, onToggle: (() => unknown) | null): RenderElement {
  const { Box, Text, Button, colors } = k
  const color = stateColor(colors, o.state)
  // a Button folds its words over two rows rather than cut them: they are cut here
  const room = Math.max(12, o.columns - GUTTER - EDGE - 1)
  const text = cutEnd(onToggle === null ? o.text : `${o.text} ${o.isOpen ? '⌃' : '⌄'}`, room)
  const left = room - cells(text) - 2
  const line = (
    <Text color={colors.muted} wrap="truncate-end">
      {text}
      {o.note === '' || left < 8 ? null : <Text color={o.state === 'ok' ? colors.muted : color}>{`  ${cutEnd(o.note, left)}`}</Text>}
    </Text>
  )
  const said = o.now === null ? '' : o.now.body?.kind === 'shell' && o.now.body.command !== '' ? `$ ${commandLines(o.now.body.command, 400, 1).rows[0] ?? ''}` : `${o.now.name}  ${o.now.what || '…'}`
  return step(k, { dot: '●', color, above: o.above, beside: o.now !== null || o.isOpen ? 1 : 0 }, [
    <Box key="b:unfold">
      {onToggle === null ? line : <Button key="unfold" plain hover={{ color: colors.accent }} onPress={onToggle}>{line}</Button>}
    </Box>,
    o.now === null ? null : <Text key="now" color={colors.muted} wrap="truncate-end">{said}</Text>,
  ])
}
