// Claude Code's conversations on this Mac: reading them, and the few things done to them. Everything here goes
// through $; which row is what is decided in chatindex.ts.
//
// Nothing is removed for good: a deleted conversation goes to the Trash. A saved conversation is only ever
// appended to, never rewritten. A path is built only from an id that looks like one.

import type { EngineInterface } from 'claude-code'

import { hasMessage, isChatId, isJobId, plainLine, readChat } from './chats'
import type { ChatFile } from './chats'
import { holdersOf, listChats } from './chatindex'
import type { Chat, Job, SessionRecord, Saved } from './chatindex'
import { SEARCH, searchInput } from './find'

// the title is looked for in the first and the last part of a file, never the whole of it
const HEAD = 64 * 1024
const TAIL = 256 * 1024
// a range read answers 4 MiB at most; used when a large record stands after the last message
const FAR = 4 * 1024 * 1024 - 4096
const AT_ONCE = 8 // files read side by side
const SHOW_EACH = 200 // and shown, while every one is read

export async function claudeRoot($: EngineInterface): Promise<string> {
  // session.info().configRoot concerns project hooks. Use the user's profile for both settings and transcripts.
  const configured = await $.env.get('CLAUDE_CONFIG_DIR')
  const home = await $.env.get('HOME')
  const path = configured || (home ? `${home}/.claude` : '')
  const root = path.replace(/\/+$/, '')
  if (!root.startsWith('/')) throw new Error('An absolute Claude configuration directory is required')
  return root
}

// nothing where there is no such folder; any other trouble is passed on: who asks must not take it for an empty one
async function listed($: EngineInterface, path: string) {
  try {
    return await $.fs.list(path)
  } catch (err) {
    if (await $.fs.exists(path)) throw err
    return []
  }
}

export type Found = { id: string; path: string; dir: string; mtimeMs: number; size: number }

// the saved conversations of every project, the last written first
export async function findSaved($: EngineInterface, root: string): Promise<Found[]> {
  const projects = `${root}/projects`
  const dirs = (await listed($, projects)).filter(d => d.kind === 'dir').map(d => `${projects}/${d.name}`)
  const inside = await Promise.all(
    dirs.map(async dir => {
      try {
        return (await $.fs.list(dir))
          .filter(f => f.kind === 'file' && f.name.endsWith('.jsonl') && isChatId(f.name.slice(0, -'.jsonl'.length)))
          .map(f => ({ id: f.name.slice(0, -'.jsonl'.length), path: `${dir}/${f.name}`, dir, mtimeMs: f.mtimeMs, size: f.size }))
      } catch {
        return [] // one project that cannot be listed must not hide the others
      }
    }),
  )
  return inside.flat().sort((a, b) => b.mtimeMs - a.mtimeMs)
}

// by path: what a file said, so an unchanged one is not read again
const cache = new Map<string, { stamp: string; file: ChatFile | null }>()

async function readChatFile($: EngineInterface, path: string, size: number): Promise<ChatFile | null> {
  const head = await $.fs.read(path, { offset: 0, length: Math.min(size, HEAD) })
  let tail = size > HEAD ? await $.fs.read(path, { offset: Math.max(0, size - TAIL), length: Math.min(size, TAIL) }) : ''
  if (size > TAIL && !hasMessage(tail)) tail = await $.fs.read(path, { offset: Math.max(0, size - FAR), length: Math.min(size, FAR) })
  return readChat(head, tail)
}

async function readSaved($: EngineInterface, found: Found): Promise<Saved> {
  const stamp = `${found.mtimeMs}:${found.size}`
  let known = cache.get(found.path)
  if (known?.stamp !== stamp) {
    try {
      known = { stamp, file: await readChatFile($, found.path, found.size) }
      cache.set(found.path, known)
    } catch {
      known = { stamp: '', file: null } // moved away or being written: read again next time
    }
  }
  return { id: found.id, path: found.path, dir: found.dir, mtimeMs: found.mtimeMs, file: known.file }
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '')

