import { expect, test } from 'claude-code/testing'
import { CALM, FRAME_MS, HOP, LENGTH, FRONT, blockAt, calmStep, click, doingFor, hear, isMoving, kindOf, lift, materialOf, newScene, ran, step } from './mine'
import type { Doing, Job, Material } from './mine'
import type { MineEvent, MineKind, MineStatus, Scene } from './mine'

const ev = (n: number, kind: MineKind): MineEvent => ({ n, kind })
const run = (s: Scene, status: MineStatus, frames: number): Scene => {
  for (let i = 0; i < frames; i++) s = step(s, status)
  return s
}
const first12 = Array.from({ length: 12 }, (_, i) => blockAt(i))

test('mine: every tool of the table has its kind, any other name has none', async () => {
  for (const t of ['Read', 'Grep', 'Glob']) expect(kindOf(t)).toBe('dig')
  for (const t of ['Write', 'Edit', 'MultiEdit', 'NotebookEdit']) expect(kindOf(t)).toBe('place')
  expect(kindOf('Bash')).toBe('boom')
  // looking things up on the web or through a connected service is digging too
  for (const t of ['WebSearch', 'WebFetch', 'mcp__x__Read', 'mcp__claude_ai_Firecrawl__firecrawl_search']) expect(kindOf(t)).toBe('dig')
  for (const t of ['', 'read', 'bash', 'Task', 'Agent', 'LS', 'mcp_', 'constructor', 'toString', '__proto__', ' Read']) expect(kindOf(t)).toBe(null)
  expect(kindOf(undefined as unknown as string)).toBe(null)
  expect(kindOf(7 as unknown as string)).toBe(null)
})

test('mine: the frame lasts 166 ms and every act has its length', async () => {
  expect(FRAME_MS).toBe(166)
  expect(LENGTH).toEqual({
    rest: 1, ask: 1, win: 10, tired: 24, dig: 6, place: 5, boom: 8,
    wait: 12, think: 24, carve: 12, plan: 16, inspect: 12, drill: 8, build: 12, fuse: 8, helper: 12,
    offline: 24, retry: 16,
  })
})

test('mine: the wall is endless, always the same and mixed about 5 soil : 3 stone : 2 ore', async () => {
  const a = Array.from({ length: 2000 }, (_, i) => blockAt(i))
  expect(Array.from({ length: 2000 }, (_, i) => blockAt(i))).toEqual(a)
  const count = (b: string) => a.filter(x => x === b).length
  expect(count('soil')).toBeGreaterThan(850)
  expect(count('soil')).toBeLessThan(1150)
  expect(count('stone')).toBeGreaterThan(500)
  expect(count('stone')).toBeLessThan(700)
  expect(count('ore')).toBeGreaterThan(300)
  expect(count('ore')).toBeLessThan(500)
  expect(blockAt(-3)).toBe(blockAt(0)) // not a block of the wall: no harm
  expect(blockAt(NaN)).toBe(blockAt(0))
})

test('mine: a new scene rests, holds 12 blocks and does not replay what was before', async () => {
  const s = newScene([ev(1, 'dig'), ev(2, 'boom'), ev(3, 'place')])
  expect(s).toMatchObject({ act: 'rest', frame: 0, seen: 3, queue: [], wall: first12, mined: 12, wasBusy: false, material: 'rock', busy: 0 })
  expect(newScene([]).seen).toBe(0)
  expect(newScene(null as unknown as MineEvent[]).seen).toBe(0)
  expect(newScene([{ n: 'x' }, null, 4, { n: 2, kind: 'fly' }] as unknown as MineEvent[]).seen).toBe(0)
  expect(isMoving(s, 'idle')).toBe(false)
})

test('mine: nothing moves at rest', async () => {
  const s = newScene([])
  expect(step(s, 'idle')).toEqual(s)
  expect(step(s, 'idle').frame).toBe(0)
  expect(isMoving(s, 'idle')).toBe(false)
  expect(isMoving(s, 'busy')).toBe(false) // hear is what wakes it, not a timer
  expect(isMoving(s, 'waiting')).toBe(false)
})

test('mine: busy without a tool is the calm loop, and it goes on', async () => {
  let s = hear(newScene([]), [], 'busy')
  expect(s.act).toBe('wait')
  expect(s.wasBusy).toBe(true)
  expect(isMoving(s, 'busy')).toBe(true)
  s = run(s, 'busy', LENGTH.wait - 1)
  expect(s.act).toBe('wait')
  expect(s.frame).toBe(LENGTH.wait - 1)
  s = step(s, 'busy')
  expect(s.act).toBe('wait')
  expect(s.frame).toBe(0)
})

