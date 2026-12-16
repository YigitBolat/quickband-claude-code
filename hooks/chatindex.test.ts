import { expect, test } from 'claude-code/testing'

import type { ChatFile } from './chats'
import { folderKey, holdersOf, listChats, ownJobs, parkedTarget, runsAnother } from './chatindex'
import type { Job, SessionRecord, Saved } from './chatindex'

const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const DIR = '/h/projects/-Users-u-proj'
const file = (more: Partial<ChatFile> = {}): ChatFile => ({ custom: null, generated: null, carried: false, asked: ['soru'], said: true, cwds: ['/Users/u/proj'], continuedIn: null, at: 1000, ...more })
const saved = (n: number, more: Partial<ChatFile> = {}, mtimeMs = n): Saved => ({ id: U(n), path: `${DIR}/${U(n)}.jsonl`, dir: DIR, mtimeMs, file: file(more) })
const job = (n: number, more: Partial<Job> = {}): Job => ({ short: `${n}`.padStart(8, '0'), id: U(n), name: '', byYou: false, movedFrom: null, created: 4000, cwd: '/Users/u/proj', worktree: '', state: 'done', ...more })
const running = (n: number, more: Partial<SessionRecord> = {}): SessionRecord => ({ pid: n, id: U(n), bg: false, entrypoint: 'cli', status: 'idle', jobId: '', parked: '', started: '', ...more })

test('chatindex: a folder is named as Claude Code names its project folder', () => {
  expect(folderKey('/Users/u/.claude/jobs/a b_c')).toBe('-Users-u--claude-jobs-a-b-c')
})

test('chatindex: the parts of a chain are one row; what is loaded is the newest part with messages', () => {
  const [chat, ...rest] = listChats(
    [saved(1, { continuedIn: U(2), generated: 'Başlık', at: 5000 }), saved(2, { said: false, asked: [], at: null }, 9000)],
    [],
  )
  expect(rest).toEqual([])
  expect(chat).toMatchObject({ id: U(2), open: U(1), ids: [U(2), U(1)], name: 'Başlık', at: 5000, cwd: '/Users/u/proj' })
  expect(chat!.files.map(f => f.id)).toEqual([U(2), U(1)])
})

test('chatindex: a job that came from a conversation, and one only the old file names, are chained too', () => {
  const chats = listChats([saved(1), saved(2, { at: 3000 }), saved(3, { continuedIn: U(4) })], [job(2, { movedFrom: U(1) }), job(4)])
  expect(chats.map(c => c.ids)).toEqual([[U(2), U(1)], [U(4), U(3)]])
  expect(chats[1]).toMatchObject({ id: U(4), open: U(3) })
  expect(chats[1]!.jobs.map(j => j.short)).toEqual(['00000004'])
  // a link to a conversation that is not there hides nothing
  expect(listChats([saved(1, { continuedIn: U(9) })], [])[0]).toMatchObject({ id: U(1), open: U(1) })
})

test('chatindex: a conversation carried on after it moved is a row of its own, not a part of the job', () => {
  const moved = 100_000
  const parts = (at: number, created: number | null) => listChats([saved(1, { at }), saved(2)], [job(2, { movedFrom: U(1), created })]).map(c => c.ids)
  expect(parts(moved - 1000, moved)).toEqual([[U(2), U(1)]])
  expect(parts(moved + 60_000, moved)).toEqual([[U(1)], [U(2)]]) // said something there since
  expect(parts(moved - 1000, null)).toEqual([[U(1)], [U(2)]]) // when it cannot be told, they stay apart
})

test('chatindex: a conversation nothing was said in is not listed, whatever names it', () => {
  expect(listChats([saved(1, { said: false, asked: [], custom: 'Ad' })], [job(1)])).toEqual([])
})

