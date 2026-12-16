import { expect, test } from 'claude-code/testing'
import { PALETTE, SCENE_ROWS, drawScene } from './mine-art'
import { FRONT, LENGTH, blockAt, newScene } from './mine'
import type { Act, Block, Material, Scene } from './mine'
import type { Run } from './look'

const ACTS = Object.keys(LENGTH) as Act[]
const WIDTHS = [28, 29, 31, 40, 57, 80, 120]
const scene = (act: Act, frame: number, wall?: Block[]): Scene => ({ ...newScene([]), act, frame, ...(wall ? { wall } : {}) })
const width = (row: Run[]) => row.reduce((n, r) => n + Array.from(r.text).length, 0)
// one string per cell, so two pictures can be compared column by column
const cells = (rows: Run[][]) => rows.map(r => r.flatMap(run => Array.from(run.text).map(ch => `${ch}${run.color ?? ''}/${run.backgroundColor ?? ''}`)))

// the upper and lower pixel a cell shows ('' where nothing is painted), whichever glyph draws it
const pixels = (cell: string): [string, string] => {
  const ch = cell[0]!
  const [fg = '', bg = ''] = cell.slice(1).split('/')
  return ch === '▄' ? [bg, fg] : ch === '▀' ? [fg, bg] : [bg, bg]
}
const topPainted = (cell: string) => pixels(cell)[0] !== ''
const painted = (cell: string) => pixels(cell)[0] !== '' || pixels(cell)[1] !== ''
const FLASH = PALETTE.W!
const hits = (rows: Run[][], color: string) => rows.flat().reduce((n, r) => n + (r.color === color || r.backgroundColor === color ? Array.from(r.text).length : 0), 0)

test('mine-art: every act, frame and width gives exactly 5 rows, each exactly as wide as asked', async () => {
  expect(SCENE_ROWS).toBe(5)
  for (const columns of WIDTHS) {
    for (const act of ACTS) {
      for (let f = 0; f < LENGTH[act]; f++) {
        const rows = drawScene(scene(act, f), columns)
        expect(rows.length).toBe(SCENE_ROWS)
        for (const row of rows) expect(width(row)).toBe(columns)
      }
    }
  }
})

test('mine-art: a hop keeps the size, and odd input never throws', async () => {
  for (const hop of [0, 1, 2, 5, 40, -3, NaN]) {
    const rows = drawScene(scene('win', 2), 28, hop)
    expect(rows.length).toBe(SCENE_ROWS)
    for (const row of rows) expect(width(row)).toBe(28)
  }
  for (const columns of [0, -4, NaN, Infinity, 1, 5, 11, 13, 2.7, 100000]) {
    const rows = drawScene(scene('dig', 3), columns)
    expect(rows.length).toBe(SCENE_ROWS)
    const w = width(rows[0]!)
    for (const row of rows) expect(width(row)).toBe(w)
  }
  const broken = [
    { ...newScene([]), act: 'dance', frame: 3 },
    { ...newScene([]), act: 'dig', frame: NaN },
    { ...newScene([]), act: 'boom', frame: 99 },
    { ...newScene([]), act: 'place', frame: -5 },
    { ...newScene([]), act: 'wait', frame: 1e9 },
    { ...newScene([]), wall: [] },
    { ...newScene([]), wall: ['mud', null, 3] },
    { ...newScene([]), wall: null, mined: NaN },
    { ...newScene([]), material: 'cheese' },
    { ...newScene([]), material: 'constructor', act: 'carve' },
    { ...newScene([]), material: null, act: 'dig', frame: 5 },
  ] as unknown as Scene[]
  for (const s of broken) {
    const rows = drawScene(s, 40)
    expect(rows.length).toBe(SCENE_ROWS)
    for (const row of rows) expect(width(row)).toBe(40)
  }
  expect(drawScene(null as unknown as Scene, 30).length).toBe(SCENE_ROWS)
})