test('mine: each tool plays its action and the wall changes at its end', async () => {
  // dig: the front block goes, one is added behind
  let s = hear(newScene([]), [ev(1, 'dig')], 'busy')
  expect(s.act).toBe('dig')
  expect(s.queue).toEqual([])
  s = run(s, 'busy', LENGTH.dig - 1)
  expect(s.act).toBe('dig')
  expect(s.wall).toEqual(first12)
  s = step(s, 'busy')
  expect(s.act).toBe('wait')
  expect(s.wall).toEqual([...first12.slice(1), blockAt(12)])
  expect(s.mined).toBe(13)

  // place: a new block comes to the front, the last one drops
  const before = s
  s = hear(s, [ev(2, 'place')], 'busy')
  expect(s.act).toBe('place')
  s = run(s, 'busy', LENGTH.place)
  expect(s.act).toBe('wait')
  expect(s.wall).toEqual([blockAt(13), ...before.wall.slice(0, 11)])
  expect(s.wall.length).toBe(12)
  expect(s.mined).toBe(14)

  // boom: the two front blocks go, two are added
  const b2 = s
  s = hear(s, [ev(3, 'boom')], 'busy')
  expect(s.act).toBe('boom')
  s = run(s, 'busy', LENGTH.boom)
  expect(s.act).toBe('wait')
  expect(s.wall).toEqual([...b2.wall.slice(2), blockAt(14), blockAt(15)])
  expect(s.mined).toBe(16)
})

test('mine: an action that is playing finishes first, then the queue goes in order', async () => {
  let s = hear(newScene([]), [ev(1, 'dig')], 'busy')
  s = run(s, 'busy', 2)
  s = hear(s, [ev(2, 'boom'), ev(3, 'place')], 'busy')
  expect(s.act).toBe('dig')
  expect(s.frame).toBe(2)
  expect(s.queue).toEqual(['boom', 'place'])
  s = run(s, 'busy', LENGTH.dig - 2)
  expect(s.act).toBe('boom')
  expect(s.frame).toBe(0)
  expect(s.queue).toEqual(['place'])
  s = run(s, 'busy', LENGTH.boom)
  expect(s.act).toBe('place')
  expect(s.queue).toEqual([])
  s = run(s, 'busy', LENGTH.place)
  expect(s.act).toBe('wait')
})

test('mine: the loop gives way at once to a tool', async () => {
  let s = run(hear(newScene([]), [], 'busy'), 'busy', 5)
  expect(s.act).toBe('wait')
  s = hear(s, [ev(1, 'boom')], 'busy')
  expect(s.act).toBe('boom')
  expect(s.frame).toBe(0)
})

test('mine: more than 3 events at once keep the newest 3', async () => {
  const s = hear(newScene([]), [ev(1, 'dig'), ev(2, 'place'), ev(3, 'boom'), ev(4, 'dig'), ev(5, 'place')], 'busy')
  expect(s.seen).toBe(5)
  expect([s.act, ...s.queue]).toEqual(['boom', 'dig', 'place']) // events 3, 4, 5
})

test('mine: while playing, the queue is at most 3 even over several calls', async () => {
  let s = hear(newScene([]), [ev(1, 'dig')], 'busy')
  s = hear(s, [ev(2, 'place'), ev(3, 'place')], 'busy')
  s = hear(s, [ev(4, 'boom'), ev(5, 'boom')], 'busy')
  expect(s.queue).toEqual(['place', 'boom', 'boom'])
})

test('mine: events that were seen before are not played again', async () => {
  let s = hear(newScene([ev(1, 'dig'), ev(2, 'dig')]), [ev(1, 'dig'), ev(2, 'dig')], 'busy')
  expect(s.act).toBe('wait')
  expect(s.queue).toEqual([])
  s = hear(s, [ev(2, 'dig'), ev(3, 'place')], 'busy')
  expect(s.act).toBe('place')
  expect(s.seen).toBe(3)
  s = hear(s, [ev(3, 'place')], 'busy')
  expect(s.queue).toEqual([])
})