export async function readJobs($: EngineInterface, root: string): Promise<Job[]> {
  const out: Job[] = []
  for (const dir of await listed($, `${root}/jobs`)) {
    if (dir.kind !== 'dir' || !isJobId(dir.name)) continue
    try {
      const s = JSON.parse(await $.fs.read(`${root}/jobs/${dir.name}/state.json`)) as Record<string, unknown>
      const id = str(s.resumeSessionId) || str(s.sessionId)
      if (!isChatId(id)) continue
      out.push({
        short: dir.name,
        id,
        name: plainLine(str(s.name)),
        byYou: s.nameSource === 'user',
        movedFrom: isChatId(str(s.movedFromSessionId)) ? str(s.movedFromSessionId) : null,
        created: Number.isNaN(Date.parse(str(s.createdAt))) ? null : Date.parse(str(s.createdAt)),
        cwd: str(s.cwd),
        worktree: str(s.worktreePath),
        state: str(s.state),
      })
    } catch {
      /* a job being written or removed */
    }
  }
  return out
}

const PID_MAX = 99_999 // macOS: ps refuses the whole question when one number is above it
const PS_ENV = { TZ: 'UTC', LC_ALL: 'C' } // the way Claude Code writes a process's start into its record
const tidySpaces = (s: string) => s.trim().replace(/\s+/g, ' ')

// pid -> when it started, for those still running
async function alive($: EngineInterface, pids: number[]): Promise<Map<number, string>> {
  const r = await $.process.run(['ps', '-o', 'pid=,lstart=', '-p', pids.join(',')], { env: PS_ENV, timeoutMs: 5000 })
  // exit 1 without a word: none of them runs. Anything said with it: ps could not tell
  if (r.exitCode !== 0 && r.stderr.trim() !== '') throw new Error(r.stderr.trim().slice(0, 160))
  const out = new Map<number, string>()
  for (const line of r.stdout.split('\n')) {
    const m = /^\s*(\d+)(.*)$/.exec(line)
    if (m) out.set(Number(m[1]), tidySpaces(m[2]!))
  }
  return out
}

// one record of ~/.claude/sessions; null when it cannot be read or says too little
async function readRecord($: EngineInterface, path: string): Promise<SessionRecord | null> {
  try {
    const s = JSON.parse(await $.fs.read(path)) as Record<string, unknown>
    if (typeof s.pid !== 'number' || !Number.isInteger(s.pid) || s.pid <= 1 || typeof s.sessionId !== 'string') return null
    return {
      pid: s.pid,
      id: s.sessionId,
      bg: s.kind === 'bg',
      entrypoint: str(s.entrypoint),
      status: str(s.status),
      jobId: str(s.jobId),
      parked: str(s.parkedJobId),
      started: tidySpaces(str(s.procStart)),
    }
  } catch {
    return null
  }
}

// The sessions Claude Code has running now. Throws when that cannot be told: nothing is then opened, renamed or
// deleted.
export async function readRunning($: EngineInterface, root: string): Promise<SessionRecord[]> {
  const dir = `${root}/sessions`
  const records: SessionRecord[] = []
  const unread: { pid: number; name: string }[] = []
  for (const f of await listed($, dir)) {
    if (!f.name.endsWith('.json')) continue
    const record = await readRecord($, `${dir}/${f.name}`)
    if (record !== null) records.push(record)
    // a record is named by its process number: of a process that is gone it does not matter
    else if (/^\d+\.json$/.test(f.name)) unread.push({ pid: Number.parseInt(f.name, 10), name: f.name })
  }
  const pids = [...records, ...unread].map(r => r.pid).filter(pid => pid > 1 && pid <= PID_MAX)
  if (pids.length === 0) return []
  const running = await alive($, pids)
  for (const u of unread.filter(x => running.has(x.pid))) {
    await $.clock.sleep(100) // it may be being written this moment
    const record = await readRecord($, `${dir}/${u.name}`)
    if (record === null) throw new Error(`sessions/${u.name}`)
    records.push(record)
  }
  // a record left behind, whose number another program has since been given, is not a session
  return records.filter(r => running.has(r.pid) && (r.started === '' || running.get(r.pid) === '' || running.get(r.pid) === r.started))
}