test('mine-art: it does not change the scene and gives the same picture every time', async () => {
  const s = { ...scene('dig', 4), queue: ['boom' as const] }
  const before = JSON.stringify(s)
  const a = JSON.stringify(drawScene(s, 60, 1))
  expect(JSON.stringify(s)).toBe(before)
  expect(JSON.stringify(drawScene(s, 60, 1))).toBe(a)
})

test('mine-art: rest is one still picture, whatever the frame number', async () => {
  const a = JSON.stringify(drawScene(scene('rest', 0), 40))
  for (const f of [1, 2, 7, 99]) expect(JSON.stringify(drawScene(scene('rest', f), 40))).toBe(a)
})

test('mine-art: the cat is the mod cat: grey-blue fur, orange band, a yellow lamp, left of the wall', async () => {
  const rows = drawScene(scene('wait', 1), 40) // a frame with the lamp at its brightest
  const left = (c: string) => cells(rows).some(r => r.slice(0, FRONT).some(x => x.includes(c)))
  expect(left(PALETTE.f!)).toBe(true)
  expect(left(PALETTE.b!)).toBe(true)
  expect(left(PALETTE.k!)).toBe(true) // the dark eye
  expect(left(PALETTE['4']!)).toBe(true) // the lamp, lit
})

test('mine-art: every frame of a moving act differs from the one before it', async () => {
  for (const act of ['dig', 'place', 'boom', 'win'] as Act[]) {
    for (let f = 1; f < LENGTH[act]; f++) {
      expect(JSON.stringify(drawScene(scene(act, f), 40))).not.toBe(JSON.stringify(drawScene(scene(act, f - 1), 40)))
    }
  }
})

test('mine-art: the calm loop changes somewhere, and every act looks different from the others', async () => {
  const pics = Array.from({ length: LENGTH.wait }, (_, f) => JSON.stringify(drawScene(scene('wait', f), 40)))
  expect(new Set(pics).size).toBeGreaterThan(3)
  expect(pics[0]).not.toBe(JSON.stringify(drawScene(scene('rest', 0), 40)))
  const first = ACTS.map(a => JSON.stringify(drawScene(scene(a, 1 % LENGTH[a]), 40)))
  expect(new Set(first).size).toBe(ACTS.length)
})

test('mine-art: soil, stone and ore in front look different from each other', async () => {
  const front = (b: Block) => cells(drawScene(scene('rest', 0, [b, ...scene('rest', 0).wall.slice(1)]), 40)).map(r => r.slice(FRONT, FRONT + 4).join('|')).join('\n')
  const [soil, stone, ore] = [front('soil'), front('stone'), front('ore')]
  expect(new Set([soil, stone, ore]).size).toBe(3)
  // the picture of each block holds its own colours
  const has = (b: Block, c: string) => front(b).includes(c)
  expect(has('soil', PALETTE.a!) || has('soil', PALETTE.A!)).toBe(true)
  expect(has('ore', PALETTE.g!)).toBe(true)
  expect(has('stone', PALETTE.g!)).toBe(false)
  expect(has('soil', PALETTE.g!)).toBe(false)
})

test('mine-art: neighbours of one kind can be told apart, a long run of soil is not a flat field', async () => {
  const wall = Array.from({ length: 12 }, () => 'soil' as Block)
  const rows = cells(drawScene(scene('rest', 0, wall), 60))
  const block = (j: number) => rows.map(r => r.slice(FRONT + 4 * j, FRONT + 4 * j + 4).join('|')).join('\n')
  for (let j = 0; j < 8; j++) expect(block(j)).not.toBe(block(j + 1))
  // and the darker edge: a block's own right column is not its left column
  const colour = (x: number) => rows.map(r => r[x]).join(',')
  expect(colour(FRONT + 3)).not.toBe(colour(FRONT))
})

test('mine-art: the wall goes to the right edge, also on a wide screen', async () => {
  for (const columns of [28, 80, 120]) {
    const rows = cells(drawScene(scene('rest', 0), columns))
    const last = rows.map(r => r[columns - 1]!)
    expect(last.some(painted)).toBe(true)
    expect(last.filter(painted).length).toBeGreaterThanOrEqual(2) // wall and ground
  }
})