test('mine: busy, then idle: the action finishes, a cheer plays once, then rest', async () => {
  let s = hear(newScene([]), [ev(1, 'dig')], 'busy')
  s = run(s, 'busy', 2)
  s = hear(s, [ev(2, 'boom')], 'idle') // the turn ended; a stick still queued is dropped
  expect(s.act).toBe('dig')
  expect(s.queue).toEqual([])
  expect(s.wasBusy).toBe(true)
  expect(isMoving(s, 'idle')).toBe(true)
  s = run(s, 'idle', LENGTH.dig - 2)
  expect(s.act).toBe('win')
  expect(s.frame).toBe(0)
  s = run(s, 'idle', LENGTH.win - 1)
  expect(s.act).toBe('win')
  s = step(s, 'idle')
  expect(s.act).toBe('rest')
  expect(s.wasBusy).toBe(false)
  expect(isMoving(s, 'idle')).toBe(false)
  expect(step(s, 'idle')).toEqual(s)
})

test('mine: idle during the calm loop cheers at once, once', async () => {
  let s = run(hear(newScene([]), [], 'busy'), 'busy', 3)
  s = hear(s, [], 'idle')
  expect(s.act).toBe('win')
  expect(s.frame).toBe(0)
  s = hear(run(s, 'idle', 4), [], 'idle') // the same news again changes nothing
  expect(s.act).toBe('win')
  expect(s.frame).toBe(4)
  s = run(s, 'idle', LENGTH.win - 4)
  expect(s.act).toBe('rest')
  s = hear(s, [], 'idle')
  expect(s.act).toBe('rest')
})

test('mine: idle at the start rests without a cheer', async () => {
  let s = hear(newScene([]), [], 'idle')
  expect(s.act).toBe('rest')
  expect(s.wasBusy).toBe(false)
  s = hear(s, [ev(1, 'dig')], 'idle') // an old call arriving late plays nothing
  expect(s.act).toBe('rest')
  expect(s.queue).toEqual([])
  expect(s.seen).toBe(1)
})

test('mine: busy again during the cheer goes back to work', async () => {
  let s = hear(newScene([]), [ev(1, 'dig')], 'busy')
  s = hear(run(s, 'busy', LENGTH.dig), [], 'idle')
  expect(s.act).toBe('win')
  s = hear(run(s, 'idle', 3), [ev(2, 'place')], 'busy')
  expect(s.act).toBe('place')
  s = hear(newScene([]), [], 'busy')
  s = hear(hear(s, [], 'idle'), [], 'busy')
  expect(s.act).toBe('wait')
})

test('mine: waiting for the person stands still and nothing is lost', async () => {
  let s = hear(newScene([]), [ev(1, 'dig')], 'busy')
  s = run(s, 'busy', 3)
  const held = hear(s, [ev(2, 'boom')], 'waiting')
  expect(held.act).toBe('dig')
  expect(held.frame).toBe(3)
  expect(held.queue).toEqual(['boom'])
  expect(isMoving(held, 'waiting')).toBe(false)
  expect(step(held, 'waiting')).toBe(held)
  expect(step(held, 'waiting')).toEqual(held)
  const back = hear(held, [], 'busy')
  expect(isMoving(back, 'busy')).toBe(true)
  expect(run(back, 'busy', LENGTH.dig - 3).act).toBe('boom')
})

test('mine: waiting with the loop or the cheer playing also stands still, and a tool that came meanwhile plays after', async () => {
  const loop = run(hear(newScene([]), [], 'busy'), 'busy', 4)
  const held = hear(loop, [ev(1, 'place')], 'waiting')
  expect(held.act).toBe('wait')
  expect(held.frame).toBe(4)
  expect(held.queue).toEqual(['place'])
  expect(hear(held, [], 'busy').act).toBe('place')
})

test('mine: no function changes what it was given', async () => {
  const s = hear(newScene([]), [ev(1, 'dig'), ev(2, 'boom')], 'busy')
  const snap = JSON.stringify(s)
  const events = [ev(3, 'place'), ev(4, 'place')]
  const snapEvents = JSON.stringify(events)
  hear(s, events, 'busy')
  hear(s, events, 'idle')
  run(s, 'busy', LENGTH.dig + LENGTH.boom)
  run(s, 'idle', 30)
  isMoving(s, 'busy')
  expect(JSON.stringify(s)).toBe(snap)
  expect(JSON.stringify(events)).toBe(snapEvents)
  expect(hear(s, [], 'busy')).not.toBe(s)
  expect(step(s, 'busy')).not.toBe(s)
  expect(step(s, 'busy').wall).not.toBe(s.wall)
})

