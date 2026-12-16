// The project tab: the folder, one plain sentence about what is saved, and the files that are not.
import { cells, cutStart, saidRows } from '../cards'
import { ago, clip } from '../chats'
import { PAGE, packRows } from '../fit'
import type { Key } from '../i18n'
import { plain } from './kit'
import type { Kit } from './kit'

export type ChangeKind = 'new' | 'edited' | 'deleted' | 'moved' | 'conflict'
export type Change = { kind: ChangeKind; path: string } // the path as git says it, from the repository's top

export type Project = {
  isRepo: boolean
  top: string // the repository's top folder
  branch: string | null
  ahead: number
  behind: number
  changes: Change[]
  last: { message: string; at: number } | null // the last commit
  problem: string // what to say when git could not tell; '' when it answered, or there is no repository
}

export const NO_PROJECT: Project = { isRepo: false, top: '', branch: null, ahead: 0, behind: 0, changes: [], last: null, problem: '' }

type Ran = { exitCode: number; stdout: string; stderr: string }

const CONFLICTS = new Set(['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU'])

const kindOfCode = (x: string, y: string): ChangeKind =>
  x === '?' ? 'new'
    : CONFLICTS.has(x + y) ? 'conflict'
      : y === 'D' || (x === 'D' && y === ' ') ? 'deleted'
        : x === 'R' || y === 'R' ? 'moved'
          : x === 'A' || x === 'C' ? 'new'
            : 'edited'

// `git status --porcelain=v1 --branch -z`: "## main...origin/main [ahead 1, behind 2]", then "XY path" for each
// file, every entry ended by a NUL; after a moved or copied file comes its old name, as an entry of its own.
export function parseStatus(out: string): Pick<Project, 'isRepo' | 'branch' | 'ahead' | 'behind' | 'changes'> {
  const entries = out.split('\0').filter(e => e !== '')
  const head = entries[0] ?? ''
  if (!head.startsWith('## ')) return { isRepo: false, branch: null, ahead: 0, behind: 0, changes: [] }
  const m = /^## (?:No commits yet on |Initial commit on )?([^\s.]+(?:\.[^\s.]+)*?)(?:\.\.\.\S+)?(?: \[(.*)\])?$/.exec(head.trimEnd())
  const branch = head.startsWith('## HEAD (no branch)') ? 'HEAD' : (m?.[1] ?? null)
  const ahead = Number(/ahead (\d+)/.exec(m?.[2] ?? '')?.[1] ?? 0)
  const behind = Number(/behind (\d+)/.exec(m?.[2] ?? '')?.[1] ?? 0)
  const changes: Change[] = []
  for (let i = 1; i < entries.length; i++) {
    const x = entries[i]![0] ?? ' '
    const y = entries[i]![1] ?? ' '
    changes.push({ kind: kindOfCode(x, y), path: entries[i]!.slice(3) })
    if ('RC'.includes(x) || 'RC'.includes(y)) i++
  }
  return { isRepo: true, branch, ahead, behind, changes }
}

// `run` runs a read-only git command in the project's folder, with git speaking English.
export async function readProject(run: (args: string[]) => Promise<Ran>, failed: (why: string) => string): Promise<Project> {
  const status = ['status', '--porcelain=v1', '--branch', '-z']
  const why = (err: unknown) => (err instanceof Error ? err.message : String(err)).split('\n')[0]!.slice(0, 160)
  let found: Project
  try {
    const r = await run(status)
    if (r.exitCode !== 0) {
      // LC_ALL=C: "not a git repository" is read from the message
      if (/not a git repository/i.test(r.stderr)) return NO_PROJECT
      return { ...NO_PROJECT, problem: failed((r.stderr || r.stdout).trim().split('\n')[0]?.slice(0, 160) || `exit ${r.exitCode}`) }
    }
    found = { ...NO_PROJECT, ...parseStatus(r.stdout) }
  } catch (err) {
    // it could not start, or did not answer in time
    return { ...NO_PROJECT, problem: failed(why(err)) }
  }
  if (!found.isRepo) return found
  // A folder git does not track yet is one entry, whatever is in it: then every file is listed. A listing too
  // long to wait for leaves the folders as they were.
  if (found.changes.some(c => c.kind === 'new' && c.path.endsWith('/'))) {
    try {
      const all = await run([...status, '--untracked-files=all'])
      if (all.exitCode === 0) {
        const { changes } = parseStatus(all.stdout)
        if (changes.length >= found.changes.length) found.changes = changes
      }
    } catch {
      // the first listing stands
    }
  }
  try {
    const top = await run(['rev-parse', '--show-toplevel'])
    if (top.exitCode === 0) found.top = top.stdout.replace(/\n$/, '')
    const log = await run(['log', '-1', '--no-show-signature', '--format=%ct %s'])
    const m = log.exitCode === 0 ? /^(\d+) ?(.*)/.exec(log.stdout) : null
    if (m) found.last = { at: Number(m[1]) * 1000, message: m[2] ?? '' }
  } catch {
    // the list of changes stands without them
  }
  return found
}

const AGO: Record<ReturnType<typeof ago>['key'], Key> = {
  chatNow: 'agoNow',
  chatMinutes: 'agoMinutes',
  chatHours: 'agoHours',
  chatYesterday: 'agoYesterday',
  chatDays: 'agoDays',
}