test('mine-art: dig cracks the front block from frame 3 and leaves crumbs in the last frame', async () => {
  // the lower rows of the block, where the pick head of the swing does not reach
  const front = (f: number) => cells(drawScene(scene('dig', f), 40)).slice(3).map(r => r.slice(FRONT, FRONT + 4).join('|')).join('\n')
  expect(front(0)).toBe(front(1))
  expect(front(1)).toBe(front(2))
  expect(front(3)).not.toBe(front(2))
  expect(front(4)).not.toBe(front(3))
  const last = LENGTH.dig - 1
  expect(front(last)).not.toBe(front(4))
  const solid = (f: number) => cells(drawScene(scene('dig', f), 40)).slice(2, 4).flatMap(r => r.slice(FRONT, FRONT + 4)).filter(painted).length
  expect(solid(last)).toBeLessThan(solid(0)) // the block is gone, only bits remain
})

test('mine-art: place brings a block from the cat to the front, in the colour of the new block', async () => {
  const s = (f: number) => ({ ...scene('place', f), mined: 12 })
  const coming = blockAt(12)
  const wall = scene('place', 0).wall
  const finalFront = cells(drawScene({ ...scene('wait', 0), wall: [coming, ...wall.slice(0, -1)], mined: 13 }, 40))
  const last = cells(drawScene(s(LENGTH.place - 1), 40))
  const area = (c: string[][]) => c.map(r => r.slice(FRONT, FRONT + 4).join('|')).join('\n')
  expect(area(last)).toBe(area(finalFront)) // lands exactly where the next scene has it
  expect(area(cells(drawScene(s(0), 40)))).not.toBe(area(last))
})

test('mine-art: boom has a stick and a fuse, then a growing flash of at least two shapes, then pieces', async () => {
  const counts = Array.from({ length: LENGTH.boom }, (_, f) => hits(drawScene(scene('boom', f), 40), FLASH))
  let grows = 0
  for (let f = 1; f < counts.length; f++) if (counts[f - 1]! > 0 && counts[f]! > counts[f - 1]!) grows++
  expect(counts.some(n => n > 0)).toBe(true)
  expect(counts.findIndex(n => n > 0)).toBeGreaterThanOrEqual(2) // the fuse burns first
  expect(grows).toBeGreaterThanOrEqual(1)
  expect(counts.filter(n => n > 0).length).toBeGreaterThanOrEqual(2)
  expect(hits(drawScene(scene('boom', 0), 40), PALETTE.B!)).toBeGreaterThan(0) // the stick
  expect(hits(drawScene(scene('boom', 0), 40), PALETTE.O!)).toBeGreaterThan(0) // the burning fuse
  // pieces fly at the end, after the flash
  const end = cells(drawScene(scene('boom', LENGTH.boom - 1), 40))
  expect(end.slice(0, 3).flat().filter(painted).length).toBeGreaterThan(0)
})

test('mine-art: win jumps with sparks, and the cat leaves the ground', async () => {
  // how much of the cat is in the top pixel row (the upper half of the first text row)
  const top = (f: number) => cells(drawScene(scene('win', f), 40))[0]!.slice(0, 8).filter(topPainted).length
  const tops = Array.from({ length: LENGTH.win }, (_, f) => top(f))
  expect(Math.max(...tops)).toBeGreaterThan(Math.min(...tops))
  expect(Array.from({ length: LENGTH.win }, (_, f) => hits(drawScene(scene('win', f), 40), PALETTE.L!)).some(n => n > 0)).toBe(true)
})