test('mine: malformed or empty event lists do no harm', async () => {
  const s = newScene([])
  expect(hear(s, [], 'busy').act).toBe('wait')
  const bad = [null, undefined, 3, 'x', {}, { n: 1 }, { kind: 'dig' }, { n: NaN, kind: 'dig' }, { n: Infinity, kind: 'dig' }, { n: 2, kind: 'fly' }, { n: '3', kind: 'dig' }]
  const h = hear(s, bad as unknown as MineEvent[], 'busy')
  expect(h.act).toBe('wait')
  expect(h.queue).toEqual([])
  expect(h.seen).toBe(0)
  expect(hear(s, undefined as unknown as MineEvent[], 'busy').act).toBe('wait')
  expect(hear(s, null as unknown as MineEvent[], 'idle').act).toBe('rest')
  expect(hear(s, 'abc' as unknown as MineEvent[], 'busy').act).toBe('wait')
})

test('mine: a long session keeps the wall at 12 blocks and counts what was taken from it', async () => {
  let s = newScene([])
  let n = 0
  const kinds: MineKind[] = ['dig', 'boom', 'place', 'dig', 'dig']
  for (let i = 0; i < 40; i++) {
    s = hear(s, [ev(++n, kinds[i % kinds.length] ?? 'dig')], 'busy')
    s = run(s, 'busy', 12)
    expect(s.wall.length).toBe(12)
    expect(s.wall.every(b => b === 'soil' || b === 'stone' || b === 'ore')).toBe(true)
  }
  expect(s.mined).toBeGreaterThan(12)
})

test('mine: the wall never runs dry and the order of events does not matter', async () => {
  const s = hear(newScene([]), [ev(3, 'boom'), ev(1, 'dig'), ev(2, 'place')], 'busy')
  expect([s.act, ...s.queue]).toEqual(['dig', 'place', 'boom'])
})

// ---- the mouse ----

const CAT = 3 // a column left of the wall
const WALL = FRONT + 2

test('mine: a hop is five frames, one pixel at most, up and back down', async () => {
  expect(HOP).toHaveLength(5)
  expect(Math.max(...HOP)).toBe(1)
  expect(Math.min(...HOP)).toBe(0)
  expect(HOP[0]).toBe(1)
  expect(HOP[4]).toBe(0)
  expect(lift(newScene([]))).toBe(0)
})

test('mine: a click on the cat hops from rest, then it is still again and nothing counted', async () => {
  const rest = newScene([])
  let s = click(rest, CAT)
  expect(isMoving(s, 'idle')).toBe(true)
  const lifts: number[] = []
  for (let i = 0; i < 5; i++) {
    lifts.push(lift(s))
    s = step(s, 'idle')
  }
  expect(lifts).toEqual([...HOP])
  expect(isMoving(s, 'idle')).toBe(false)
  expect(s).toEqual(rest) // the same scene, wall and counters of the scene untouched
})

test('mine: a click on the wall side digs once and the wall moves on, then it rests', async () => {
  const rest = newScene([])
  let s = click(rest, WALL)
  expect(s.act).toBe('dig')
  expect(isMoving(s, 'idle')).toBe(true)
  s = run(s, 'idle', LENGTH.dig)
  expect(s.act).toBe('rest')
  expect(s.wall).toEqual([...first12.slice(1), blockAt(12)])
  expect(isMoving(s, 'idle')).toBe(false)
  expect(s.wasBusy).toBe(false) // no cheer for a picture
})

test('mine: the edge between the cat and the wall', async () => {
  expect(click(newScene([]), FRONT - 1).act).toBe('rest')
  expect(click(newScene([]), FRONT).act).toBe('dig')
  expect(click(newScene([]), 0).act).toBe('rest')
  expect(click(newScene([]), NaN).act).toBe('rest') // a bad column is a hop, not a crash
})

test('mine: a click while busy hops over the calm loop, which goes on', async () => {
  let s = hear(newScene([]), [], 'busy')
  s = run(s, 'busy', 3)
  const frame = s.frame
  s = click(s, CAT)
  expect(s.act).toBe('wait')
  s = run(s, 'busy', 5)
  expect(s.act).toBe('wait')
  expect(s.frame).toBe((frame + 5) % LENGTH.wait)
  expect(lift(s)).toBe(0)
  expect(isMoving(s, 'busy')).toBe(true)
})

test('mine: a click while busy digs once and goes back to the calm loop', async () => {
  let s = hear(newScene([]), [], 'busy')
  s = click(s, WALL)
  expect(s.act).toBe('dig')
  s = run(s, 'busy', LENGTH.dig)
  expect(s.act).toBe('wait')
  expect(s.wall[11]).toBe(blockAt(12))
})

