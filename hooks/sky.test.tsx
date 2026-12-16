import { expect, test } from 'claude-code/testing'
import Sky from './sky'
import { SKY_MS, marks } from './backdrop'

const COLORS = ['#111111', '#222222', '#333333']

// called directly with a surface of our own, so that the timers can be counted
function rig(over: Record<string, unknown> = {}) {
  const timers = new Map<number, { ms: number; fn: () => void }>()
  let id = 0
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let drawn: any
  const el = (type: string) => (props: unknown) => ({ type, props })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s: any = {
    elements: { Box: el('Box'), Text: el('Text') },
    state: undefined,
    isMotionReduced: false,
    isWindowFocused: true,
    setState: (n: unknown) => void (s.state = n),
    every(ms: number, fn: () => void) {
      const k = ++id
      timers.set(k, { ms, fn })
      return () => void timers.delete(k)
    },
  }
  let props = { scene: 'stars', density: 'low', columns: 120, rows: 40, colors: COLORS, isMoving: true, ...over }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const draw = () => void (drawn = (Sky as any)(props, s))
  draw()
  return {
    surface: s,
    timers: () => [...timers.values()].map(t => t.ms),
    text: () => JSON.stringify(drawn),
    set(next: Record<string, unknown>) {
      props = { ...props, ...next }
      draw()
    },
    tick(n: number) {
      for (let i = 0; i < n; i++) for (const t of [...timers.values()]) t.fn()
      draw()
    },
    draw,
  }
}

test('sky: one slow timer, and the picture changes with it', () => {
  const r = rig()
  expect(r.timers()).toEqual([SKY_MS])
  const before = r.text()
  r.tick(3)
  r.draw()
  expect(r.timers()).toHaveLength(1)
  expect(r.text() === before).toBe(false)
})

test('sky: every mark is drawn in its place and colour', () => {
  const text = rig().text()
  for (const m of marks('stars', 120, 40, 'low', 0)) expect(text.includes(`"left":${m.x},"top":${m.y}`)).toBe(true)
  for (const c of COLORS.slice(0, 2)) expect(text.includes(c)).toBe(true)
})

test('sky: no timer without motion, for a still picture, under reduced motion or with the window away', () => {
  expect(rig({ isMoving: false }).timers()).toEqual([])
  expect(rig({ scene: 'dots' }).timers()).toEqual([])
  const r = rig()
  for (const flag of [{ isMotionReduced: true }, { isWindowFocused: false }]) {
    Object.assign(r.surface, { isMotionReduced: false, isWindowFocused: true })
    r.draw()
    expect(r.timers()).toHaveLength(1)
    Object.assign(r.surface, flag)
    r.draw()
    expect(r.timers()).toEqual([])
  }
})

test('sky: in two parts the still one has no timer, and the other is drawn again only when a mark looks otherwise', () => {
  expect(rig({ layer: 'rest' }).timers()).toEqual([])
  const r = rig({ layer: 'live', columns: 40, rows: 16 })
  expect(r.timers()).toEqual([SKY_MS])
  let writes = 0
  const write = r.surface.setState
  r.surface.setState = (n: unknown) => (writes++, write(n))
  let changes = 0
  let last = r.text()
  for (let i = 0; i < 60; i++) {
    r.tick(1)
    if (r.text() !== last) changes++
    last = r.text()
  }
  expect(changes).toBeGreaterThan(0)
  expect(writes).toBe(changes)
  expect(changes).toBeLessThan(40)
})

test('sky: resting and going on, it stays at the picture it stood at', () => {
  const r = rig({ layer: 'live' })
  r.tick(5)
  const stood = r.text()
  r.set({ isMoving: false })
  expect(r.timers()).toEqual([])
  expect(r.text()).toBe(stood)
  r.set({ isMoving: true })
  expect(r.text()).toBe(stood)
  expect(r.timers()).toHaveLength(1)
})
