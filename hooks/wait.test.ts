import { expect, test } from 'claude-code/testing'
import Wait, { WAIT_MS, dots } from './wait'

const PROPS = { word: 'Kodu yontuyorum', passed: 60_000, language: 'tr', tones: ['#111111', '#222222', '#333333'], text: '#eeeeee', muted: '#999999', isMoving: true }

function rig(over: Record<string, unknown> = {}, surfaceOver: Record<string, unknown> = {}) {
  const timers: { ms: number; fn: () => void }[] = []
  const el = (type: string) => (props: unknown) => ({ type, props })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s: any = { elements: { Box: el('Box'), Text: el('Text') }, state: undefined, isMotionReduced: false, setState: (n: unknown) => void (s.state = n), every: (ms: number, fn: () => void) => void timers.push({ ms, fn }), ...surfaceOver }
  let props = { ...PROPS, ...over }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const draw = () => JSON.stringify((Wait as any)(props, s))
  let drawn = draw()
  return {
    timers,
    text: () => drawn,
    set: (next: Record<string, unknown>) => {
      props = { ...props, ...next }
      drawn = draw()
    },
    tick: (n: number) => {
      for (let i = 0; i < n; i++) {
        for (const t of timers) t.fn()
        drawn = draw()
      }
    },
  }
}

test('wait: the light runs over the three dots', () => {
  expect(dots(0, ['a', 'b', 'c'])).toEqual(['a', 'c', 'c'])
  expect(dots(1, ['a', 'b', 'c'])).toEqual(['b', 'a', 'c'])
  expect(dots(2, ['a', 'b', 'c'])).toEqual(['c', 'b', 'a'])
  expect(dots(5, ['a', 'b', 'c'])).toEqual(dots(0, ['a', 'b', 'c']))
})

test('wait: one timer; the word, the dots and the time, which goes on by itself', () => {
  const r = rig()
  expect(r.timers.map(t => t.ms)).toEqual([WAIT_MS])
  expect(r.text()).toContain('Kodu yontuyorum…')
  expect(r.text()).toContain('1 dk')
  const before = r.text()
  r.tick(1)
  expect(r.text() === before).toBe(false)
  r.tick(Math.ceil(5000 / WAIT_MS))
  expect(r.text()).toContain('1 dk 5 sn')
  expect(r.timers.length).toBe(1)
})

test('wait: without a colour for the words the terminal’s own is used', () => {
  expect(rig().text()).toContain('#eeeeee')
  const words = rig({ text: undefined }).text()
  expect(words).toContain('{"bold":true,"children"')
})

test('wait: another word does not start the time anew', () => {
  const r = rig()
  r.tick(Math.ceil(5000 / WAIT_MS))
  r.set({ word: 'Bekliyorum', passed: 65_000 })
  expect(r.text()).toContain('Bekliyorum…')
  expect(r.text()).toContain('1 dk 5 sn')
})

test('wait: without motion the dots stand still and the time goes on; an unknown time is not shown', () => {
  for (const r of [rig({ isMoving: false }), rig({}, { isMotionReduced: true })]) {
    const colors = () => [...r.text().matchAll(/"color":"(#1{6}|#2{6}|#3{6})"/g)].map(m => m[1])
    expect(colors()).toEqual(['#111111', '#111111', '#111111'])
    r.tick(2) // once a second there
    expect(colors()).toEqual(['#111111', '#111111', '#111111'])
    expect(r.text()).toContain('1 dk 2 sn')
  }
  expect(rig({ passed: -1 }).text()).not.toContain(' sn')
})

test('1.0/speed: where nothing may move the line is drawn once a second, and the time is right', () => {
  const r = rig({ isMoving: false, isCalm: true })
  expect(r.timers.map(t => t.ms)).toEqual([1000])
  r.tick(7)
  expect(r.text()).toContain('1 dk 7 sn')
  r.set({ isMoving: true }) // switched on while it stands there: the time does not jump
  expect(r.text()).toContain('1 dk 7 sn')
  expect(r.timers.length).toBe(1)
})