test('mine: a click during an action, the cheer or another click is ignored', async () => {
  for (const kind of ['dig', 'place', 'boom'] as const) {
    const s = hear(newScene([]), [ev(1, kind)], 'busy')
    expect(click(s, CAT)).toEqual(s)
    expect(click(s, WALL)).toEqual(s)
  }
  const cheer = hear(hear(newScene([]), [], 'busy'), [], 'idle')
  expect(cheer.act).toBe('win')
  expect(click(cheer, CAT)).toEqual(cheer)
  expect(click(cheer, WALL)).toEqual(cheer)
  const hopping = click(newScene([]), CAT)
  expect(click(hopping, WALL)).toEqual(hopping)
  expect(click(hopping, CAT)).toEqual(hopping)
  const digging = click(newScene([]), WALL)
  expect(click(digging, CAT)).toEqual(digging)
  expect(click(digging, WALL)).toEqual(digging)
})

test('mine: while Claude waits for you a click plays like at rest and then stops again', async () => {
  let s = hear(newScene([]), [], 'busy')
  s = run(s, 'busy', 4)
  const held = s
  expect(isMoving(held, 'waiting')).toBe(false)
  s = click(held, CAT)
  expect(isMoving(s, 'waiting')).toBe(true)
  s = run(s, 'waiting', 5)
  expect(s).toEqual(held) // the loop stood still under the hop
  expect(isMoving(s, 'waiting')).toBe(false)
  s = click(held, WALL)
  expect(isMoving(s, 'waiting')).toBe(true)
  s = run(s, 'waiting', LENGTH.dig)
  expect(isMoving(s, 'waiting')).toBe(false)
  expect(s.act).toBe('wait')
  expect(s.wall[11]).toBe(blockAt(12))
  // and a scene that rests while it waits goes back to rest
  const r = run(click(newScene([]), WALL), 'waiting', LENGTH.dig)
  expect(r.act).toBe('rest')
  expect(isMoving(r, 'waiting')).toBe(false)
})

test('mine: a tool call that comes during a hop or a mouse dig is played after it, not lost', async () => {
  let s = hear(newScene([]), [], 'busy')
  s = click(s, CAT)
  s = hear(s, [ev(1, 'boom')], 'busy')
  expect(s.act).toBe('wait') // the hop is not cut
  expect(lift(s)).toBe(HOP[0])
  s = run(s, 'busy', 5)
  expect(s.act).toBe('boom')
  expect(s.frame).toBe(0)
  let d = click(hear(newScene([]), [], 'busy'), WALL)
  d = hear(d, [ev(1, 'place'), ev(2, 'boom')], 'busy')
  expect(d.act).toBe('dig')
  d = run(d, 'busy', LENGTH.dig)
  expect(d.act).toBe('place')
  d = run(d, 'busy', LENGTH.place)
  expect(d.act).toBe('boom')
})

test('mine: the turn ends during a hop or a mouse dig, the cheer follows', async () => {
  let s = click(hear(newScene([]), [], 'busy'), CAT)
  s = hear(s, [], 'idle')
  expect(lift(s)).toBe(HOP[0])
  s = run(s, 'idle', 5)
  expect(s.act).toBe('win')
  let d = click(hear(newScene([]), [], 'busy'), WALL)
  d = hear(d, [], 'idle')
  d = run(d, 'idle', LENGTH.dig)
  expect(d.act).toBe('win')
  // from rest the turn end means no cheer
  let r = click(newScene([]), CAT)
  r = hear(r, [], 'idle')
  r = run(r, 'idle', 5)
  expect(r.act).toBe('rest')
})

test('mine: busy, idle for long (nothing moves), busy again moves again; and waiting, busy', async () => {
  let s = hear(newScene([]), [], 'busy')
  s = hear(s, [], 'idle')
  s = run(s, 'idle', 60)
  expect(s.act).toBe('rest')
  expect(isMoving(s, 'idle')).toBe(false)
  s = hear(s, [], 'busy')
  expect(s.act).toBe('wait')
  expect(isMoving(s, 'busy')).toBe(true)
  const f = step(s, 'busy').frame
  expect(f).toBe(1)
  let w = hear(newScene([]), [], 'busy')
  w = run(w, 'busy', 3)
  w = hear(w, [], 'waiting')
  expect(isMoving(w, 'waiting')).toBe(false)
  w = hear(w, [], 'busy')
  expect(isMoving(w, 'busy')).toBe(true)
  expect(run(w, 'busy', 1).frame).toBe(4)
})

test('mine: the mouse functions never throw on a damaged scene', async () => {
  for (const bad of [null, undefined, {}, { act: 'x', hop: 'a' }] as unknown[]) {
    expect(() => click(bad as Scene, 3)).not.toThrow()
    expect(() => lift(bad as Scene)).not.toThrow()
  }
  expect(lift({ ...newScene([]), hop: 99 })).toBe(0)
  expect(lift({ ...newScene([]), hop: -1 })).toBe(0)
})

