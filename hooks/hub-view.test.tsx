import { expect, test } from 'claude-code/testing'
import Hub from './hub-view'

// called directly with a surface of our own, so that the timers can be counted
function rig(props: Record<string, unknown>) {
  const timers = new Map<number, () => void>()
  let id = 0
  let dirty = false
  let drawn: any
  const el = (t: string) => (p: unknown) => ({ type: t, props: p })
  const s: any = {
    elements: { Box: el('Box'), Text: el('Text') },
    state: undefined,
    isMotionReduced: false,
    setState(n: unknown) {
      s.state = n
      dirty = true
    },
    every(_ms: number, fn: () => void) {
      const k = ++id
      timers.set(k, fn)
      return () => void timers.delete(k)
    },
  }
  let p = props
  const draw = () => {
    let g = 0
    do {
      dirty = false
      drawn = (Hub as any)(p, s)
    } while (dirty && ++g < 5)
    if (g >= 5) throw new Error('render loop')
  }
  draw()
  return {
    running: () => timers.size,
    picture: () => JSON.stringify(drawn),
    set: (next: Record<string, unknown>) => {
      p = { ...p, ...next }
      draw()
    },
    tick: (n = 1) => {
      for (let i = 0; i < n; i++) {
        for (const f of [...timers.values()]) f()
        if (dirty) draw()
      }
    },
    reduce: (b: boolean) => {
      s.isMotionReduced = b
      draw()
    },
  }
}

const now = (over: Record<string, unknown> = {}) => ({ kind: 'now', columns: 38, card: { state: 'work', think: false, title: 'Okuyor', detail: 'a.ts', elapsed: 5, tasks: null, ...over } })
const chart = (values = [1, 2, 3, 4, 5, 6, 7]) => ({ kind: 'chart', columns: 38, values, labels: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] })

test('hub: the card moves and counts the seconds while working, with one timer', async () => {
  const r = rig(now())
  expect(r.running()).toBe(1)
  const first = r.picture()
  r.tick()
  expect(r.picture()).not.toBe(first)
  r.tick(12) // two seconds at six frames a second
  expect(r.picture()).toContain('0:07')
  r.set(now({ elapsed: 30 })) // the panel says the time anew
  expect(r.picture()).toContain('0:30')
  for (let i = 0; i < 5; i++) r.set(now({ elapsed: 30 }))
  expect(r.running()).toBe(1)
})

test('hub: waiting, done and reduced motion run no timer', async () => {
  const r = rig(now())
  r.set(now({ state: 'wait' }))
  expect(r.running()).toBe(0)
  r.set(now())
  expect(r.running()).toBe(1)
  r.set(now({ state: 'idle' }))
  expect(r.running()).toBe(0)
  expect(rig(now({ state: 'idle' })).running()).toBe(0)
  const q = rig(now())
  q.reduce(true)
  expect(q.running()).toBe(0)
  q.reduce(false)
  expect(q.running()).toBe(1)
})

test('hub: the chart grows once and then stands', async () => {
  const r = rig(chart())
  expect(r.running()).toBe(1)
  const empty = r.picture()
  r.tick(20)
  expect(r.running()).toBe(0)
  const full = r.picture()
  expect(full).not.toBe(empty)
  r.set(chart([1, 2, 3, 4, 5, 6, 9])) // a new count shows at once, without growing again
  expect(r.running()).toBe(0)
  expect(r.picture()).not.toBe(full)
  const q = rig(chart())
  q.reduce(true)
  expect(q.running()).toBe(0)
  expect(q.picture()).toBe(full) // the whole chart at once
})

test('hub: the clock starts again with a new turn, even when the seconds said are the same', async () => {
  const r = rig(now({ elapsed: 0, turn: 0 }))
  r.tick(61) // ten seconds by the frames
  expect(r.picture()).toContain('0:10')
  r.set(now({ elapsed: 0, turn: 12345 })) // a new turn, also at 0 seconds
  expect(r.picture()).toContain('0:00')
})

const mini = (state: string, miner = 'cat') => ({ kind: 'mini', columns: 9, miner, state })

test('hub: the mini miner has a look of its own for a connection problem, and moves in it', async () => {
  for (const miner of ['cat', 'crab']) {
    const looks = new Set<string>()
    for (const state of ['work', 'ask', 'idle', 'offline', 'retry']) looks.add(rig(mini(state, miner)).picture())
    expect(looks.size).toBe(5)
    for (const state of ['offline', 'retry']) {
      const r = rig(mini(state, miner))
      expect(r.running()).toBe(1)
      const seen = new Set<string>()
      for (let i = 0; i < 16; i++) {
        seen.add(r.picture())
        r.tick()
      }
      expect(seen.size).toBeGreaterThan(1)
      r.reduce(true)
      expect(r.running()).toBe(0)
      r.reduce(false)
      r.set(mini('idle', miner))
      expect(r.running()).toBe(0)
    }
  }
})

test('hub view: the strip can be the row of the tasks alone; nothing moves in it', () => {
  const r = rig({ kind: 'strip', columns: 60, row: 1, card: { state: 'work', think: false, title: 'Okuyor', detail: '', elapsed: 3, tasks: { done: 1, total: 3, current: 'Testleri yaz' } } })
  expect(r.picture()).toContain(' 1/3')
  expect(r.picture()).toContain('Testleri yaz')
  expect(r.picture()).not.toContain('Okuyor')
  expect(r.running()).toBe(0)
})
