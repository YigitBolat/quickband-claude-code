// The folders tab: the folders you can limit Claude to, and adding and removing them. The line that says Claude
// is limited, with the button that lifts it, is above every tab.
import { cells, cutEnd, cutStart, padCells } from '../cards'
import { plain } from './kit'
import type { Kit } from './kit'

// `f`: as the file has it; `path`: the folder it means; a missing one is marked and cannot be made active
export type FolderRow = { f: string; path: string; name: string; shown: string; isThere: boolean }

export type FoldersProps = {
  folders: FolderRow[]
  root: string | null // the active folder
  here: string | null // the session's folder, when it can still be added: its name
  max: number
  more: number // folders of the file over the limit
  skipped: number // entries of the file that are no folder
  notList: boolean // the folders are there but are no list
  onUse: (f: string) => unknown
  onRemove: (f: string) => unknown
  onAddHere: () => unknown
  onPick: () => unknown
  onFile: () => unknown
}

export function foldersView(k: Kit, p: FoldersProps) {
  const { Box, Text, Button, t } = k
  // beside a narrow panel's name stand what a click does and the × button
  const nameW = Math.min(24, k.narrow ? Math.max(10, k.inner - 26) : 24, Math.max(6, ...p.folders.map(x => cells(x.name))))
  const fitName = (n: string) => padCells(cutEnd(plain(n), nameW), nameW)
  // on a wide row the path has what the name, the words after it and the × leave
  const note = (x: FolderRow) => (x.path === p.root ? t('activeMark') : x.isThere ? t('workHere') : '')
  const pathRoom = (x: FolderRow) => k.inner - 2 - nameW - (note(x) === '' ? 0 : cells(note(x)) + 2) - (x.isThere ? 0 : cells(t('folderMissing')) + 2) - 2 - 3
  const isFull = p.folders.length >= p.max
  return (
    <Box flexDirection="column">
      <Text color={k.colors.muted} wrap="wrap">{p.folders.length === 0 ? t('noFolders') : t('foldersHint')}</Text>
      {p.folders.map((x, i) => (
        <Box key={`f:${i}`} flexDirection={k.narrow ? 'column' : 'row'}>
          <Box flexDirection="row" columnGap={2}>
            <Box key={`b:dir:${i}`}>
              <Button key={`dir:${i}`} plain hover={{ color: k.accent, underline: true }} onPress={() => p.onUse(x.f)}>
                {x.path === p.root ? (
                  <Text bold color={k.colors.good}>{`✓ ${fitName(x.name)}  ${t('activeMark')}`}</Text>
                ) : (
                  <Text>{`  ${fitName(x.name)}${x.isThere ? `  ${t('workHere')}` : ''}`}</Text>
                )}
                {x.isThere ? null : <Text color={k.colors.warn}>{`  ${t('folderMissing')}`}</Text>}
                {k.narrow || pathRoom(x) < 8 ? null : <Text color={k.colors.muted}>{`  ${cutStart(plain(x.shown), pathRoom(x))}`}</Text>}
              </Button>
            </Box>
            {k.btn(`rm:${i}`, '×', () => p.onRemove(x.f), k.colors.muted)}
          </Box>
          {k.narrow ? (
            <Box paddingLeft={2}>
              <Text color={k.colors.muted} wrap="truncate-start">{plain(x.shown)}</Text>
            </Box>
          ) : null}
        </Box>
      ))}
      <Box flexDirection="row" columnGap={3} flexWrap="wrap" marginTop={1}>
        {isFull || p.here === null ? null : k.action('add:here', t('addHere', plain(p.here)), p.onAddHere)}
        {isFull ? <Text color={k.colors.muted}>{t('maxFolders', p.max)}</Text> : k.action('add', t('add'), p.onPick)}
      </Box>
      {p.more === 0 ? null : <Text color={k.colors.warn} wrap="wrap">{t('moreFolders', p.more, p.max)}</Text>}
      {p.notList ? <Text color={k.colors.warn} wrap="wrap">{t('foldersNotList')}</Text> : null}
      {p.notList ? k.action('openfile', t('openFile'), p.onFile) : null}
      {p.skipped === 0 ? null : <Text color={k.colors.warn} wrap="wrap">{t('skippedFolders', p.skipped)}</Text>}
      {p.root === null ? <Text color={k.colors.muted}>{t('noActive')}</Text> : null}
    </Box>
  )
}