test('mine: only a call that ran is counted: an error is not, but a command that ended with an exit code is', async () => {
  // answered
  expect(ran('Read', { result: {} })).toBe(true)
  expect(ran('Bash', { result: { stdout: 'x' }, text: 'x' })).toBe(true)
  // refused, or errored: nothing happened
  expect(ran('Read', { deny: 'no' })).toBe(false)
  expect(ran('Edit', { isError: true, result: 'The user doesn\'t want to proceed', text: 'The user doesn\'t want to proceed' })).toBe(false)
  expect(ran('Bash', { isError: true, result: 'The user doesn\'t want to proceed', text: 'The user doesn\'t want to proceed' })).toBe(false)
  expect(ran('Read', { isError: true, result: 'File does not exist.', text: 'File does not exist.' })).toBe(false)
  expect(ran('Read', { isError: true, result: 'Exit code 1', text: 'Exit code 1' })).toBe(false) // only a command has an exit code
  // a command that ran and ended with a code other than 0 did run, from either place the text stands in
  expect(ran('Bash', { isError: true, text: 'Exit code 1\nboom' })).toBe(true)
  expect(ran('Bash', { isError: true, result: 'Exit code 127' })).toBe(true)
  expect(ran('Bash', { isError: true, text: 'Error: Exit code 2\nnope' })).toBe(true)
  expect(ran('Bash', { isError: true, text: '  error:   exit code 130' })).toBe(true)
  // when in doubt: not counted
  expect(ran('Bash', { isError: true, text: 'Exit code 0' })).toBe(false)
  expect(ran('Bash', { isError: true, text: 'Command failed. Exit code 1' })).toBe(false) // not at the start
  expect(ran('Bash', { isError: true, text: 'Exit code' })).toBe(false)
  expect(ran('Bash', { isError: true })).toBe(false)
  expect(ran('Bash', { isError: true, result: { stderr: 'Exit code 1' } })).toBe(false)
  for (const bad of [null, undefined, 7, 'x', []] as unknown[]) expect(() => ran('Bash', bad)).not.toThrow()
  expect(ran('Bash', null)).toBe(false)
  expect(ran(undefined as unknown as string, { isError: true, text: 'Exit code 1' })).toBe(false)
})

const busy = (doing: Doing, events: MineEvent[] = [], s = newScene([])) => hear(s, events, 'busy', doing)
const job = (name: Job, material: Material = 'rock'): Doing => ({ job: name, material })

test('mine: what Claude is doing decides what the miner does and what is in front', async () => {
  expect(doingFor('Read', '/a/app.ts', 'tool-use')).toEqual({ job: 'inspect', material: 'code' })
  expect(doingFor('Grep', '/a', 'tool-use')).toEqual({ job: 'inspect', material: 'rock' })
  expect(doingFor('Glob', undefined, 'tool-use')).toEqual({ job: 'inspect', material: 'rock' })
  for (const t of ['WebSearch', 'WebFetch', 'mcp__x__find']) expect(doingFor(t, undefined, 'tool-use')).toEqual({ job: 'drill', material: 'crystal' })
  expect(doingFor('Write', 'notes.md', 'tool-use')).toEqual({ job: 'build', material: 'text' })
  expect(doingFor('Edit', 'x/package.json', 'tool-use')).toEqual({ job: 'build', material: 'config' })
  expect(doingFor('NotebookEdit', 'a.ipynb', 'tool-use')).toEqual({ job: 'build', material: 'code' })
  expect(doingFor('Bash', undefined, 'tool-use')).toEqual({ job: 'fuse', material: 'powder' })
  for (const t of ['Agent', 'Task']) expect(doingFor(t, undefined, 'tool-use')).toEqual({ job: 'helper', material: 'rock' })
  // no tool running: the model's own state
  expect(doingFor(null, undefined, 'thinking')).toEqual({ job: 'think', material: 'rock' })
  expect(doingFor(null, undefined, 'responding')).toEqual({ job: 'carve', material: 'text' })
  expect(doingFor(null, undefined, 'tool-input')).toEqual({ job: 'plan', material: 'text' })
  expect(doingFor(null, undefined, 'requesting')).toEqual({ job: 'wait', material: 'rock' })
  expect(doingFor(null, undefined, undefined)).toEqual({ job: 'wait', material: 'rock' })
  expect(doingFor('TaskCreate', undefined, 'thinking')).toEqual({ job: 'wait', material: 'rock' })
})

