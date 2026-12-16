// The picture behind the conversation: a few faint marks in the cells the interface leaves empty. Pure: the size of
// the window and the number of the frame give the marks, and nothing is kept between two pictures.
import type { PaletteId } from './palette'

export const BACKDROPS = ['auto', 'none', 'stars', 'fireflies', 'snow', 'crystals', 'dots'] as const
export type Backdrop = (typeof BACKDROPS)[number]
export type Scene = Exclude<Backdrop, 'auto' | 'none'>
export const DENSITIES = ['low', 'medium'] as const
export type Density = (typeof DENSITIES)[number]

export type Tone = 0 | 1 | 2 // faint, soft, bright: the three colours of the palette's sky
export type Mark = { x: number; y: number; glyph: string; tone: Tone }

export const SKY_MS = 1998 // six pictures of what moves in the panel (beat.ts), so that both are painted together: one picture in two seconds: each costs the terminal a few milliseconds
const ROUND = 5_040 // frames until the count starts over: a whole number of every period used below

const FITTING: Readonly<Record<PaletteId, Scene | 'none'>> = {
  masaustu: 'stars', gece: 'stars', orman: 'fireflies', magara: 'crystals', gunbatimi: 'fireflies', kagit: 'dots', 'claude-code': 'none',
}

/** What is drawn: your choice, or what goes with the palette. */
export const sceneFor = (choice: Backdrop, palette: PaletteId): Scene | 'none' => (choice === 'auto' ? FITTING[palette] : choice)

export const isStill = (scene: Scene) => scene === 'dots'
export const drift = (frame: number) => (frame + 1) % ROUND