/** The number of the Claude Code this mod runs in, to find its own record among the others; 0 when it cannot be told. */
export async function ownPid($: EngineInterface): Promise<number> {
  const r = await $.process.run(['/bin/sh', '-c', 'echo $PPID'], { timeoutMs: 5000 })
  const pid = Number(r.stdout.trim())
  return r.exitCode === 0 && Number.isInteger(pid) && pid > 1 ? pid : 0
}

export type Snapshot = { chats: Chat[]; jobs: Job[]; running: SessionRecord[]; found: Found[]; more: boolean }

/** Reads files, the last written first, until `need` rows are known for certain: a file cannot hold a message
 * later than it was written. `first` are read whatever their age; `all` reads every one. */
export async function collect(
  $: EngineInterface,
  root: string,
  want: { need: number; first: string[]; all?: boolean; progress?: (part: Snapshot) => Promise<void> },
): Promise<Snapshot> {
  const found = await findSaved($, root)
  const jobs = await readJobs($, root)
  let running: SessionRecord[] = []
  try {
    running = await readRunning($, root)
  } catch {
    // the list still shows; what needs this asks again and says what went wrong
  }
  const byId = new Map<string, Found>()
  for (const f of found) if (!byId.has(f.id)) byId.set(f.id, f) // the newer copy stands first
  const read = new Map<string, Saved>()
  const waiting = want.first.filter(id => byId.has(id))
  const inOrder = [...byId.keys()]
  let next = 0
  let shownAt = 0
  for (;;) {
    while (waiting.length > 0) {
      const ids = [...new Set(waiting.splice(0, AT_ONCE))].filter(id => !read.has(id))
      for (const saved of await Promise.all(ids.map(id => readSaved($, byId.get(id)!)))) {
        read.set(saved.id, saved)
        // the other end of a chain is read with it, however old or new
        const linked = [saved.file?.continuedIn ?? '', ...jobs.flatMap(j => (j.movedFrom === saved.id ? [j.id] : j.id === saved.id ? [j.movedFrom ?? ''] : []))]
        waiting.push(...linked.filter(id => byId.has(id) && !read.has(id)))
      }
    }
    while (next < inOrder.length && read.has(inOrder[next]!)) next++
    const newest = next < inOrder.length ? byId.get(inOrder[next]!)!.mtimeMs : null
    if (want.all === true && newest !== null && (want.progress === undefined || read.size - shownAt < SHOW_EACH)) {
      // every file is read: the rows are worked out at the end and now and then, not after each few files
      waiting.push(...inOrder.slice(next, next + AT_ONCE).filter(id => !read.has(id)))
      continue
    }
    const chats = listChats([...read.values()], jobs)
    const part: Snapshot = { chats, jobs, running, found, more: newest !== null }
    if (newest === null) return part
    if (want.all !== true && chats.filter(c => c.at >= newest).length >= want.need) return part
    if (want.progress !== undefined && read.size - shownAt >= 40) {
      shownAt = read.size
      await want.progress(part)
    }
    waiting.push(...inOrder.slice(next, next + AT_ONCE).filter(id => !read.has(id)))
  }
}

// ---------- the name ----------

// added to the end of the file and never more: Claude Code may be reading it
const APPEND = '[ -f "$1" ] || exit 1; if [ -n "$(tail -c1 "$1")" ]; then echo >> "$1"; fi; cat >> "$1"'