test('mine: the material comes from the file name', async () => {
  const table: [string, Material][] = [
    ['a.ts', 'code'], ['b.TSX', 'code'], ['c.py', 'code'], ['d.swift', 'code'], ['run.sh', 'code'],
    ['README.md', 'text'], ['notes.txt', 'text'],
    ['a.json', 'config'], ['b.yml', 'config'], ['.env', 'config'], ['c.toml', 'config'],
    ['index.html', 'web'], ['s.css', 'web'], ['i.svg', 'web'],
    ['data.csv', 'data'], ['q.sql', 'data'], ['p.png', 'data'], ['d.pdf', 'data'],
    ['Makefile', 'rock'], ['', 'rock'], ['folder.d/file', 'rock'],
  ]
  for (const [path, material] of table) expect([path, materialOf(path)]).toEqual([path, material])
  expect(materialOf(undefined)).toBe('rock')
  expect(materialOf(7 as unknown as string)).toBe('rock')
})

test('mine: the job loop follows the work and changes at once', async () => {
  let s = busy(job('think'))
  expect([s.act, s.material]).toEqual(['think', 'rock'])
  s = run(s, 'busy', 3)
  s = busy(job('drill', 'crystal'), [], s)
  expect([s.act, s.material, s.frame]).toEqual(['drill', 'crystal', 0])
  s = run(s, 'busy', LENGTH.drill * 2) // loops
  expect([s.act, s.material]).toEqual(['drill', 'crystal'])
})

test('mine: a finished tool bursts in its own material, then the current job goes on', async () => {
  let s = busy(job('inspect', 'code'))
  // the read is over and Claude is thinking again, in the same news
  s = busy(job('think'), [{ n: 1, kind: 'dig', material: 'code' }], s)
  expect([s.act, s.material]).toEqual(['dig', 'code'])
  s = run(s, 'busy', LENGTH.dig)
  expect([s.act, s.material]).toEqual(['think', 'rock'])
})

test('mine: after two minutes of work it sits down now and then, and only from the plain loop', async () => {
  const looks = (doing: Doing, frames: number) => {
    let s = busy(doing)
    const seen = new Set<string>()
    for (let i = 0; i < frames; i++) {
      s = step(s, 'busy')
      seen.add(s.act)
    }
    return seen
  }
  expect(looks(job('wait'), 600).has('tired')).toBe(false)
  expect(looks(job('wait'), 1200).has('tired')).toBe(true)
  expect(looks(job('think'), 1200).has('tired')).toBe(true)
  expect(looks(job('drill', 'crystal'), 1200).has('tired')).toBe(false)
  // the end of the turn forgets the tiredness
  let s = run(busy(job('wait')), 'busy', 800)
  s = run(hear(s, [], 'idle'), 'idle', LENGTH.win + 30)
  s = busy(job('wait'), [], s)
  expect(run(s, 'busy', 600).act).not.toBe('tired')
})

test('mine: waiting for the person stands still whatever the job', async () => {
  const s = run(busy(job('build', 'code')), 'busy', 2)
  expect(step(s, 'waiting')).toEqual(s)
  expect(isMoving(s, 'waiting')).toBe(false)
})

test('mine: a click works over any job loop', async () => {
  const s = busy(job('think'))
  expect(lift(click(s, 0))).toBeGreaterThan(0)
  expect(click(s, FRONT).act).toBe('dig')
})

// ---------- a connection problem ----------

const DOING: Doing = { job: 'wait', material: 'rock' }

test('mine: a connection problem takes the scene over at once, and goes round for as long as it lasts', async () => {
  let s = hear(hear(newScene([]), [], 'busy'), [ev(1, 'dig')], 'busy')
  s = run(s, 'busy', 3)
  s = hear(s, [ev(2, 'boom')], 'busy', DOING, 'retry')
  expect(s).toMatchObject({ act: 'retry', frame: 0, queue: [], seen: 2 })
  expect(isMoving(s, 'busy')).toBe(true)
  s = run(s, 'busy', 5)
  expect(hear(s, [], 'busy', DOING, 'retry')).toMatchObject({ act: 'retry', frame: 5 }) // the same news again
  expect(run(s, 'busy', LENGTH.retry - 5)).toMatchObject({ act: 'retry', frame: 0 })
  // worse: another picture, from its start
  expect(hear(s, [], 'busy', DOING, 'offline')).toMatchObject({ act: 'offline', frame: 0 })
  // it also wakes a miner that sleeps, and nothing but the news ends it
  const rest = hear(newScene([]), [], 'idle', DOING, 'offline')
  expect(rest.act).toBe('offline')
  expect(isMoving(rest, 'idle')).toBe(true)
  expect(run(rest, 'idle', 100).act).toBe('offline')
  // waiting for you stands still, as everything does
  expect(isMoving(rest, 'waiting')).toBe(false)
  expect(step(rest, 'waiting')).toBe(rest)
})

