// The outputs tab: the files Claude wrote or edited, day by day, for this chat, this folder or all of them.
import type { OutputItem } from '../../types'
import { cells, cutEnd, cutStart, padCells } from '../cards'
import type { Key } from '../i18n'
import { plain } from './kit'
import type { Kit } from './kit'

export type Scope = 'chat' | 'folder' | 'all'
const SCOPES: Scope[] = ['chat', 'folder', 'all']

export const PAGE = 15 // rows shown at a time

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)

// a name too long for its room loses its middle: the ending says what kind of file it is
const shortName = (name: string, room: number) => {
  if (cells(name) <= room) return name
  const end = cutStart(name, 9) // "…" and eight cells
  return cutEnd(name, room - cells(end) + 1).replace(/…$/, '') + end
}

export const fileKind = (path: string) => (/\.([A-Za-z0-9]+)$/.exec(nameOf(path))?.[1] ?? '_none').toLowerCase()

// Newest first and each file once, of the records in the scope. `chat`: the ids the chat on screen has gone by.
// A file belongs to a folder when it is in it or was written while working there.
export function listOutputs(records: OutputItem[], scope: Scope, chat: ReadonlySet<string>, folder: string): OutputItem[] {
  const under = folder.replace(/\/+$/, '') + '/'
  const listed = new Set<string>()
  return records
    .filter(x => scope === 'all' || (scope === 'chat' ? chat.has(x.session) : x.folder === folder || x.path.startsWith(under)))
    .sort((a, b) => b.at - a.at)
    .filter(x => !listed.has(x.path) && !!listed.add(x.path))
}

export type OutputRow = { path: string; time: string; dir: string; risky: boolean; gone: boolean }

export type OutputsProps = {
  day: string // the day shown, in words
  isToday: boolean
  scope: Scope
  kinds: [kind: string, count: number][] // of the files in the scope, most first
  filter: string // one of the kinds, or ''
  inScope: number
  listed: number // of the kind picked
  rows: OutputRow[] // the page shown
  paged: boolean // "more" has been pressed
  onPrev: () => unknown
  onNext: () => unknown
  onScope: (scope: Scope) => unknown
  onFilter: (kind: string) => unknown
  onOpen: (path: string) => unknown
  onFinder: (path: string) => unknown
  onPreview: (path: string) => unknown
  onCopy: (path: string) => unknown
  onMore: () => unknown
  onLess: () => unknown
}

const NONE: Record<Scope, Key> = { chat: 'noOutputsChat', folder: 'noOutputsFolder', all: 'noOutputs' }

export function outputsView(k: Kit, p: OutputsProps) {
  const { Box, Text, Button, t } = k
  const chip = (key: string, label: string, isChosen: boolean, onPress: () => unknown) =>
    isChosen ? k.btn(key, label, () => undefined, undefined, true, 'chosen') : k.btn(key, label, onPress)
  const nameW = Math.min(22, Math.max(8, ...p.rows.map(r => cells(nameOf(r.path)))))
  const fit = (n: string) => padCells(shortName(plain(n), nameW), nameW)
  const dirShort = (d: string, room = 16) => cutStart(plain(d), room)
  const rest = p.listed - p.rows.length
  return (
    <Box flexDirection="column">
      <Box flexDirection="row" columnGap={2}>
        {k.btn('day:prev', '◀', p.onPrev)}
        <Text bold>{p.day}</Text>
        {k.btn('day:next', '▶', p.isToday ? () => undefined : p.onNext, p.isToday ? k.colors.muted : undefined)}
        <Text color={k.colors.muted}>{p.listed === 1 ? t('filesCountOne') : t('filesCount', p.listed)}</Text>
      </Box>
      <Box flexDirection="row" columnGap={2} flexWrap="wrap">
        <Text color={k.colors.muted}>{t('outShow')}</Text>
        {SCOPES.map(s => chip(`scope:${s}`, t(`scope_${s}`), p.scope === s, () => p.onScope(s)))}
      </Box>
      {p.kinds.length < 2 ? null : (
        <Box flexDirection="row" columnGap={2} flexWrap="wrap">
          <Text color={k.colors.muted}>{t('outType')}</Text>
          {chip('flt:all', `${t('allTypes')} (${p.inScope})`, p.filter === '', () => p.onFilter(''))}
          {p.kinds.map(([kind, n]) =>
            chip(`flt:${kind}`, `${kind === '_none' ? t('filterNone') : `.${kind}`} (${n})`, p.filter === kind, () => p.onFilter(kind)),
          )}
        </Box>
      )}
      <Box flexDirection="column" marginTop={1}>
        {p.rows.length === 0 ? <Text color={k.colors.muted}>{t(NONE[p.scope])}</Text> : null}
        {p.rows.map((r, i) => {
          const name = nameOf(r.path)
          // in a side panel the folder stands after the name, as far as it fits, and the buttons have their own line
          const room = k.inner - 9 - (r.gone ? 12 : 0) - (r.risky ? 2 : 0) // after the time, the mark and the ⚠
          const shown = k.narrow ? shortName(plain(name), Math.max(12, room)) : ''
          const left = room - cells(shown)
          const line = [
            <Text color={k.colors.info}>{r.time}</Text>,
            <Text>{'  '}</Text>,
            r.risky ? <Text color={k.colors.warn}>⚠ </Text> : null,
            <Text bold color={r.gone ? k.colors.muted : undefined}>{k.narrow ? plain(shown) : fit(name)}</Text>,
            r.gone ? <Text color={k.colors.warn}>{`  ${t('outMissing')}`}</Text> : null,
            k.narrow ? (left >= 8 ? <Text color={k.colors.muted}>{`  ${dirShort(r.dir, left)}`}</Text> : null) : <Text color={k.colors.muted}>{`  ${dirShort(r.dir)}`}</Text>,
          ]
          // a file that is gone has nothing to open
          const head = r.gone ? (
            <Box key={`b:out:${i}`} flexDirection="row">
              {line}
            </Box>
          ) : (
            <Box key={`b:out:${i}`}>
              <Button key={`out:${i}`} plain hover={{ color: k.accent, underline: true }} onPress={() => p.onOpen(r.path)}>
                {line}
              </Button>
            </Box>
          )
          const acts = [
            r.gone ? null : k.action(`fin:${i}`, t('act_finder'), () => p.onFinder(r.path), k.colors.muted),
            r.gone ? null : k.action(`ql:${i}`, t('act_preview'), () => p.onPreview(r.path), k.colors.muted),
            k.action(`cp:${i}`, t('act_copy'), () => p.onCopy(r.path), k.colors.muted),
          ]
          return k.narrow ? (
            <Box key={`row:${i}`} flexDirection="column">
              {head}
              <Box flexDirection="row" columnGap={2} paddingLeft={7}>
                {acts}
              </Box>
            </Box>
          ) : (
            <Box key={`row:${i}`} flexDirection="row" columnGap={2}>
              {head}
              {acts}
            </Box>
          )
        })}
        <Box flexDirection="row" columnGap={3}>
          {rest > 0 ? k.action('out:more', `${t('chatMore')} (${rest})`, p.onMore) : null}
          {p.paged ? k.action('out:less', t('chatLess'), p.onLess, k.colors.muted) : null}
        </Box>
      </Box>
    </Box>
  )
}