// What /rename itself writes. An empty name takes yours away again, so the automatic one shows.
export async function writeName($: EngineInterface, chat: Chat, name: string) {
  for (const f of chat.files) {
    const rows = [
      { type: 'custom-title', customTitle: name, sessionId: f.id },
      { type: 'agent-name', agentName: name, sessionId: f.id },
    ]
    const r = await $.process.run(['/bin/sh', '-c', APPEND, 'sh', f.path], { stdin: rows.map(x => `${JSON.stringify(x)}\n`).join(''), timeoutMs: 20_000 })
    if (r.exitCode !== 0) throw new Error(r.stderr.trim() || `sh: ${r.exitCode}`)
  }
  const open = chat.files.find(f => f.id === chat.open)
  if (open !== undefined) {
    const at = new Date(await $.clock.now()).toISOString()
    await $.fs.write(`${open.dir}/${open.id}/custom-title.json`, JSON.stringify({ customTitle: name, by: 'user', at }))
  }
}

// the name the agent view shows
export async function writeJobName($: EngineInterface, root: string, short: string, name: string, byYou: boolean) {
  if (!isJobId(short)) return
  const path = `${root}/jobs/${short}/state.json`
  const state = JSON.parse(await $.fs.read(path)) as Record<string, unknown>
  await $.fs.write(path, JSON.stringify({ ...state, name, nameSource: byYou ? 'user' : 'auto' }, null, 2))
}

// ---------- deleting ----------

// everything Claude Code keeps under the ids of this conversation, that is there
export async function trashTargets($: EngineInterface, root: string, chat: Chat, found: Found[]): Promise<{ targets: string[]; worktrees: string[] }> {
  const wanted: string[] = []
  for (const id of chat.ids.filter(isChatId)) {
    for (const f of found.filter(x => x.id === id)) wanted.push(f.path, `${f.dir}/${id}`)
    wanted.push(`${root}/file-history/${id}`, `${root}/session-env/${id}`, `${root}/tasks/${id}`)
  }
  for (const job of chat.jobs) if (isJobId(job.short)) wanted.push(`${root}/jobs/${job.short}`)
  const worktrees = [...new Set(chat.jobs.map(j => j.worktree).filter(w => w !== ''))]
  const targets: string[] = []
  for (const path of wanted) {
    // a worktree holds your work: nothing that contains one is touched
    if (worktrees.some(w => w === path || w.startsWith(`${path}/`))) continue
    if (await $.fs.exists(path)) targets.push(path)
  }
  return { targets, worktrees }
}

// The ways to the Trash: macOS's own program, which older systems do not have, else Finder. Finder is asked for
// something harmless first: macOS may want your permission, and without it nothing must have been stopped yet.
export type TrashWay = 'trash' | 'finder'
export async function trashWay($: EngineInterface, isMac: boolean): Promise<TrashWay | null> {
  if (await $.fs.exists('/usr/bin/trash')) return 'trash'
  if (!isMac) return null
  try {
    const r = await $.process.run(['osascript', '-e', 'tell application "Finder" to get name'], { timeoutMs: 120_000 })
    return r.exitCode === 0 ? 'finder' : null
  } catch {
    return null
  }
}

// The paths go to the script as arguments, never as part of it. One `delete` for all: one thing to put back.
const FINDER_DELETE = ['on run argv', 'set found to {}', 'repeat with p in argv', 'set end of found to (POSIX file (contents of p)) as alias', 'end repeat', 'tell application "Finder" to delete found', 'end run']

export async function toTrash($: EngineInterface, targets: string[], way: TrashWay) {
  const argv = way === 'trash' ? ['/usr/bin/trash', ...targets] : ['osascript', ...FINDER_DELETE.flatMap(l => ['-e', l]), ...targets]
  const r = await $.process.run(argv, { timeoutMs: 30_000 })
  if (r.exitCode !== 0) throw new Error(r.stderr.trim() || `trash: ${r.exitCode}`)
}

export const forgetFiles = (chat: Chat) => chat.files.forEach(f => cache.delete(f.path))

// ---------- processes ----------