test('mine: when the connection is back the work goes on, or the miner sleeps, and nothing old is replayed', async () => {
  const busy = hear(newScene([]), [], 'busy')
  const lost = hear(busy, [ev(1, 'boom'), ev(2, 'place')], 'busy', DOING, 'offline')
  expect(hear(lost, [ev(1, 'boom'), ev(2, 'place')], 'busy', DOING, 'ok')).toMatchObject({ act: 'wait', frame: 0, queue: [] })
  // a turn that failed: no cheer for it, neither while it is offline nor afterwards
  let s = hear(hear(busy, [], 'busy', DOING, 'retry'), [], 'idle', DOING, 'offline')
  expect(s.act).toBe('offline')
  s = hear(run(s, 'idle', 7), [], 'idle', DOING, 'ok')
  expect(s).toMatchObject({ act: 'rest', frame: 0, wasBusy: false })
  expect(isMoving(s, 'idle')).toBe(false)
})

test('mine: during a connection problem a click does nothing, and a hop under way ends', async () => {
  const lost = hear(newScene([]), [], 'idle', DOING, 'offline')
  expect(click(lost, 2)).toBe(lost)
  expect(click(lost, FRONT + 2)).toBe(lost)
  const hopping = click(newScene([]), 2)
  const s = hear(hopping, [], 'idle', DOING, 'offline')
  expect(lift(s)).toBe(0)
  expect(s.act).toBe('offline')
  const digging = click(newScene([]), FRONT + 2)
  expect(hear(digging, [], 'idle', DOING, 'retry')).toMatchObject({ act: 'retry' })
  expect(hear(digging, [], 'idle', DOING, 'retry').mouse).toBeUndefined()
})

test('mine: the calm pictures are frames of their act, in order, and tell every kind of movement', () => {
  for (const [act, frames] of Object.entries(CALM)) {
    const length = LENGTH[act as keyof typeof LENGTH]
    expect([act, frames.every((f, i) => f < length && (i === 0 || f > frames[i - 1]!))]).toEqual([act, true])
    if (length > 1) expect([act, frames.length >= length * 0.4, frames.length <= length * 0.7]).toEqual([act, true, true])
  }
})

test('mine: calm, a loop goes round on its chosen frames and takes about as long as the smooth one', () => {
  for (const job of ['wait', 'think', 'carve', 'plan', 'inspect', 'drill', 'build', 'fuse', 'helper'] as const) {
    let s = hear(newScene([]), [], 'busy', { job, material: 'rock' })
    const seen: number[] = []
    for (let i = 0; i < 40; i++) {
      s = calmStep(s, 'busy')
      expect(s.act).toBe(job)
      seen.push(s.frame)
    }
    expect([job, new Set(seen)]).toEqual([job, new Set(CALM[job])])
    const round = CALM[job].length * 333
    expect([job, Math.abs(round - LENGTH[job] * 166) <= 700]).toEqual([job, true])
  }
})

test('mine: calm, every act ends where the smooth one ends: the wall moves on, the cheer is over, a hop lands', () => {
  for (const kind of ['dig', 'place', 'boom'] as const) {
    let calm = hear(newScene([]), [{ n: 1, kind }], 'busy')
    let smooth = calm
    for (let i = 0; i < 8; i++) calm = calmStep(calm, 'busy')
    for (let i = 0; i < 12; i++) smooth = step(smooth, 'busy')
    expect([kind, calm.wall, calm.mined, calm.act]).toEqual([kind, smooth.wall, smooth.mined, 'wait'])
  }
  let s = hear(hear(newScene([]), [], 'busy'), [], 'idle')
  expect(s.act).toBe('win')
  for (let i = 0; i < 8; i++) s = calmStep(s, 'idle')
  expect(isMoving(s, 'idle')).toBe(false)
  let hop = click(newScene([]), 3)
  const lifts: number[] = []
  for (let i = 0; i < 4; i++) {
    lifts.push(lift(hop))
    hop = calmStep(hop, 'idle')
  }
  expect(lifts[0]).toBe(1)
  expect(lift(hop)).toBe(0)
  expect(isMoving(hop, 'idle')).toBe(false)
})
