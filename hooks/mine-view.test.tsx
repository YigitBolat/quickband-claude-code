import { expect, test } from 'claude-code/testing'
import Mine from './mine-view'
import { isMoving } from './mine'

// The region is called directly with a surface of our own, so that the timers can be counted: how many were
// started, how many are running, how many were stopped. (A picture that stays the same proves nothing about a timer.)
function rig() {
  const timers = new Map<number, () => void>()
  let id = 0
  let dirty = false
  let started = 0
  let stopped = 0
  let most = 0
  const el = (t: string) => (p: unknown) => ({ type: t, props: p })
  const s: any = {
    elements: { Box: el('Box'), Text: el('Text') },
    state: undefined,
    isMotionReduced: false,
    pointer: null,
    setState(n: unknown) {
      s.state = n
      dirty = true
    },
    every(_ms: number, fn: () => void) {
      const k = ++id
      started++
      timers.set(k, fn)
      most = Math.max(most, timers.size)
      return () => {
        if (timers.delete(k)) stopped++
      }
    },
    onPointer(fn: unknown) {
      s.pointer = fn
      return () => undefined
    },
  }
  let props: any = { status: 'idle', events: [], columns: 40, session: { dig: 0, place: 0, boom: 0 }, today: { dig: 0, place: 0, boom: 0 }, legend: 'x' }
  let drawn: unknown
  // the engine runs the function again for its own setState
  const draw = () => {
    let g = 0
    do {
      dirty = false
      drawn = (Mine as any)(props, s)
    } while (dirty && ++g < 5)
    if (g >= 5) throw new Error('render loop')
  }
  draw()
  return {
    s,
    picture: () => JSON.stringify(drawn),
    running: () => timers.size,
    started: () => started,
    stopped: () => stopped,
    most: () => most,
    set: (p: Record<string, unknown>) => {
      props = { ...props, ...p }
      draw()
    },
    // one frame, drawn again as the engine does
    tick: () => {
      for (const f of [...timers.values()]) f()
      if (dirty) draw()
    },
    // one frame without the redraw: what the timer does by itself
    bare: () => {
      for (const f of [...timers.values()]) f()
    },
    // frames until the timer is gone, as the timer alone sees them; false when it never stops
    runDry: (limit = 200) => {
      for (let i = 0; i < limit && timers.size > 0; i++) for (const f of [...timers.values()]) f()
      return timers.size === 0
    },
    click: (x: number) => {
      s.pointer({ type: 'down', button: 'left', x, y: 2 })
      if (dirty) draw()
    },
    reduce: (b: boolean) => {
      s.isMotionReduced = b
      draw()
    },
    events: () => props.events as { n: number; kind: string }[],
    draw,
  }
}

let n = 0
const event = (kind: string) => ({ n: ++n, kind })

test('mine-view: at rest nothing is started, however often it is drawn', async () => {
  const r = rig()
  for (let i = 0; i < 10; i++) r.draw()
  r.set({ status: 'idle' })
  expect(r.running()).toBe(0)
  expect(r.started()).toBe(0)
})

test('mine-view: busy runs exactly one timer, also after many redraws and new events', async () => {
  const r = rig()
  r.set({ status: 'busy' })
  expect(r.running()).toBe(1)
  for (let i = 0; i < 30; i++) r.draw()
  for (let i = 0; i < 30; i++) r.set({ events: [...r.events(), event(['dig', 'place', 'boom'][i % 3]!)].slice(-8) })
  for (let i = 0; i < 20; i++) r.tick()
  expect(r.running()).toBe(1)
  expect(r.started()).toBe(1) // never started twice
  expect(r.most()).toBe(1)
})

test('mine-view: after the cheer the timer stops itself, in the frame that ends it', async () => {
  const r = rig()
  r.set({ status: 'busy' })
  r.set({ events: [event('boom')] })
  r.set({ status: 'idle' })
  expect(r.running()).toBe(1) // the cheer is playing
  expect(r.runDry()).toBe(true) // no redraw helps it: the timer lets go of itself
  expect(r.started()).toBe(1)
  expect(r.stopped()).toBe(1)
  r.draw()
  expect(r.running()).toBe(0)
  expect(r.started()).toBe(1) // and it is not started again
})

test('mine-view: waiting for you stops the timer at once, and busy again starts one', async () => {
  const r = rig()
  r.set({ status: 'busy' })
  expect(r.running()).toBe(1)
  r.set({ status: 'waiting' }) // no frame comes in between: the redraw has to let go
  expect(r.running()).toBe(0)
  for (let i = 0; i < 20; i++) r.tick()
  expect(r.running()).toBe(0)
  r.set({ status: 'busy' })
  expect(r.running()).toBe(1)
  expect(r.started()).toBe(2)
  expect(r.stopped()).toBe(1)
})

test('mine-view: motion reduced runs no timer, and takes a running one away', async () => {
  const r = rig()
  r.set({ status: 'busy' })
  expect(r.running()).toBe(1)
  r.reduce(true)
  expect(r.running()).toBe(0)
  r.set({ events: [event('dig')] })
  r.set({ status: 'busy' })
  for (let i = 0; i < 10; i++) r.tick()
  expect(r.running()).toBe(0)
  const before = r.started()
  r.reduce(false)
  expect(r.running()).toBe(1)
  expect(r.started()).toBe(before + 1)
  const fresh = rig()
  fresh.reduce(true)
  fresh.set({ status: 'busy' })
  expect(fresh.started()).toBe(0) // reduced from the start: never even started
})