// "3 files not committed, 2 commits not pushed; last: <message>, 2 h ago"
export function summary(t: Kit['t'], p: Project, now: number): string {
  const n = p.changes.length
  const state = [
    n > 0 ? t(n === 1 ? 'unsavedOne' : 'unsaved', n) : p.ahead === 0 && p.behind === 0 ? t('allSaved') : '',
    p.ahead > 0 ? t(p.ahead === 1 ? 'unpushedOne' : 'unpushed', p.ahead) : '',
    p.behind > 0 ? t(p.behind === 1 ? 'behindOne' : 'behind', p.behind) : '',
  ].filter(x => x !== '').join(', ')
  if (p.last === null) return `${state}; ${t('noCommit')}`
  const since = ago(now - p.last.at)
  return `${state}; ${t('lastCommit', clip(plain(p.last.message), 40), t(AGO[since.key], since.n))}`
}

export type ProjectProps = {
  project: Project
  name: string // the folder's name
  path: string // the folder, as shown
  now: number
  pages: number
  fits: number // files the panel has room for before you ask for more
  onOpenFile: (c: Change) => unknown
  onOpenFolder: () => unknown
  onCopyPath: () => unknown
  onRefresh: () => unknown
  onMore: () => unknown
  onLess: () => unknown
}

const LABEL_W = 12

/** Rows the tab takes without its list of files. */
export function aroundFiles(k: Pick<Kit, 't' | 'inner'>, p: Pick<ProjectProps, 'project' | 'name' | 'now'>): number {
  const { t, inner } = k
  const g = p.project
  const beside = g.branch ? `⎇ ${plain(g.branch)}` : g.problem ? '' : t('noGit')
  const words = (list: string[]) => list.filter(x => x !== '').map(cells)
  return packRows(words([plain(p.name), beside]), 3, inner) + 1
    + (g.problem ? saidRows(g.problem, inner) : 0)
    + (g.isRepo ? 1 + saidRows(summary(t, g, p.now), inner) : 0)
    + (g.changes.length > 0 ? saidRows(t('changesHint'), inner) - 1 : 0)
    + 1 + packRows(words([t('openInFinder'), t('copyFolderPath'), t('g_refresh')]), 3, inner)
}

export function projectView(k: Kit, p: ProjectProps) {
  const { Box, Text, Button, t } = k
  const g = p.project
  const shown = g.changes.slice(0, p.pages > 1 ? p.pages * PAGE : p.fits)
  const room = Math.max(12, k.inner - LABEL_W)
  const c = k.colors
  const kindColor: Record<ChangeKind, string> = { new: c.good, edited: c.accent2, deleted: c.bad, moved: c.info, conflict: c.warn }
  const fit = (path: string) => cutStart(plain(path), room)
  return (
    <Box flexDirection="column">
      <Box flexDirection="row" columnGap={3} flexWrap="wrap">
        <Text bold>{plain(p.name)}</Text>
        {g.branch ? <Text color={k.colors.info}>{`⎇ ${plain(g.branch)}`}</Text> : g.problem ? null : <Text color={k.colors.muted}>{t('noGit')}</Text>}
      </Box>
      <Text color={k.colors.muted} wrap="truncate-start">{plain(p.path)}</Text>
      {g.problem ? <Text color={k.colors.bad} wrap="wrap">{g.problem}</Text> : null}
      {g.isRepo ? (
        <Box marginTop={1}>
          <Text wrap="wrap">{summary(t, g, p.now)}</Text>
        </Box>
      ) : null}
      {shown.length === 0 ? null : (
        <Box flexDirection="column" marginTop={1}>
          {shown.map((c, i) => (
            <Box key={`chg:row:${i}`} flexDirection="row">
              <Box width={LABEL_W}>
                <Text color={kindColor[c.kind]}>{t(`chg_${c.kind}` as Key)}</Text>
              </Box>
              {c.kind === 'deleted' ? (
                <Text color={k.colors.muted}>{fit(c.path)}</Text>
              ) : (
                <Button key={`chg:${i}`} plain hover={{ color: k.accent, underline: true }} onPress={() => p.onOpenFile(c)}>
                  <Text>{fit(c.path)}</Text>
                </Button>
              )}
            </Box>
          ))}
          <Box flexDirection="row" columnGap={3}>
            {g.changes.length > shown.length ? k.action('chg:more', t(g.changes.length - shown.length === 1 ? 'moreFilesOne' : 'moreFiles', g.changes.length - shown.length), p.onMore) : null}
            {p.pages > 1 ? k.action('chg:less', t('chatLess'), p.onLess, k.colors.muted) : null}
          </Box>
          <Text color={k.colors.muted} wrap="wrap">{t('changesHint')}</Text>
        </Box>
      )}
      <Box flexDirection="row" columnGap={3} flexWrap="wrap" marginTop={1}>
        {k.action('proj:open', t('openInFinder'), p.onOpenFolder)}
        {k.action('proj:copy', t('copyFolderPath'), p.onCopyPath)}
        {k.action('git:refresh', t('g_refresh'), p.onRefresh, k.colors.muted)}
      </Box>
    </Box>
  )
}