// a number from 0 up to 1 that belongs to this place, always the same one
function chance(x: number, y: number, salt: number): number {
  let h = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(y + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(salt + 1, 0x27d4eb2f)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 4_294_967_296
}

// The window is laid with tiles from its top left corner, with at most one mark in each: so the marks keep apart, and
// a window that grows or shrinks gains or loses some at its edges while the others stay where they are.
const TILE: Readonly<Record<Density, { w: number; h: number }>> = { low: { w: 16, h: 7 }, medium: { w: 12, h: 6 } }
const FILLED = 0.82 // of the tiles

type Seat = { x: number; y: number; at: (salt: number) => number }

function seats(columns: number, rows: number, tile: { w: number; h: number }, fall = 0): Seat[] {
  const out: Seat[] = []
  const first = Math.floor(-fall / tile.h)
  for (let ty = first; ty * tile.h + fall < rows; ty++) {
    for (let tx = 0; tx * tile.w < columns; tx++) {
      const at = (salt: number) => chance(tx, ty, salt)
      if (at(0) >= FILLED) continue
      // a column and a row of every tile stay free, for a mark that strays
      out.push({ x: tx * tile.w + 1 + Math.floor(at(1) * (tile.w - 2)), y: ty * tile.h + fall + Math.floor(at(2) * (tile.h - 1)), at })
    }
  }
  return out
}

// where it stands in a cycle of `periods`, one of them picked by its place
function phase(seat: Seat, frame: number, periods: readonly number[]): { step: number; of: number } {
  const of = periods[Math.floor(seat.at(3) * periods.length)]!
  return { step: (frame + Math.floor(seat.at(4) * of)) % of, of }
}

// no round bullet among them: beside words it would read as the start of a list
function star(s: Seat, frame: number): Mark {
  const kind = s.at(5)
  const { step } = phase(s, frame, [14, 18, 20, 24])
  if (kind < 0.12) return { x: s.x, y: s.y, glyph: '✦', tone: step === 0 ? 2 : 1 }
  return { x: s.x, y: s.y, glyph: '·', tone: step === 0 ? (kind < 0.4 ? 2 : 1) : kind < 0.4 ? 1 : 0 }
}

// dark for most of the time, then it glows up and fades, a cell further on with each flight
function firefly(s: Seat, frame: number): Mark {
  const { step } = phase(s, frame, [18, 20, 24, 28])
  const glow = [1, 2, 1][step]
  const x = s.x + (step > 1 && step < 5 ? (s.at(6) < 0.5 ? -1 : 1) : 0)
  return glow === undefined ? { x, y: s.y, glyph: '·', tone: 0 } : { x, y: s.y, glyph: glow === 2 ? '•' : '·', tone: glow as Tone }
}

const FACETS = ['◇', '◆', '·', '·'] as const
function crystal(s: Seat, frame: number): Mark {
  const glyph = FACETS[Math.floor(s.at(5) * FACETS.length)]!
  const { step } = phase(s, frame, [16, 20, 24, 28])
  const rest: Tone = glyph === '·' ? 1 : 0
  return { x: s.x, y: s.y, glyph, tone: step === 0 || step === 2 ? 1 : step === 1 ? 2 : rest }
}

// two sheets of flakes, the near one twice as fast as the far one
function snow(columns: number, rows: number, density: Density, frame: number): Mark[] {
  const tile = { w: TILE[density].w * 2, h: TILE[density].h }
  const near = seats(columns, rows, tile, frame)
  const far = seats(columns, rows, tile, Math.floor(frame / 2)).map(s => ({ ...s, x: s.x + 1 + Math.floor(s.at(7) * (tile.w / 2)) }))
  const sway = (s: Seat) => (Math.floor((frame + Math.floor(s.at(4) * 12)) / 6) % 2 === 0 ? 0 : 1)
  return [
    ...near.map((s): Mark => ({ x: s.x + sway(s) - 1, y: s.y, glyph: '*', tone: s.at(5) < 0.4 ? 1 : 0 })),
    ...far.map((s): Mark => ({ x: s.x, y: s.y, glyph: '·', tone: 1 })),
  ]
}

// The last rows hold the input box and what stands around it: a mark in an empty box would look typed there.
export const FOOT_ROWS = 7

/**
 * Rows to keep clear at the foot of a window. The prompt with all that stands on and under it may take half of the
 * window; `above` is what it has left of that half (the band's `maxRows`), so the rest is its own. Two rows more: a
 * box that grows is drawn a moment before this is told.
 */
export function clearRows(rows: number, above: number): number {
  const taken = Math.floor(rows / 2) - above
  return Number.isFinite(taken) ? Math.max(FOOT_ROWS, taken + 2) : FOOT_ROWS
}

/** The marks of one picture, inside a window of this size. */
export function marks(scene: Scene, columns: number, rows: number, density: Density, frame: number, foot = FOOT_ROWS): Mark[] {
  if (!Number.isFinite(columns) || !Number.isFinite(rows) || columns < 1 || rows < 1) return []
  const tile = TILE[density]
  const all =
    scene === 'snow' ? snow(columns, rows, density, frame)
      : seats(columns, rows, tile).map((s): Mark =>
          scene === 'stars' ? star(s, frame)
            : scene === 'fireflies' ? firefly(s, frame)
              : scene === 'crystals' ? crystal(s, frame)
                : { x: s.x, y: s.y, glyph: '·', tone: s.at(5) < 0.5 ? 0 : 1 })
  const taken = new Set<string>()
  return all.filter(m => m.x >= 0 && m.x < columns && m.y >= 0 && m.y < rows - foot && !taken.has(`${m.x},${m.y}`) && !!taken.add(`${m.x},${m.y}`))
}

// The marks as they are most of the time, for one size of window; only the last one asked for is kept.
let rests: { of: string; at: Map<string, Mark> } = { of: '', at: new Map() }
const SEEN = 12 // frames that are looked at for it: no mark changes its look for half of them

/** One picture in two parts: `rest` is the same in every frame, `live` are the marks that look otherwise in this one. */
export function parted(scene: Scene, columns: number, rows: number, density: Density, frame: number, foot = FOOT_ROWS): { rest: Mark[]; live: Mark[] } {
  const of = [scene, columns, rows, density, foot].join()
  if (rests.of !== of) {
    const seen = new Map<string, Map<string, { mark: Mark; n: number }>>()
    for (let f = 0; f < SEEN; f++) {
      for (const mark of marks(scene, columns, rows, density, f, foot)) {
        const place = `${mark.x},${mark.y}`
        const looks = seen.get(place) ?? new Map<string, { mark: Mark; n: number }>()
        const look = looks.get(`${mark.glyph}${mark.tone}`) ?? { mark, n: 0 }
        look.n++
        looks.set(`${mark.glyph}${mark.tone}`, look)
        seen.set(place, looks)
      }
    }
    const at = new Map<string, Mark>()
    for (const [place, looks] of seen) {
      const most = [...looks.values()].reduce((a, b) => (b.n > a.n ? b : a))
      // a place that is empty in some frames cannot be in the part that stays
      if ([...looks.values()].reduce((sum, l) => sum + l.n, 0) === SEEN && isSteady(scene)) at.set(place, most.mark)
    }
    rests = { of, at }
  }
  const { at } = rests
  return {
    rest: [...at.values()],
    live: marks(scene, columns, rows, density, frame, foot).filter(m => {
      const r = at.get(`${m.x},${m.y}`)
      return r === undefined || r.glyph !== m.glyph || r.tone !== m.tone
    }),
  }
}

// the marks of these stand in their place in every frame; a firefly flies a cell further and back, a flake falls
const isSteady = (scene: Scene) => scene === 'stars' || scene === 'crystals' || scene === 'dots'
/** Whether a part of it stays: else it is drawn whole. */
export const hasRest = isSteady