test('mine-view: a hop and a dig by the mouse from rest run one timer, and none when they are over', async () => {
  for (const x of [3, 20]) {
    const r = rig()
    r.click(x)
    expect(r.running()).toBe(1)
    expect(r.runDry()).toBe(true)
    expect(r.started()).toBe(1)
    expect(r.stopped()).toBe(1)
    r.draw()
    expect(r.running()).toBe(0)
    expect(r.s.state.scene.act).toBe('rest')
  }
})

test('mine-view: a click while waiting plays and then the timer is gone again', async () => {
  const r = rig()
  r.set({ status: 'busy' })
  for (let i = 0; i < 3; i++) r.tick()
  r.set({ status: 'waiting' })
  expect(r.running()).toBe(0)
  r.click(20)
  expect(r.running()).toBe(1)
  expect(r.runDry()).toBe(true)
  r.draw()
  expect(r.running()).toBe(0)
  expect(r.s.state.scene.act).toBe('wait')
})

test('mine-view: the scene as the engine would run it: the timers follow isMoving, never more than one', async () => {
  let seed = 7
  const rnd = (k: number) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % k
  let wrong = 0
  for (let t = 0; t < 20; t++) {
    const r = rig()
    for (let i = 0; i < 150; i++) {
      const k = rnd(7)
      if (k === 0) r.set({ status: ['busy', 'waiting', 'idle'][rnd(3)] })
      else if (k === 1) r.set({ events: [...r.events(), event(['dig', 'place', 'boom'][rnd(3)]!)].slice(-8) })
      else if (k === 2) r.click(rnd(40))
      else if (k === 3) r.reduce(rnd(2) === 1)
      else r.tick()
      const want = isMoving(r.s.state.scene, r.s.state.status) && !r.s.isMotionReduced ? 1 : 0
      if (r.running() !== want) wrong++
    }
    if (r.most() > 1 || r.started() - r.stopped() !== r.running()) wrong++ // every timer started was either stopped or is the one running
  }
  expect(wrong).toBe(0)
})

test('mine-view: a click in motion reduced changes nothing: not the scene, no timer', async () => {
  const r = rig()
  r.reduce(true)
  const before = JSON.stringify(r.s.state)
  r.click(3)
  r.click(20)
  expect(JSON.stringify(r.s.state)).toBe(before)
  expect(r.running()).toBe(0)
  expect(r.started()).toBe(0)
  r.reduce(false) // nothing was queued behind its back
  expect(r.running()).toBe(0)
  expect(r.s.state.scene.act).toBe('rest')
  expect(r.s.state.scene.hop).toBeUndefined()
  expect(r.s.state.scene.mouse).toBeUndefined()
})

test('mine: waiting for you it stands with its question; what Claude does changes the loop', async () => {
  const r = rig()
  r.set({ status: 'busy', doing: { job: 'drill', material: 'crystal' } })
  expect([r.s.state.scene.act, r.s.state.scene.material]).toEqual(['drill', 'crystal'])
  r.set({ status: 'waiting' })
  expect(r.running()).toBe(0)
  expect(r.s.state.scene.act).toBe('drill') // the scene waits; only the picture asks
  r.set({ status: 'busy', doing: { job: 'think', material: 'rock' } })
  expect(r.s.state.scene.act).toBe('think')
  expect(r.running()).toBe(1)
})


test('mine-view: a connection problem moves even when nothing else does, and stands still with reduced motion', async () => {
  const r = rig()
  expect(r.running()).toBe(0)
  r.set({ link: 'offline' })
  expect(r.running()).toBe(1)
  expect(r.s.state.scene.act).toBe('offline')
  for (let i = 0; i < 30; i++) r.tick()
  expect(r.running()).toBe(1)
  expect(r.s.state.scene.act).toBe('offline')
  r.set({ link: 'ok' })
  expect(r.running()).toBe(0)
  expect(r.s.state.scene.act).toBe('rest')
  r.set({ link: 'retry', status: 'busy' })
  expect(r.s.state.scene.act).toBe('retry')
  r.set({ status: 'waiting' }) // it is your turn: the question, as always
  expect(r.running()).toBe(0)
  expect(r.most()).toBe(1)
})

test('mine-view: with reduced motion the picture of the problem is drawn, not the sleep', async () => {
  const r = rig()
  r.reduce(true)
  const asleep = r.picture()
  r.set({ link: 'offline' })
  expect(r.running()).toBe(0)
  expect(r.picture()).not.toBe(asleep)
  const lost = r.picture()
  r.set({ link: 'retry' })
  expect(r.picture()).not.toBe(lost)
})

test('mine: on a light ground the counters and their legend take the colours given', () => {
  const r = rig()
  r.set({ inks: ['#111111', '#222222', '#333333'], muted: '#444444' })
  for (const ink of ['#111111', '#222222', '#333333', '#444444']) expect(r.picture().includes(ink)).toBe(true)
})