// Claude Code's own way to stop a background job. true once no process holds it any more.
export async function stopJob($: EngineInterface, root: string, short: string): Promise<boolean> {
  if (!isJobId(short)) return false
  const r = await $.process.run(['claude', 'stop', short], { timeoutMs: 30_000 })
  if (r.exitCode !== 0) return false
  for (let i = 0; i < 20; i++) {
    if (!(await readRunning($, root)).some(x => x.jobId === short)) return true
    await $.clock.sleep(250)
  }
  return false
}

/** Asks the Claude Code in another terminal to end, when it is certainly still the one that was meant: an idle
 * terminal session, the only one holding this conversation, whose process started when its record says. */
export async function closeThere($: EngineInterface, root: string, chat: Chat, here: string): Promise<boolean> {
  const holding = holdersOf(chat, await readRunning($, root), here)
  const one = holding.length === 1 ? holding[0]! : undefined
  if (one === undefined || one.bg || one.entrypoint !== 'cli' || one.status !== 'idle' || one.started === '') return false
  if ((await alive($, [one.pid])).get(one.pid) !== one.started) return false
  const r = await $.process.run(['kill', '-TERM', String(one.pid)], { timeoutMs: 5000 })
  if (r.exitCode !== 0) return false
  for (let i = 0; i < 24; i++) {
    if (!(await alive($, [one.pid])).has(one.pid)) return true
    await $.clock.sleep(250)
  }
  return false
}

// Terminal types the command into your login shell. fish reads \' and \\ inside single quotes, so a folder with
// either has no quoting that is safe everywhere: no window is opened for it.
export const windowSafe = (cwd: string): boolean => !/['\\]/.test(cwd)

/** A new Terminal window that runs Claude Code in the folder: with a saved conversation, a running job, or
 * nothing. The command goes to osascript as an argument, never as part of the script. */
export async function openWindow($: EngineInterface, cwd: string, what: { resume: string } | { attach: string } | null) {
  if (!cwd.startsWith('/') || !windowSafe(cwd) || /[\u0000-\u001f\u007f]/.test(cwd)) throw new Error(`cwd: ${JSON.stringify(cwd)}`)
  const rest = what === null ? '' : 'resume' in what ? ` --resume ${what.resume}` : ` attach ${what.attach}`
  if (what !== null && !('resume' in what ? isChatId(what.resume) : isJobId(what.attach))) throw new Error('id')
  const r = await $.process.run(
    [
      'osascript',
      '-e', 'on run argv',
      '-e', 'tell application "Terminal"',
      '-e', 'activate',
      '-e', 'do script (item 1 of argv)',
      '-e', 'end tell',
      '-e', 'end run',
      `cd '${cwd}' && claude${rest}`,
    ],
    { timeoutMs: 60_000 },
  )
  if (r.exitCode !== 0) throw new Error(r.stderr.trim().slice(0, 160) || `osascript: ${r.exitCode}`)
}

// ---------- searching ----------

const PERL = '/usr/bin/perl'
export async function canSearch($: EngineInterface): Promise<boolean> {
  return $.fs.exists(PERL)
}

/** Looks through the files for every word; `hit` hears each as it is found. `started` is given what ends the program
 * before its time. true: it came to its end and could read them all. */
export async function searchFiles($: EngineInterface, paths: string[], words: string[][][], hit: (path: string) => void, started: (stop: () => unknown) => void): Promise<boolean> {
  let rest = ''
  let isWhole = false
  let isAll = true
  const out = $.process.spawn({ argv: [PERL, '-e', SEARCH], input: searchInput(words, paths), env: { LC_ALL: 'C' } })
  started(() => void Promise.resolve(out.return(undefined as never)).catch(() => undefined))
  for await (const piece of out) {
    if (piece.stream !== 'stdout') continue
    const lines = (rest + piece.text).split('\n')
    rest = lines.pop() ?? ''
    for (const line of lines) {
      if (line === '.') isWhole = true
      else if (line.startsWith('?')) isAll = false
      else if (line !== '') hit(line)
    }
  }
  return isWhole && isAll
}