test('mine-art: hop lifts the cat and nothing else', async () => {
  for (const act of ['rest', 'wait', 'dig'] as Act[]) {
    const s = scene(act, 0)
    const a = cells(drawScene(s, 40, 0))
    const b = cells(drawScene(s, 40, 1))
    expect(JSON.stringify(b)).not.toBe(JSON.stringify(a))
    // the wall and the ground (the lower rows, from the front block on) stay where they are
    const wallOf = (c: string[][]) => c.slice(3).map(r => r.slice(FRONT).join('|'))
    expect(wallOf(b)).toEqual(wallOf(a))
    // the cat's top row moved up: the top row has more of the cat in it
    const catTop = (c: string[][]) => c[0]!.slice(0, 9).filter(painted).length
    expect(catTop(b)).toBeGreaterThan(catTop(a))
  }
  expect(JSON.stringify(drawScene(scene('rest', 0), 40))).toBe(JSON.stringify(drawScene(scene('rest', 0), 40, 0)))
})

test('mine-art: every colour is a hex colour, and nothing is drawn with an unknown one', async () => {
  for (const act of ACTS) {
    for (let f = 0; f < LENGTH[act]; f++) {
      for (const row of drawScene(scene(act, f), 40)) {
        for (const r of row) {
          if (r.color !== undefined) expect(/^#[0-9a-f]{6}$/.test(r.color)).toBe(true)
          if (r.backgroundColor !== undefined) expect(/^#[0-9a-f]{6}$/.test(r.backgroundColor)).toBe(true)
        }
      }
    }
  }
})

test('mine-art: the pick rises with the cat when it jumps, and nothing leaves the picture with a hop of 1', async () => {
  // the steel head of the pick in the top pixel row: only when the cat is up
  const headUp = (f: number, hop = 0) => cells(drawScene(scene('win', f), 40, hop))[0]!.slice(0, FRONT).filter(c => pixels(c)[0] === PALETTE.m!).length
  expect(headUp(1)).toBeGreaterThan(0) // up at frame 1
  expect(headUp(0)).toBe(0) // on the ground at frame 0
  expect(headUp(1, 1)).toBe(headUp(1)) // a hop uses the same head room: the jump adds nothing on top, so nothing is cut off
  // no act at hop 1 puts anything above the first pixel row: the ears are all there, in every frame
  for (const act of ACTS) {
    for (let f = 0; f < LENGTH[act]; f++) {
      const rows = cells(drawScene(scene(act, f), 40, 1))
      const ears = rows[0]!.slice(0, 9).filter(topPainted).length
      expect(ears).toBeGreaterThanOrEqual(2)
    }
  }
})

test('mine-art: a block keeps its look while the wall moves in a place act', async () => {
  const at = (f: number, from: number) => cells(drawScene(scene('place', f), 40)).slice(2, 4).map(r => r.slice(from, from + 19).join('|')) // not the ground row, it has its own pebbles
  // frame 1: the wall has not moved; frame 3: it moved by one block, so block j is now where block j + 1 was
  expect(at(3, FRONT + 8)).toEqual(at(1, FRONT + 4))
  expect(at(0, FRONT + 4)).toEqual(at(1, FRONT + 4))
})

test('mine-art: the crab is a crab, in every act and frame: its own colours, none of the cat\'s', async () => {
  for (const act of ACTS) {
    for (let f = 0; f < LENGTH[act]; f++) {
      const rows = drawScene(scene(act, f), 40, 0, 'crab')
      expect(cells(rows).map(r => r.length)).toEqual([40, 40, 40, 40, 40])
      expect(hits(rows, PALETTE.f!)).toBe(0)
      expect(hits(rows, PALETTE.s!)).toBeGreaterThan(0)
    }
  }
  expect(hits(drawScene(scene('dig', 3), 40, 0, 'crab'), PALETTE.m!)).toBeGreaterThan(0) // the same pick
  // the cat stays the one you get without asking
  expect(drawScene(scene('wait', 0), 40)).toEqual(drawScene(scene('wait', 0), 40, 0, 'cat'))
})

test('mine-art: only the miner changes: the wall and the ground are the same', async () => {
  const world = (miner: 'cat' | 'crab') => cells(drawScene(scene('wait', 0), 40, 0, miner)).slice(2).map(r => r.slice(FRONT).join('|'))
  expect(world('crab')).toEqual(world('cat'))
})

test('mine-art: the crab opens and shuts its eyes, and nothing of it is cut off at a hop of 1', async () => {
  const pupils = (act: Act, f: number) => hits(drawScene(scene(act, f), 40, 0, 'crab'), PALETTE.e!) // the crab wears this colour on its eyes alone
  expect(pupils('wait', 0)).toBeGreaterThan(0)
  expect(pupils('rest', 0)).toBe(0)
  for (const act of ACTS) {
    for (let f = 0; f < LENGTH[act]; f++) {
      // the two eye columns on each side, not the lamp between them: an eye must show in every pair
      const top = cells(drawScene(scene(act, f), 40, 1, 'crab'))[0]!
      for (const [a, b] of [[1, 2], [6, 7]] as const) // (shut lids sit in the lower half of the row, open eyes fill both halves)
        expect([act, f, a, painted(top[a]!) || painted(top[b]!)]).toEqual([act, f, a, true])
    }
  }
})

test('mine-art: while Claude works the miner keeps hitting the front block, which stays whole', async () => {
  for (const miner of ['cat', 'crab'] as const) {
    const frames = Array.from({ length: LENGTH.wait }, (_, f) => drawScene(scene('wait', f), 40, 0, miner))
    const sparks = frames.filter(rows => hits(rows, PALETTE.L!) > 0)
    expect([miner, sparks.length >= 2]).toEqual([miner, true]) // it strikes, more than once a loop
    expect(new Set(frames.map(r => JSON.stringify(r))).size).toBeGreaterThanOrEqual(4) // and is seen moving
    expect(frames.every(rows => hits(rows, PALETTE.C!) === 0)).toBe(true) // no crack: breaking is for a real read
    const block = frames.map(rows => cells(rows).slice(3).map(r => r.slice(FRONT + 1, FRONT + 4).join('|')).join('/'))
    expect(new Set(block).size).toBe(1)
  }
})

const MINERS = ['cat', 'crab'] as const
const MATERIALS: Material[] = ['rock', 'code', 'text', 'config', 'web', 'data', 'crystal', 'powder']
const LOOPING: Act[] = ['wait', 'think', 'carve', 'plan', 'inspect', 'drill', 'build', 'fuse', 'helper', 'tired']
const frames = (act: Act, miner: 'cat' | 'crab', columns = 29) => Array.from({ length: LENGTH[act] }, (_, f) => drawScene(scene(act, f), columns, 0, miner))
const pic = (rows: Run[][]) => JSON.stringify(rows)
// the highest of the 10 pixel rows with something in it, over the columns the miner stands in
const headRow = (rows: Run[][]) => {
  const grid = cells(rows)
  for (let y = 0; y < 2 * SCENE_ROWS; y++) if (grid[y >> 1]!.slice(0, 9).some(c => pixels(c)[y % 2] !== '')) return y
  return 2 * SCENE_ROWS
}
const changed = (a: Run[][], b: Run[][]) => {
  const x = cells(a).flat(), y = cells(b).flat()
  return x.filter((c, i) => c !== y[i]).length
}

test('mine-art: every act of both miners keeps its size, at the narrowest width and a wide one', async () => {
  for (const miner of MINERS) {
    for (const act of ACTS) {
      for (const columns of [28, 61]) {
        for (const rows of frames(act, miner, columns)) {
          expect(rows.length).toBe(SCENE_ROWS)
          for (const row of rows) expect(width(row)).toBe(columns)
        }
      }
    }
  }
})

test('mine-art: every looping act moves through at least three pictures and goes round without a jump', async () => {
  for (const miner of MINERS) {
    for (const act of LOOPING) {
      const all = frames(act, miner)
      expect([miner, act, new Set(all.map(pic)).size >= 3]).toEqual([miner, act, true])
      if (act === 'tired') continue // it plays once, then the work goes on
      // from the last frame back to the first is no bigger a step than the steps inside the loop
      const steps = all.slice(1).map((rows, i) => changed(all[i]!, rows))
      expect([miner, act, changed(all[all.length - 1]!, all[0]!) <= Math.max(...steps)]).toEqual([miner, act, true])
      // a loop goes on past its length
      expect(pic(drawScene(scene(act, LENGTH[act] + 1), 29, 0, miner))).toBe(pic(all[1]!))
    }
  }
})

test('mine-art: asking is one still picture with a gold mark in the air', async () => {
  for (const miner of MINERS) {
    const first = pic(drawScene(scene('ask', 0), 29, 0, miner))
    for (const f of [1, 5, 99]) expect(pic(drawScene(scene('ask', f), 29, 0, miner))).toBe(first)
    const sky = cells(drawScene(scene('ask', 0), 29, 0, miner)).slice(0, 2).map(r => r.slice(9, 15).join('')).join('')
    expect(sky.includes(PALETTE.Q!)).toBe(true)
  }
})

test('mine-art: no two acts look alike, and no job shows a picture another one has', async () => {
  const jobs: Act[] = ['rest', 'ask', ...LOOPING]
  for (const miner of MINERS) {
    expect(new Set(ACTS.map(a => frames(a, miner).map(pic).join())).size).toBe(ACTS.length)
    for (const a of jobs) {
      const mine = new Set(frames(a, miner).map(pic))
      for (const b of jobs) if (a !== b) expect([a, b, frames(b, miner).some(rows => mine.has(pic(rows)))]).toEqual([a, b, false])
    }
  }
})

test('mine-art: thinking and tired, the miner sits: its head is lower than when it stands', async () => {
  for (const miner of MINERS) {
    const standing = headRow(drawScene(scene('wait', 0), 29, 0, miner))
    for (const act of ['think', 'tired'] as Act[]) {
      for (const rows of frames(act, miner)) expect([miner, act, headRow(rows) >= standing + 2]).toEqual([miner, act, true])
      // a click makes it spring up, so a hop looks the same as from standing
      expect(headRow(drawScene(scene(act, 0), 29, 1, miner))).toBe(0)
    }
  }
})

test('mine-art: each material gives the block in front its own colour, in every act and in the bursts', async () => {
  const base: Record<Exclude<Material, 'rock'>, string> = {
    code: PALETTE['@']!, text: PALETTE['^']!, config: PALETTE[')']!, web: PALETTE['+']!,
    data: PALETTE['}']!, crystal: PALETTE['<']!, powder: PALETTE['~']!,
  }
  // (in the first frame of a place the new block is still in the paws: looked at on its own below;
  // without a connection there is no block in front, the wall stands back)
  const at: [Act, number][] = [...ACTS.filter(a => a !== 'place' && a !== 'offline' && a !== 'retry').map(a => [a, 0] as [Act, number]), ['dig', LENGTH.dig - 1], ['place', LENGTH.place - 1]]
  for (const miner of MINERS) {
    for (const [act, frame] of at) {
      const front = (material: Material) =>
        cells(drawScene({ ...scene(act, frame), material }, 29, 0, miner)).slice(1).map(r => r.slice(FRONT, FRONT + 4).join('|')).join('/')
      expect([act, frame, new Set(MATERIALS.map(front)).size]).toEqual([act, frame, MATERIALS.length])
      for (const m of MATERIALS) if (m !== 'rock') expect([act, frame, m, front(m).includes(base[m])]).toEqual([act, frame, m, true])
    }
    const held = (material: Material) =>
      cells(drawScene({ ...scene('place', 0), material }, 29, 0, miner)).slice(2).map(r => r.slice(9, 13).join('|')).join('/')
    expect(new Set(MATERIALS.map(held)).size).toBe(MATERIALS.length)
    // the pieces that fly after a blast are of what the block was made of
    const pieces = (material: Material) => hits(drawScene({ ...scene('boom', LENGTH.boom - 1), material }, 29, 0, miner), base.code)
    expect(pieces('code')).toBeGreaterThan(0)
    expect(pieces('rock')).toBe(0)
  }
})

test('mine-art: a shadow lies on the ground under the miner in every act', async () => {
  for (const miner of MINERS) {
    for (const act of ACTS) {
      for (const rows of frames(act, miner)) expect([act, hits([cells(rows)[4]!.slice(1, 8).map(c => ({ text: ' ', backgroundColor: pixels(c)[1] }))], PALETTE['5']!) > 0]).toEqual([act, true])
    }
  }
})

test('mine-art: with a helper a second, smaller miner is at work up on the wall', async () => {
  for (const [miner, coat] of [['cat', PALETTE.b!], ['crab', PALETTE['α']!]] as const) { // each helper wears its grown-up's band
    const up = (act: Act, f: number) => cells(drawScene(scene(act, f), 29, 0, miner)).slice(0, 2).flatMap(r => r.slice(18, 23)).filter(c => c.includes(coat)).length
    for (let f = 0; f < LENGTH.helper; f++) expect(up('helper', f)).toBeGreaterThan(0)
    expect(up('wait', 0)).toBe(0)
  }
})

test('mine-art: the crab is orange, and its band still shows on it', async () => {
  const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
  for (const key of ['s', 'l', 'd', 'c'] as const) {
    const [r, g, b] = rgb(PALETTE[key]!)
    expect([key, r > g && g > b]).toEqual([key, true]) // orange, from light to dark
  }
  const [r, , b] = rgb(PALETTE['α']!)
  expect(b).toBeGreaterThan(r) // the band is a cool colour on the orange shell
  expect(hits(drawScene(scene('wait', 0), 40, 0, 'crab'), PALETTE['α']!)).toBeGreaterThan(0)
  expect(hits(drawScene(scene('wait', 0), 40, 0, 'cat'), PALETTE['α']!)).toBe(0) // the cat keeps its orange band
})

// ---------- a connection problem ----------

// the cells of a colour in the sky right of the miner: where the sign stands
const sky = (rows: Run[][], color: string) => cells(rows).slice(0, 3).flatMap(r => r.slice(10, 28)).filter(c => pixels(c).includes(color)).length

test('mine-art: offline shows a red cross over the signal in every frame, for both miners, also at the narrowest', async () => {
  for (const miner of MINERS) {
    for (let f = 0; f < LENGTH.offline; f++) {
      const rows = drawScene(scene('offline', f), 28, 0, miner)
      expect([miner, f, sky(rows, PALETTE.R!) >= 5]).toEqual([miner, f, true])
    }
  }
})

test('mine-art: retrying shows the signal being searched for, in amber and without a cross', async () => {
  for (const miner of MINERS) {
    const amber: number[] = []
    for (let f = 0; f < LENGTH.retry; f++) {
      const rows = drawScene(scene('retry', f), 28, 0, miner)
      expect([miner, f, sky(rows, PALETTE.R!)]).toEqual([miner, f, 0])
      amber.push(sky(rows, PALETTE.Q!))
    }
    expect(Math.min(...amber)).toBeGreaterThan(0)
    expect(new Set(amber).size).toBeGreaterThan(2) // the arcs light up one after another
  }
})

test('mine-art: the connection pictures are their own, they move, and the miner and a cable are in them', async () => {
  const others = ACTS.filter(a => a !== 'offline' && a !== 'retry')
  for (const miner of MINERS) {
    const known = new Set<string>()
    for (const act of others) for (let f = 0; f < LENGTH[act]; f++) known.add(JSON.stringify(drawScene(scene(act, f), 40, 0, miner)))
    for (const act of ['offline', 'retry'] as const) {
      const seen = new Set<string>()
      for (let f = 0; f < LENGTH[act]; f++) {
        const rows = drawScene(scene(act, f), 40, 0, miner)
        const pic = JSON.stringify(rows)
        expect(known.has(pic)).toBe(false)
        seen.add(pic)
        const left = (color: string) => cells(rows).some(r => r.slice(0, FRONT).some(x => pixels(x).includes(color)))
        expect(left(miner === 'cat' ? PALETTE.f! : PALETTE.s!)).toBe(true)
        expect(hits(rows, PALETTE.m!)).toBeGreaterThan(0) // the metal of the two plug ends
      }
      expect(seen.size).toBeGreaterThan(5)
    }
  }
})
