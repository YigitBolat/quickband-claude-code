import { expect, test } from 'claude-code/testing'
import { BACKDROPS, DENSITIES, FOOT_ROWS, SKY_MS, drift, clearRows, isStill, marks, parted, sceneFor } from './backdrop'
import type { Density, Mark, Scene } from './backdrop'
import { PALETTE_IDS } from './palette'

const SCENES: Scene[] = ['stars', 'fireflies', 'snow', 'crystals', 'dots']
const SIZES = [[60, 20], [80, 24], [113, 40], [170, 44], [240, 70]] as const
const key = (m: Mark) => `${m.x},${m.y}`

test('backdrop: "auto" goes with the palette, anything else is what you chose', () => {
  expect(PALETTE_IDS.map(id => [id, sceneFor('auto', id)])).toEqual([
    ['masaustu', 'stars'], ['gece', 'stars'], ['orman', 'fireflies'], ['magara', 'crystals'],
    ['gunbatimi', 'fireflies'], ['kagit', 'dots'], ['claude-code', 'none'],
  ])
  expect(sceneFor('snow', 'claude-code')).toBe('snow')
  expect(sceneFor('none', 'gece')).toBe('none')
  expect(BACKDROPS[0]).toBe('auto')
})

test('backdrop: sparse: never more than 1.5 in 100 cells, medium more than low, and never two in one cell', () => {
  for (const scene of SCENES) for (const [columns, rows] of SIZES) for (const frame of [0, 7, 1000]) {
    const count = (d: Density) => marks(scene, columns, rows, d, frame).length
    expect(count('medium') / (columns * rows) <= 0.015).toBe(true)
    expect(count('low') > 0 && count('low') < count('medium')).toBe(true)
    const all = marks(scene, columns, rows, 'medium', frame).map(key)
    expect(new Set(all).size).toBe(all.length)
  }
})

test('backdrop: every mark is one cell inside the window and above the input box, in one of the three colours', () => {
  for (const scene of SCENES) for (const [columns, rows] of SIZES) for (const frame of [0, 3, 50]) {
    for (const m of marks(scene, columns, rows, 'medium', frame)) {
      expect(m.x >= 0 && m.x < columns && m.y >= 0 && m.y < rows - FOOT_ROWS && [0, 1, 2].includes(m.tone) && Array.from(m.glyph).length === 1).toBe(true)
    }
  }
})

test('backdrop: a window of another size shows the same marks: nothing jumps', () => {
  for (const scene of SCENES) for (const density of DENSITIES) for (const frame of [0, 12]) {
    const big = marks(scene, 170, 44, density, frame)
    const small = marks(scene, 101, 30, density, frame)
    expect(small).toEqual(big.filter(m => m.x < 101 && m.y < 30 - FOOT_ROWS))
  }
})

test('backdrop: the same size and moment give the same picture', () => {
  for (const scene of SCENES) expect(marks(scene, 120, 40, 'low', 9)).toEqual(marks(scene, 120, 40, 'low', 9))
})

test('backdrop: slow: at most two pictures a second, and from one to the next little changes', () => {
  expect(SKY_MS >= 500).toBe(true)
  for (const scene of ['stars', 'fireflies', 'crystals'] as const) {
    let changed = 0
    let seen = 0
    for (let f = 0; f < 60; f++) {
      const now = new Map(marks(scene, 170, 44, 'medium', f).map(m => [key(m), `${m.glyph}${m.tone}`]))
      const next = new Map(marks(scene, 170, 44, 'medium', f + 1).map(m => [key(m), `${m.glyph}${m.tone}`]))
      seen += next.size
      for (const [k, v] of next) if (now.get(k) !== v) changed++
    }
    expect(changed > 0).toBe(true)
    if (changed / seen > 0.3) throw new Error(`${scene}: ${changed} of ${seen} changed`)
  }
})

test('backdrop: snow falls, never rises, and a flake strays one column at most', () => {
  const before = marks('snow', 170, 44, 'medium', 20)
  const after = marks('snow', 170, 44, 'medium', 21)
  const kept = after.filter(m => before.some(b => Math.abs(b.x - m.x) <= 1 && (b.y === m.y || b.y === m.y - 1)))
  expect(kept.length >= after.filter(m => m.y > 0).length).toBe(true)
})

test('backdrop: dots stand still, the others do not', () => {
  expect(SCENES.map(isStill)).toEqual([false, false, false, false, true])
  expect(marks('dots', 100, 30, 'low', 0)).toEqual(marks('dots', 100, 30, 'low', 99))
})

test('backdrop: a size that is no size draws nothing', () => {
  for (const [c, r] of [[0, 10], [10, 0], [-5, 10], [NaN, 10], [10, Infinity]] as const) expect(marks('stars', c, r, 'low', 0)).toEqual([])
})

test('backdrop: the frame number starts over without a jump anybody could wait for', () => {
  expect(drift(0)).toBe(1)
  expect(drift(drift(5))).toBe(7)
  expect(drift(Number.MAX_SAFE_INTEGER) < Number.MAX_SAFE_INTEGER).toBe(true)
})

test('backdrop: no mark stands where the box is, however tall it has grown', () => {
  // rows the engine leaves above the prompt, in the half of the window that the prompt, its band and its foot may take
  expect(clearRows(44, 17)).toBe(FOOT_ROWS)
  expect(clearRows(44, 3)).toBe(21) // a draft of 14 lines: its upper edge is at row 26
  expect(clearRows(44, 1)).toBe(23)
  expect([clearRows(44, 99), clearRows(44, NaN), clearRows(0, 5)]).toEqual([FOOT_ROWS, FOOT_ROWS, FOOT_ROWS])
  for (const scene of SCENES) for (const frame of [0, 9]) {
    const all = marks(scene, 100, 44, 'medium', frame, clearRows(44, 1))
    expect(all.every(m => m.y < 44 - 23)).toBe(true)
    expect(all).toEqual(marks(scene, 100, 44, 'medium', frame).filter(m => m.y < 44 - 23)) // the others do not move
  }
})

test('backdrop: the part that stays and the few that differ make the same picture, in every frame', () => {
  for (const scene of ['stars', 'crystals', 'dots'] as const) {
    for (const [columns, rows] of [[170, 50], [60, 20]] as const) {
      const first = parted(scene, columns, rows, 'low', 0).rest
      for (let frame = 0; frame < 60; frame++) {
        const { rest, live } = parted(scene, columns, rows, 'low', frame)
        expect(rest).toEqual(first)
        const seen = new Map([...rest, ...live].map(m => [`${m.x},${m.y}`, m]))
        const want = marks(scene, columns, rows, 'low', frame)
        expect([scene, frame, want.every(m => JSON.stringify(seen.get(`${m.x},${m.y}`)) === JSON.stringify(m)), seen.size]).toEqual([scene, frame, true, want.length])
        expect(live.length).toBeLessThanOrEqual(Math.max(3, want.length * 0.35))
      }
    }
  }
})
