// One row per conversation, made of what is on disk: the saved files of every project, Claude Code's background
// jobs and its list of running sessions. Data in, data out: no $.

import type { ChatFile } from './chats'

export type Saved = { id: string; path: string; dir: string; mtimeMs: number; file: ChatFile | null }
export type Job = {
  short: string
  id: string
  name: string
  byYou: boolean
  movedFrom: string | null
  created: number | null // when the job was made: for a conversation that moved, the moment it moved
  cwd: string
  worktree: string
  state: string
}
export type SessionRecord = {
  pid: number
  id: string
  bg: boolean
  entrypoint: string
  status: string
  jobId: string
  parked: string // a terminal that went to the agent view or joined a job: the job holding what it had
  started: string // when the process started, as `ps` says it; '' when the record does not say
}

export type Chat = {
  id: string // the newest part: what the row is known by
  open: string // the newest part with messages: what is loaded
  ids: string[] // every part, newest first
  files: { id: string; path: string; dir: string }[] // their saved files, newest first
  jobs: Job[]
  name: string
  needsName: boolean
  asked: string[]
  auto: string // what it would be called without a name of yours
  generated: string | null // the title Claude Code made
  cwd: string // the folder it belongs to; '' when nothing says
  at: number // when the last message was
}

// how Claude Code names the project folder of a working folder
export const folderKey = (cwd: string): string => cwd.replace(/[^A-Za-z0-9]/g, '-')
const lastPart = (path: string) => path.slice(path.lastIndexOf('/') + 1)

// rows the move itself still writes to the file it leaves behind
const MOVE_SLACK = 5_000

// Whether nothing was said in the old file after the job was made. When that cannot be told the two stay apart:
// deleting the job's conversation must not take another one along.
const endedThere = (old: ChatFile, moved: number | null): boolean => !old.said || (moved !== null && old.at !== null && old.at <= moved + MOVE_SLACK)

// Old part -> the part it went on as. A conversation that moved to the background says so in its file, and the
// job it became may say where it came from.
function chains(saved: Saved[], jobs: Job[]): Map<string, string> {
  const known = new Set([...saved.map(s => s.id), ...jobs.map(j => j.id)])
  const files = new Map(saved.map(s => [s.id, s.file]))
  const next = new Map<string, string>()
  for (const s of saved) {
    const to = s.file?.continuedIn
    if (typeof to === 'string' && to !== s.id && known.has(to)) next.set(s.id, to)
  }
  for (const j of jobs) {
    if (j.movedFrom === null || j.movedFrom === j.id || next.has(j.movedFrom)) continue
    const old = files.get(j.movedFrom)
    if (old && endedThere(old, j.created)) next.set(j.movedFrom, j.id)
  }
  return next
}

function groups(ids: string[], next: Map<string, string>): string[][] {
  const root = new Map(ids.map(id => [id, id]))
  const find = (id: string): string => {
    const up = root.get(id) ?? id
    if (up === id) return id
    const top = find(up)
    root.set(id, top)
    return top
  }
  for (const [from, to] of next) root.set(find(from), find(to))
  const out = new Map<string, string[]>()
  for (const id of ids) out.set(find(id), [...(out.get(find(id)) ?? []), id])
  return [...out.values()]
}

function folderOf(part: Saved, job: Job | undefined): string {
  const named = [...(part.file?.cwds ?? []), ...(job === undefined || job.cwd === '' ? [] : [job.cwd])]
  const key = lastPart(part.dir)
  return [...named].reverse().find(c => folderKey(c) === key) ?? named[named.length - 1] ?? ''
}

export function listChats(saved: Saved[], jobs: Job[]): Chat[] {
  const byId = new Map(saved.map(s => [s.id, s]))
  const next = chains(saved, jobs)
  const ids = [...new Set([...byId.keys(), ...jobs.map(j => j.id)])]
  const chats: Chat[] = []
  for (const members of groups(ids, next)) {
    const time = (id: string) => byId.get(id)?.mtimeMs ?? 0
    // the newest part is the one nothing goes on from
    const newestFirst = [...members].sort((a, b) => Number(next.has(a)) - Number(next.has(b)) || time(b) - time(a))
    const parts = newestFirst.map(id => byId.get(id)).filter((s): s is Saved => s !== undefined && s.file !== null)
    const spoken = parts.filter(s => s.file!.said)
    const open = spoken[0]
    if (open === undefined) continue // nothing was ever said in it
    const mine = newestFirst.flatMap(id => jobs.filter(j => j.id === id))
    const first = <T>(pick: (f: ChatFile) => T | null): T | null => {
      for (const p of parts) {
        const v = pick(p.file!)
        if (v !== null) return v
      }
      return null
    }
    // a name of yours: from the newest part that has one, whether its job or its file holds it
    const yours = newestFirst.reduce<string | null>(
      (found, id) => found ?? mine.find(j => j.id === id && j.byYou && j.name !== '')?.name ?? parts.find(p => p.id === id)?.file!.custom ?? null,
      null,
    )
    const jobName = mine.find(j => j.name !== '')?.name
    const generated = first(f => f.generated)
    const typed = open.file!.asked[0] ?? ''
    const auto = generated ?? typed
    chats.push({
      id: newestFirst[0]!,
      open: open.id,
      ids: newestFirst,
      files: parts.map(p => ({ id: p.id, path: p.path, dir: p.dir })),
      jobs: mine,
      name: yours ?? jobName ?? auto,
      needsName: yours === null && jobName === undefined && open.file!.carried,
      asked: open.file!.asked,
      auto,
      generated,
      cwd: folderOf(open, mine[0]),
      at: Math.max(...spoken.map(s => s.file!.at ?? s.mtimeMs)),
    })
  }
  return chats.sort((a, b) => b.at - a.at)
}

const underJob = (chat: Chat, r: SessionRecord) => r.jobId !== '' && chat.jobs.some(j => j.short === r.jobId)

// The running sessions that have it: by a part of it, or by its job, whose record may name another conversation by
// now. A parked terminal is showing something else.
export function holdersOf(chat: Chat, running: SessionRecord[], here: string): SessionRecord[] {
  return running.filter(r => r.parked === '' && r.id !== here && (chat.ids.includes(r.id) || underJob(chat, r)))
}

// The jobs that must be left alone because this very session may be one of them. A terminal that joined a job leaves
// a record behind with the conversation it had, so one conversation may stand in two records: every job among them
// counts, and the one of this process, whatever conversation its record names.
export const ownJobs = (running: SessionRecord[], here: string, pid: number): string[] => running.filter(r => r.pid === pid || r.id === here).flatMap(r => (r.jobId === '' ? [] : [r.jobId]))

// A job of this conversation that runs another one by now (you switched inside it): stopping it would end that one.
export const runsAnother = (chat: Chat, running: SessionRecord[]): boolean => running.some(r => underJob(chat, r) && !chat.ids.includes(r.id))

// A terminal parked this conversation in a job that is listed apart from it: that row is where it goes on.
export function parkedTarget(chat: Chat, chats: Chat[], running: SessionRecord[]): Chat | undefined {
  for (const r of running) {
    if (r.parked === '' || !chat.ids.includes(r.id)) continue
    const target = chats.find(c => c !== chat && c.jobs.some(j => j.short === r.parked))
    if (target !== undefined) return target
  }
  return undefined
}