test('chatindex: the name is yours, then the job\'s, then Claude Code\'s, then what you typed first', () => {
  const name = (f: Partial<ChatFile>, j?: Partial<Job>) => listChats([saved(1, f)], j === undefined ? [] : [job(1, j)])[0]!.name
  expect(name({ custom: 'Elle', generated: 'Üretilen' }, { name: 'İş adı' })).toBe('Elle')
  expect(name({ custom: 'Elle' }, { name: 'Sizin iş adı', byYou: true })).toBe('Sizin iş adı')
  expect(name({ generated: 'Üretilen' }, { name: 'İş adı' })).toBe('İş adı')
  expect(name({ generated: 'Üretilen' })).toBe('Üretilen')
  expect(name({ asked: ['ilk söz'] })).toBe('ilk söz')
  expect(listChats([saved(1, { carried: true })], [])[0]).toMatchObject({ needsName: true, name: 'soru' })
  expect(listChats([saved(1, { carried: true })], [job(1, { name: 'İş' })])[0]).toMatchObject({ needsName: false, name: 'İş' })
})

test('chatindex: of two names of yours, the one on the later part counts', () => {
  const name = (later: Partial<ChatFile>, ...jobs: Job[]) => listChats([saved(1, { continuedIn: U(2) }), saved(2, later)], jobs)[0]!.name
  const old = job(1, { name: 'Eski iş adı', byYou: true })
  expect(name({ custom: 'Yeni ad' }, old)).toBe('Yeni ad')
  expect(name({}, old)).toBe('Eski iş adı')
  expect(name({ custom: 'Dosyadaki' }, old, job(2, { name: 'Ajan görünümünde verilen', byYou: true }))).toBe('Ajan görünümünde verilen')
})

test('chatindex: the folder is the one the conversation is saved under', () => {
  const chat = listChats([saved(1, { cwds: ['/Users/u/proj', '/Users/u/elsewhere'] })], [])[0]!
  expect(chat.cwd).toBe('/Users/u/proj') // a later `cd` in a shell is not where it is kept
})

test('chatindex: a terminal that parked a conversation does not hold it; a click follows the job', () => {
  const chats = listChats([saved(1), saved(2)], [job(2)])
  const parked = running(1, { parked: '00000002' })
  expect(holdersOf(chats.find(c => c.id === U(1))!, [parked], U(9))).toEqual([])
  expect(parkedTarget(chats.find(c => c.id === U(1))!, chats, [parked])?.id).toBe(U(2))
  expect(parkedTarget(chats.find(c => c.id === U(2))!, chats, [parked])).toBeUndefined()
})

test('chatindex: who holds a conversation: any part of it, but not the session asking', () => {
  const chat = listChats([saved(1, { continuedIn: U(2) }), saved(2)], [])[0]!
  expect(holdersOf(chat, [running(1), running(3)], U(9)).map(r => r.pid)).toEqual([1])
  expect(holdersOf(chat, [running(1)], U(1))).toEqual([])
})

test('chatindex: the job you are in is found whatever the order of the records, and by the process alone too', () => {
  // you joined job A from the terminal 100 and went back inside it: both records stand on the conversation on screen
  const terminal = running(1, { pid: 100, parked: '0000beef' })
  const job = running(1, { pid: 200, bg: true, jobId: '0000000a' })
  expect(ownJobs([terminal, job], U(1), 200)).toEqual(['0000000a'])
  expect(ownJobs([job, terminal], U(1), 200)).toEqual(['0000000a'])
  expect(ownJobs([terminal, job], U(1), 0)).toEqual(['0000000a']) // the number unknown: still not taken for another's
  expect(ownJobs([running(9, { pid: 200, jobId: '0000000a' })], U(1), 200)).toEqual(['0000000a']) // its record lags behind
  expect(ownJobs([terminal, running(2, { pid: 300, jobId: '0000000b' })], U(1), 100)).toEqual([])
})

test('chatindex: a job that went on with another conversation is told from one that runs this', () => {
  const chat = listChats([saved(2)], [job(2)])[0]!
  expect(runsAnother(chat, [running(2, { jobId: '00000002' })])).toBe(false)
  expect(runsAnother(chat, [running(7, { jobId: '00000002' })])).toBe(true)
  expect(runsAnother(chat, [running(7, { jobId: '00000009' })])).toBe(false)
})
