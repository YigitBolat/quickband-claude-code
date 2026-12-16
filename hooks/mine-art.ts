// The little mining scene as pixels: the cat of the header, or a crab of the mod's own, with a lamp, its tools, a wall
// of blocks, and one picture for every act and frame. Pure: the same scene always gives the same picture. A pixel grid
// 10 high becomes 5 rows of half blocks through drawPixels (look.ts), so there is no second renderer here.
import { drawPixels } from './look'
import type { Run } from './look'
import { FRONT, LENGTH, blockAt } from './mine'
import type { Act, Block, Material, Scene } from './mine'

export const SCENE_ROWS = 5

const H = 10 // pixel rows
const GROUND = 9 // the one row of ground
const BLOCK = 4 // a block is 4 pixels wide and 4 high
const TOP = GROUND - BLOCK // first row of a block that stands on the ground
const MAX_COLUMNS = 400
const FLASH_AT = { x: 11, y: 6 } // where the stick stands, and so the middle of the flash

// one key for every colour of the picture; '.' and ' ' are clear
export const PALETTE: Readonly<Record<string, string>> = {
  // the cat: the same fur and band as the header, lighter at the top left, darker at the lower right
  f: '#8fa3bf', v: '#6c819f', V: '#55688a', h: '#b4c3da', k: '#1b1f2a', e: '#51658a',
  b: '#e07a4f', o: '#f39a6b', r: '#b4582f', n: '#f2b8a0',
  // the crab: an orange shell (l light, d dark), a pale belly and claws; its band (α, β its shade) is teal,
  // the cat's orange one would be lost on it
  s: '#f28c28', l: '#ffb866', d: '#bd5f14', p: '#ffdcae', c: '#d97416', 'α': '#2fb3a3', 'β': '#1f857a',
  // the lamp, from off to bright, and its light
  '1': '#8a6d1e', '2': '#d9a52c', '3': '#ffd54a', '4': '#fff3a6', q: '#8f7b2a',
  // the pick and the other tools
  w: '#b8844c', x: '#7d5530', m: '#c3cad9', M: '#7f889f',
  // soil (plum, in strata), stone (slate, with a lit facet) and ore (a crystal): base, alternate base, light, dark, edge
  a: '#8e5a7e', A: '#9a6590', j: '#b57fa6', J: '#6a3f5e', E: '#4d2d46',
  t: '#3f5f80', T: '#486a8d', y: '#7aa6cc', Y: '#2c445c', F: '#2a4560',
  g: '#ff5fa2', G: '#ffd3e6', i: '#f2a93b',
  // the cave floor, its pebbles, and the shadow on it (the middle and the soft edge)
  u: '#4a4382', U: '#3d376d', D: '#8077c0', '5': '#27234a', '6': '#342f60',
  // what the work is made of, each light, base, dark: gold (with the rock it sits in), pale stone (and its lines),
  // copper (and its patina), rose, green and blue crystal (and its glow), dark powder rock (and its ember)
  '!': '#fff0a0', '@': '#f2bb2c', '#': '#b47d0c', $: '#6e5030',
  '%': '#f4eedc', '^': '#cdc4aa', '&': '#9d937a', '*': '#5d533f',
  '(': '#ffb884', ')': '#d0682f', '-': '#8f3f1c', _: '#4fb39a',
  '=': '#ffc6dd', '+': '#f2629c', '[': '#b02e69', ']': '#781c49',
  '{': '#c2f7b8', '}': '#3fc166', ';': '#208646', ':': '#135a31',
  ',': '#dcf7ff', '<': '#47bdff', '>': '#2272d4', '?': '#17418a', '/': '#8fd6ff',
  '|': '#8d849c', '~': '#585064', '7': '#393345', '8': '#ff7a3c',
  // thought clouds and the dots in them, the question mark, the blueprint, brass and glass, dust
  '9': '#b4bfe8', '0': '#8793c6', I: '#39406b', Q: '#ffb22e', P: '#c87710',
  K: '#2b6ac8', N: '#e4efff', X: '#cdddf8', Z: '#8aa2d0',
  '"': '#dcb254', "'": '#93682a', '`': '#a8def8', z: '#9fb3d6', H: '#dcc49a',
  // the effects
  W: '#fffbe6', L: '#ffe066', O: '#ff9a3d', R: '#e0452f', S: '#6b6f80', C: '#0e0c14', B: '#cf4040',
}

type Canvas = string[][]
const canvas = (w: number): Canvas => Array.from({ length: H }, () => Array.from({ length: w }, () => '.'))
const put = (c: Canvas, x: number, y: number, k: string) => {
  if (Number.isInteger(x) && Number.isInteger(y) && y >= 0 && y < H && x >= 0 && x < (c[0]?.length ?? 0)) c[y]![x] = k
}
const clear = (c: Canvas, x: number, y: number) => c[y]?.[x] === '.'
// a small picture put down with its top left corner at x, y ('.' lets what is below show)
const stamp = (c: Canvas, x: number, y: number, rows: readonly string[]) => {
  rows.forEach((r, dy) => Array.from(r).forEach((k, dx) => k !== '.' && k !== ' ' && put(c, x + dx, y + dy, k)))
}
const dots = (c: Canvas, k: string, at: readonly (readonly [number, number])[]) => at.forEach(([x, y]) => put(c, x, y, k))
const mod = (n: number, m: number) => ((n % m) + m) % m
// a line of pixels from one point to the other
function line(c: Canvas, x0: number, y0: number, x1: number, y1: number, k: string) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  for (let i = 0; i <= n; i++) put(c, Math.round(x0 + ((x1 - x0) * i) / (n || 1)), Math.round(y0 + ((y1 - y0) * i) / (n || 1)), k)
}

// ---- the blocks ----

// b base, l light, d dark, e edge; g/h the rose crystal and its glint, i/k the amber one
const SPRITES: Record<Block, readonly (readonly string[])[]> = {
  soil: [
    ['bbbe', 'llle', 'bbbe', 'eeee'],
    ['bbbe', 'bbbe', 'ddde', 'eeee'],
    ['llle', 'bbbe', 'bdde', 'eeee'],
  ],
  stone: [
    ['blbe', 'lbbe', 'bbde', 'eeee'],
    ['llbe', 'lbbe', 'bbde', 'eeee'],
    ['llle', 'llbe', 'lbbe', 'eeee'],
  ],
  ore: [
    ['bgbe', 'ghge', 'bgbe', 'eeee'],
    ['bibe', 'ikie', 'bibe', 'eeee'],
    ['lbbe', 'bgbe', 'ggge', 'eeee'],
  ],
}
const KEYS: Record<Block, Readonly<Record<string, string>>> = {
  soil: { b: 'a', B: 'A', l: 'j', d: 'J', e: 'E' },
  stone: { b: 't', B: 'T', l: 'y', d: 'Y', e: 'F' },
  ore: { b: 't', B: 'T', l: 'y', d: 'Y', e: 'F', g: 'g', h: 'G', i: 'i', k: 'H' },
}
const isBlock = (b: unknown): b is Block => b === 'soil' || b === 'stone' || b === 'ore'

// the look of one block: its kind picks the colours, its number (which stays with it as the wall moves) the specks
function blockLook(kind: Block, n: number): string[] {
  const variant = SPRITES[kind][mod(n, 3)]!
  const keys = KEYS[kind]
  // every second block is a shade lighter, so two neighbours never merge
  const alt = mod(n, 2) === 1
  const rows = variant.map(r => Array.from(r).map(k => (k === 'b' && alt ? keys.B : keys[k]) ?? '.'))
  // the top corners are cut: a boulder, not a square
  rows[0]![0] = '.'
  rows[0]![BLOCK - 1] = '.'
  return rows.map(r => r.join(''))
}

// x of block j; `shift` slides the whole wall (in pixels)
const blockX = (j: number, shift: number) => FRONT + BLOCK * j + shift

// the cracks of the front block, which grow
const CRACKS: readonly (readonly (readonly [number, number])[])[] = [
  [[1, 0], [1, 1], [2, 2]],
  [[1, 0], [1, 1], [2, 2], [2, 1], [0, 2], [0, 3]],
]

// ---- what the work in front is made of ----

type Stuff = Exclude<Material, 'rock'>
// l light, b base, d dark, e edge
type Tones = { l: string; b: string; d: string; e: string }

// every material has a shape of its own as well as its colours; x is its accent
const MADE: Readonly<Record<Stuff, { tones: Tones; accent: string; look: readonly string[] }>> = {
  // a heap of gold nuggets on a little rock
  code: { tones: { l: '!', b: '@', d: '#', e: '$' }, accent: '!', look: ['.lb.', 'lbbd', 'bdlb', 'edde'] },
  // a pale slab with written lines
  text: { tones: { l: '%', b: '^', d: '&', e: '&' }, accent: '*', look: ['.ll.', 'lxxd', 'lbbd', 'exxe'] },
  // copper, going green here and there
  config: { tones: { l: '(', b: ')', d: '-', e: '-' }, accent: '_', look: ['.lb.', 'llxd', 'bbbd', 'xdde'] },
  // two rose points, a tall one and a short one
  web: { tones: { l: '=', b: '+', d: '[', e: ']' }, accent: '=', look: ['.l..', '.ld.', 'lbdl', 'ebde'] },
  // green columns in two heights
  data: { tones: { l: '{', b: '}', d: ';', e: ':' }, accent: '{', look: ['..ld', 'ldbd', 'bdbd', 'ebee'] },
  // one blue shard with a white heart
  crystal: { tones: { l: '/', b: '<', d: '>', e: '?' }, accent: ',', look: ['.lb.', 'lxbd', 'lbbd', '.ed.'] },
  // dark crumbling rock with an ember in it
  powder: { tones: { l: '|', b: '~', d: '7', e: '7' }, accent: '8', look: ['.ll.', 'lbbd', 'bxdb', 'ddbe'] },
}
const ROCK: Readonly<Record<Block, Tones>> = {
  soil: { l: 'j', b: 'a', d: 'J', e: 'E' },
  stone: { l: 'y', b: 't', d: 'Y', e: 'F' },
  ore: { l: 'G', b: 'g', d: 'i', e: 'F' },
}
const isStuff = (m: unknown): m is Stuff => typeof m === 'string' && Object.prototype.hasOwnProperty.call(MADE, m)

// ---- the miners ----

type Eyes = 'open' | 'shut' | 'glad'
type Look = { lift: number; eyes: Eyes; lamp: number; tail: number; sit?: boolean }

// 9 pixels wide, 8 high, like the cat of the header: two ears over an orange band, a lamp between them,
// a dark eye, a pink nose, a little body, feet a shade darker. Light comes from the top left.
const CAT: readonly string[] = [
  '.h....f..',
  '.hf..fv..',
  '.oobbbbr.',
  '.hhffffv.',
  '.hfffffvn',
  '..fhhfv..',
  '.ffhhhfv.',
  '.vv...VV.',
]
// sitting: the body down on the ground, the fore paws stretched out in front
const CAT_SIT: readonly string[] = [
  '.h....f...',
  '.hf..fv...',
  '.oobbbbr..',
  '.hhffffv..',
  '.hfffffvn.',
  '.ffhhfvVhh',
]
const TAILS: readonly (readonly number[])[] = [[5, 6, 7], [6, 7], [4, 5, 6]]
const TAILS_SIT: readonly (readonly number[])[] = [[3, 4, 5], [4, 5], [2, 3, 4]]

// The crab, in the cat's place: a small domed orange shell with a teal band, two big eyes on stalks with the lamp between
// them, a pincer raised at each side and legs that step. Its own shape, not anyone's mascot.
const CRAB: readonly string[] = [
  '.WW...WW.',
  '.We...We.',
  '..d...d..',
  'll.ααβ.cc',
  'l.llsss.c',
  'clsssssdc',
  '.csppppd.',
]
// sitting: no stalks to be seen, the shell on the ground, the legs folded out to the sides
const CRAB_SIT: readonly string[] = [
  '.WW...WW.',
  '.We...We.',
  'll.ααβ.cc',
  'l.llsss.c',
  'clsssssdc',
  'ddsppppdd',
]
const LEGS: readonly string[] = ['d.d...d.d', '.d.d.d.d.', 'd..d.d..d']
const EYE_X: readonly number[] = [1, 2, 6, 7]
// how much lower a sitting miner's head is
const DOWN = 2

// the lamp on the head: from off to bright
function lamp(c: Canvas, y0: number, level: number) {
  const key = String(Math.max(1, Math.min(4, level + 1)))
  for (const [dx, dy] of [[3, 0], [4, 0], [3, 1], [4, 1]] as const) put(c, dx, y0 + dy, key)
}

function drawCrab(c: Canvas, look: Look) {
  const y0 = (look.sit ? 1 + DOWN : 1) - look.lift
  stamp(c, 0, y0, look.sit ? CRAB_SIT : CRAB)
  if (!look.sit) stamp(c, 0, y0 + 7, [LEGS[mod(look.tail, LEGS.length)]!])
  lamp(c, y0, look.lamp)
  // shut: the lids are all that shows; glad: the eyes become two dark lines
  if (look.eyes === 'shut') for (const x of EYE_X) { c[y0]![x] = '.'; put(c, x, y0 + 1, 'd') }
  else if (look.eyes === 'glad') for (const x of EYE_X) put(c, x, y0 + 1, 'e')
}

// the cat's top row is row 1, so that a hop of 1 still fits in the picture
function drawCat(c: Canvas, look: Look) {
  const y0 = (look.sit ? 1 + DOWN : 1) - look.lift
  stamp(c, 0, y0, look.sit ? CAT_SIT : CAT)
  lamp(c, y0, look.lamp)
  // the light the lamp throws
  if (look.lamp >= 3) for (const [dx, dy] of [[2, 0], [5, 0]] as const) put(c, dx, y0 + dy, 'q')
  // the eye: open and dark, shut as a line, or glad as a flat dark line
  if (look.eyes === 'open') put(c, 5, y0 + 3, 'k')
  else if (look.eyes === 'shut') { put(c, 4, y0 + 3, 'e'); put(c, 5, y0 + 3, 'e') }
  else { put(c, 4, y0 + 3, 'k'); put(c, 5, y0 + 3, 'k') }
  // the tail stands behind the cat; its height tells which way it swings
  const tails = look.sit ? TAILS_SIT : TAILS
  tails[mod(look.tail, tails.length)]!.forEach((dy, i) => put(c, 0, y0 + dy, i === 0 ? 'v' : 'f'))
}

// the young one that helps: the same animal, much smaller, with a lamp of one pixel; five wide, five high
const KITTEN: readonly string[] = [
  'h...f',
  'ob3br',
  'hkhkv',
  'hhhfv',
  '.v.V.',
]
const CRABLET: readonly string[] = [
  '.....',
  'We3We',
  '.ααβ.',
  'lsssd',
  'd.d.d',
]

export type Miner = 'cat' | 'crab'
// how a miner is drawn, the colour of the arm that holds a tool, what stands at its end, its paw, and its young
type Skin = { draw: (c: Canvas, look: Look) => void; limb: string; claw: boolean; paw: string; small: readonly string[] }
const SKINS: Readonly<Record<Miner, Skin>> = {
  cat: { draw: drawCat, limb: 'f', claw: false, paw: '%', small: KITTEN },
  crab: { draw: drawCrab, limb: 'd', claw: true, paw: 'p', small: CRABLET },
}

// ---- the pick ----

// the arm from the shoulder to the paw (or claw), which holds the handle
const arm = (c: Canvas, skin: Skin, x: number, y: number, lift = 0) => {
  line(c, 8, 7 - lift, x, y, skin.limb)
  if (skin.claw) put(c, x, y - 1, 'c')
}

// handle straight up, head across the top at row y; the paw holds it 4 below the head
function pickUpright(c: Canvas, skin: Skin, y: number, lift = 0) {
  for (const x of [8, 9, 10, 11, 12]) put(c, x, y, 'm')
  put(c, 8, y + 1, 'M')
  put(c, 12, y + 1, 'M')
  for (let r = 1; r <= 5; r++) put(c, 10, y + r, r === 5 ? 'x' : 'w')
  arm(c, skin, 9, Math.min(7 - lift, y + 4), lift)
}

// the swing: handle at 45 degrees, head across it
function pickSwing(c: Canvas, skin: Skin) {
  line(c, 10, 6, 12, 3, 'w')
  line(c, 11, 1, 15, 5, 'M')
  line(c, 10, 1, 14, 5, 'm')
  put(c, 10, 1, 'M'); put(c, 14, 5, 'M')
  arm(c, skin, 10, 6)
}

// the hit: handle level, the head upright and its points in the block
function pickHit(c: Canvas, skin: Skin) {
  put(c, 10, 6, 'w'); put(c, 11, 6, 'w')
  for (const y of [5, 6, 7]) put(c, 12, y, 'm')
  put(c, 13, 5, 'M'); put(c, 13, 7, 'M')
  arm(c, skin, 9, 6)
}

// ---- the world ----

type Wall = { kind: (j: number) => Block; seed: (j: number) => number; mined: number; made: Material }

// what stands in front: the wall's own block, or one of the thing being worked on
function frontLook(wall: Wall, made: Material = wall.made): string[] {
  if (!isStuff(made)) return blockLook(wall.kind(0), wall.seed(0))
  const { tones, accent, look } = MADE[made]
  const key: Record<string, string> = { ...tones, x: accent }
  return look.map(r => Array.from(r).map(k => key[k] ?? '.').join(''))
}
const tonesOf = (made: Material, kind: Block): Tones => (isStuff(made) ? MADE[made].tones : ROCK[kind])

// the blocks from x, with `shift` pixels added to every x; `skip` blocks are not drawn
function drawWall(c: Canvas, wall: Wall, shift: number, skip: (j: number) => boolean = () => false) {
  const w = c[0]!.length
  for (let j = 0; blockX(j, shift) < w; j++) {
    const x = blockX(j, shift)
    if (!skip(j) && x + BLOCK > 0) stamp(c, x, TOP, blockLook(wall.kind(j), wall.seed(j)))
  }
}

function drawGround(c: Canvas) {
  for (let x = 0; x < c[0]!.length; x++) put(c, x, GROUND, x % 7 === 3 ? 'D' : x % 3 === 0 ? 'U' : 'u')
}

// a soft shadow on the ground: darkest in the middle
function shadow(c: Canvas, from: number, to: number) {
  for (let x = from; x <= to; x++) put(c, x, GROUND, x === from || x === to ? '6' : '5')
}

// the ground, the shadow of whoever stands on it, and the wall with its front block `up` pixels off the floor
function drawWorld(c: Canvas, wall: Wall, up = 0) {
  drawGround(c)
  drawWall(c, wall, 0, j => j === 0)
  stamp(c, FRONT, TOP - up, frontLook(wall))
}

// ---- the acts ----

function rest(c: Canvas, a: Canvas, wall: Wall, skin: Skin) {
  drawWorld(c, wall)
  shadow(c, 0, 10)
  skin.draw(a, { lift: 0, eyes: 'shut', lamp: 0, tail: 1 })
  pickUpright(a, skin, 3)
  stamp(a, 15, 1, ['zzz', '..z', '.z.', 'zzz'])
}

// the sparks off the block where the pick strikes
function sparks(c: Canvas) {
  put(c, FRONT + 1, TOP - 1, 'L'); put(c, FRONT + 3, TOP - 2, 'W'); put(c, FRONT + 4, TOP, 'L')
}

// the pale blue light a crystal breathes out, on the empty pixels around it
function glow(c: Canvas, wall: Wall, f: number) {
  if (wall.made !== 'crystal') return
  const spots = [[12, 6], [13, 4], [14, 3], [16, 4], [15, 2], [17, 3], [12, 4], [16, 2]] as const
  spots.forEach(([x, y], k) => { if (mod(k + f, 4) === 0 && clear(c, x, y)) put(c, x, y, '/') })
}

// Claude is working and no tool has finished yet: the miner keeps at it, two strikes a loop, and the block holds.
// Breaking is left to the acts, so a real read still looks different from the wait for one.
const STRIKE = ['ready', 'raised', 'swing', 'hit', 'swing', 'ready'] as const
const LAMP = [2, 3, 3, 3, 2, 2, 2, 3, 3, 3, 2, 2]
function wait(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  drawWorld(c, wall)
  shadow(c, 0, 10)
  const move = STRIKE[f % STRIKE.length]!
  skin.draw(a, { lift: 0, eyes: f === 11 ? 'shut' : 'open', lamp: LAMP[f]!, tail: Math.floor(f / 2) % 3 })
  if (move === 'ready') pickUpright(a, skin, 2)
  else if (move === 'raised') pickUpright(a, skin, 1)
  else if (move === 'swing') pickSwing(a, skin)
  else {
    pickHit(a, skin)
    sparks(c)
  }
  glow(c, wall, f)
}

// a big question mark: it is your turn
const QUESTION: readonly string[] = [
  '.QQQP.',
  'QQ..QP',
  '...QQP',
  '..QP..',
  '..QP..',
  '......',
  '..QP..',
]
function ask(c: Canvas, a: Canvas, wall: Wall, skin: Skin) {
  drawWorld(c, wall)
  shadow(c, 0, 9)
  skin.draw(a, { lift: 0, eyes: 'open', lamp: 1, tail: 2 })
  // the pick is put down while it waits
  dots(c, 'x', [[9, 8]])
  dots(c, 'w', [[10, 8], [11, 8]])
  dots(c, 'm', [[12, 7]])
  dots(c, 'M', [[12, 8], [11, 7]])
  stamp(c, 9, 0, QUESTION)
}

// sitting and thinking: the bubbles rise into a cloud, the dots go round, and then comes the idea
const CLOUD: readonly string[] = ['..99999..', '.9999999.', '999999990', '.0000000.']
const PUFF: readonly string[] = ['.999.', '99990', '.000.']
const DOTS = [0, 0, 1, 1, 2, 2, 3, 3, 0, 1, 2, 3]
function think(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin, sit: boolean) {
  drawWorld(c, wall)
  shadow(c, 0, sit ? 10 : 9)
  const idea = f >= 16 && f <= 21
  skin.draw(a, {
    lift: 0, sit,
    eyes: idea ? 'glad' : f === 9 ? 'shut' : 'open',
    lamp: idea ? 3 : f % 8 < 4 ? 1 : 2,
    tail: [1, 1, 0, 0, 1, 1, 2, 2][f % 8]!,
  })
  glow(c, wall, f)
  put(c, 9, 5, '0')
  if (f >= 2) stamp(c, 10, 3, ['99', '90'])
  if (f === 4 || f === 22) stamp(c, 13, 0, PUFF)
  if (f < 5 || f > 21) return
  stamp(c, 11, 0, CLOUD)
  if (f < 16) {
    for (let k = 0; k < DOTS[f - 4]!; k++) put(c, 13 + 2 * k, 2, 'I')
    return
  }
  if (!idea) return
  // the spark: a bright heart, rays that turn between the straight and the slanted
  stamp(c, 14, 0, ['.....', '.....', '.....'])
  const straight = f % 2 === 0
  dots(c, straight ? 'Q' : 'P', straight ? [[15, 0], [13, 2], [17, 2], [15, 3]] : [[13, 0], [17, 0], [13, 3], [17, 3]])
  dots(c, 'Q', [[15, 1], [14, 2], [16, 2]])
  dots(c, f === 16 ? 'O' : 'L', [[15, 2]])
  if (f >= 18 && f <= 19) dots(c, 'L', [[20, 1], [10, 0]])
}

// a long turn: it sits, the pick leans on the wall, it wipes its brow and lets out a long breath
const WIPE = [7, 6, 5, 4, 3, 2, 3, 4, 5, 6]
function tired(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin, sit: boolean) {
  drawWorld(c, wall)
  shadow(c, 0, sit ? 10 : 9)
  const wiping = f >= 6 && f < 16
  skin.draw(a, { lift: 0, sit, eyes: f < 18 ? 'shut' : 'open', lamp: f === 5 || f === 11 || f === 13 ? 0 : 1, tail: f < 18 ? 1 : 0 })
  // the pick leaning against the wall
  line(c, 10, 8, 13, 4, 'w')
  line(c, 11, 3, 15, 5, 'm')
  dots(c, 'M', [[11, 4], [15, 6]])
  // the drop of sweat that runs down, first in front of the face and later behind it
  const drop = (x: number, t: number) => {
    const y = 3 + Math.floor(t / 2)
    put(c, x, y, ',')
    put(c, x, y + 1, '<')
  }
  if (f < 6) drop(9, f)
  if (f >= 10 && f < 16) drop(0, f - 10)
  if (wiping && sit) {
    const x = WIPE[f - 6]!
    line(a, 8, 7, x + 1, 6, skin.limb)
    dots(a, skin.paw, [[x, 4], [x + 1, 4], [x, 5]])
    dots(a, skin.limb, [[x + 1, 5]])
  }
  // the sigh: a puff that leaves the nose, grows, and thins out on its way up
  if (f >= 16) {
    const t = f - 16
    const puff: readonly (readonly string[])[] = [['z'], ['zz'], ['.z', 'zz'], ['zz', 'z.'], ['z.z'], ['.z'], [], []]
    const at = [[9, 7], [9, 6], [9, 5], [9, 4], [8, 3], [9, 2], [9, 1], [9, 1]][t]!
    stamp(c, at[0]!, at[1]!, puff[t]!)
  }
  glow(c, wall, f)
}

// writing the answer: a tall tablet, chisel and mallet; a line of letters is cut, then the writing moves up
function carve(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  drawGround(c)
  drawWall(c, wall, 0, j => j === 0)
  shadow(c, 0, 9)
  const t = tonesOf(wall.made, wall.kind(0))
  const ink = isStuff(wall.made) ? MADE[wall.made].accent : t.e
  // the tablet: a lit top and left side, a shaded right side
  stamp(c, 11, 2, [`.${t.l.repeat(4)}.`, ...Array.from({ length: 6 }, () => `${t.l}${t.b.repeat(4)}${t.d}`)])
  const word = [12, 13, 15]
  const write = (row: number, n: number) => word.slice(0, n).forEach(x => put(c, x, row, ink))
  const scroll = f >= 10 ? f - 9 : 0
  const written = f >= 10 ? 3 : Math.floor((f + 2) / 3)
  if (scroll < 2) write(3 - scroll, 3)
  write(5 - scroll, 3)
  write(7 - scroll, written)
  const tap = f === 1 || f === 4 || f === 7
  skin.draw(a, { lift: 0, eyes: f === 9 ? 'shut' : 'open', lamp: tap ? 3 : 2, tail: Math.floor(f / 3) % 2 })
  // the chisel, its point at the letter that is being cut
  const tip = word[Math.min(2, Math.floor(Math.max(0, f - 1) / 3))]!
  const at = f >= 10 ? 11 : tip
  line(a, 9, 5, at - 1, 6, 'M')
  put(a, at - 1, 6, 'm')
  arm(a, skin, 9, 6)
  // the mallet in the other paw: up, then down on the chisel
  const head = tap ? 3 : f % 3 === 0 ? 1 : 2
  stamp(a, 9, head, ['ww', 'xx'])
  line(a, 8, head + 2, 8, 6, 'x')
  if (tap) dots(c, 'W', [[at + 1, 5]])
  if (f === 2 || f === 5 || f === 8) dots(c, t.l, [[at + 1, 4], [at, 2]])
}

// preparing what to write: a blueprint is unrolled, looked over under the lamp, and rolled up again
const SHEET: readonly string[] = ['KKKKKKKK', 'KNNNNKNK', 'KNKKNKNK', 'KNNNNKKK']
const UNROLLED = [1, 2, 3, 5, 6, 7, 8, 8, 8, 8, 8, 8, 6, 4, 2, 1]
function plan(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  drawWorld(c, wall)
  shadow(c, 0, 9)
  const w = UNROLLED[f]!
  skin.draw(a, { lift: 0, eyes: f === 13 ? 'shut' : 'open', lamp: w === 8 ? 3 : 2, tail: Math.floor(f / 4) % 2 })
  stamp(a, 10, 1, SHEET.map(r => r.slice(0, w)))
  // the two rolls: one in the paw, one that runs
  for (const x of [9, 10 + w]) stamp(a, x, 1, ['X', 'X', 'X', 'Z'])
  line(a, 8, 7, 9, 5, skin.limb)
  dots(a, skin.paw, [[9, 4]])
  // the light of the lamp going over the lines
  if (w === 8) {
    const x = 11 + (f - 6)
    dots(a, 'L', [[x, f % 2 === 0 ? 2 : 3]])
    put(a, x, 4, 'N')
  }
  glow(c, wall, f)
}

// reading and searching: a magnifying glass goes over the block, and glints
const LENS: readonly (readonly [number, number])[] = [
  [12, 4], [13, 4], [14, 4], [15, 4], [15, 5], [16, 5], [15, 5], [14, 5], [14, 4], [13, 4], [12, 4], [12, 4],
]
function inspect(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  drawWorld(c, wall)
  shadow(c, 0, 9)
  const [x, y] = LENS[f]!
  skin.draw(a, { lift: 0, eyes: f === 11 ? 'shut' : 'open', lamp: 2, tail: Math.floor(f / 3) % 2 })
  // what is under the glass is seen larger and lighter; over the empty air it is pale blue
  const light = tonesOf(wall.made, wall.kind(0)).l
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const under = c[y + dy]?.[x + dx]
      if (under !== undefined) put(a, x + dx, y + dy, under === '.' ? '`' : light)
    }
  }
  // the rim: brass, darker on the lower right
  for (let k = -1; k <= 1; k++) {
    put(a, x + k, y - 2, '"'); put(a, x - 2, y + k, '"')
    put(a, x + k, y + 2, "'"); put(a, x + 2, y + k, "'")
  }
  // the glint goes round the upper left of the glass
  const [gx, gy] = ([[-1, -1], [0, -1], [-1, 0], [-1, -1]] as const)[f % 4]!
  put(a, x + gx, y + gy, 'W')
  if (f === 5 || f === 6) dots(a, 'W', f === 5 ? [[x + 3, y - 3]] : [[x + 3, y - 4], [x + 3, y - 2], [x + 2, y - 3], [x + 4, y - 3], [x + 3, y - 3]])
  // the handle down to the paw
  const paw = Math.min(8, y + 3)
  line(a, x - 2, y + 2, 9, paw, 'x')
  arm(a, skin, 9, paw)
}

// reaching out to the web: a drill pushes into the crystal and the signal goes out in rings
const PUSH = [0, 1, 2, 2, 0, 1, 2, 2]
function drill(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  drawWorld(c, wall)
  shadow(c, 0, 10)
  const push = PUSH[f]!
  skin.draw(a, { lift: 0, eyes: 'open', lamp: 3, tail: f % 2 })
  const x = 8 + push
  stamp(a, x, 5, ['OOOM', "O''M", '.x.M'])
  // the bit turns: light and dark change places along it
  const turn = f % 2 === 0
  dots(a, turn ? 'W' : 'M', [[x + 4, 6]])
  dots(a, turn ? 'M' : 'W', [[x + 5, 6]])
  arm(a, skin, x, 7)
  if (push === 2) dots(c, '/', turn ? [[x + 3, 4], [x + 2, 8]] : [[x + 2, 4], [x + 3, 8]])
  // two rings, half a loop apart, growing into the sky
  for (const start of [0, 4]) {
    const age = mod(f + start, 8)
    const radius = 2.5 + age * 0.9
    for (let y = 0; y < TOP + 1; y++) {
      for (let cx = 9; cx <= 24; cx++) {
        const dx = cx - 14, dy = y - 6
        if (dy <= -2 && Math.abs(dx) <= -dy * 1.7 && Math.abs(Math.hypot(dx, dy) - radius) < 0.5 && clear(c, cx, y)) put(c, cx, y, age < 4 ? '<' : '9')
      }
    }
  }
  glow(c, wall, f)
}

// writing files: a mallet knocks a new block into place from above, and the dust flies
const MALLET: readonly (readonly [number, number])[] = [[9, 1], [9, 1], [11, 1], [12, 3], [11, 2], [10, 2]]
const RAISED = [1, 1, 1, 0, 0, 1]
function build(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  const step = f % 6, up = RAISED[step]!
  drawWorld(c, wall, up)
  shadow(c, 0, 10)
  if (up) for (let x = FRONT; x < FRONT + BLOCK; x++) put(c, x, GROUND - 1, x % 2 === 0 ? 'H' : 'M')
  skin.draw(a, { lift: 0, eyes: step === 3 ? 'shut' : 'open', lamp: step === 3 ? 3 : 2, tail: Math.floor(f / 3) % 2 })
  const [x, y] = MALLET[step]!
  // every second knock lands a little further along
  const hx = x + (step === 3 && f >= 6 ? 1 : 0)
  line(a, 9, 6, hx + 2, y + 2, 'M')
  stamp(a, hx, y, ['Hwww', 'wxxx'])
  arm(a, skin, 9, 6)
  if (step === 3) dots(c, 'H', [[FRONT - 1, 8], [FRONT + 4, 8], [FRONT + 4, 7]])
  if (step === 4) dots(c, 'H', [[FRONT - 2, 7], [FRONT - 1, 8], [FRONT + 4, 7], [FRONT + 5, 8], [FRONT + 5, 6]])
  if (step === 5) dots(c, 'S', [[FRONT - 2, 6], [FRONT + 6, 6], [FRONT + 5, 4]])
  if (step === 3) dots(c, 'W', [[FRONT + 4, TOP - 1], [FRONT + (f >= 6 ? 5 : -1), TOP - 3]])
  glow(c, wall, f)
}

// a command is running: it holds a lit stick and watches the fuse, which sputters and smokes
const BURNING: readonly (readonly (readonly [number, number, string])[])[] = [
  [[13, 2, 'L'], [13, 1, 'O'], [14, 2, 'O']],
  [[13, 2, 'W'], [13, 1, 'L'], [12, 2, 'L'], [14, 2, 'L']],
  [[13, 2, 'O'], [14, 1, 'L'], [13, 3, 'R']],
  [[13, 2, 'W'], [13, 1, 'L'], [13, 0, 'O'], [14, 3, 'O']],
]
function fuse(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  drawWorld(c, wall)
  shadow(c, 0, 10)
  skin.draw(a, { lift: 0, eyes: f === 6 ? 'shut' : 'open', lamp: 1, tail: f % 4 < 2 ? 0 : 2 })
  // the stick, round: lit on the left, a pale band
  for (const y of [4, 5, 6, 7]) stamp(a, 10, y, [y === 5 ? 'HH' : 'RB'])
  arm(a, skin, 9, 6)
  dots(a, skin.paw, [[10, 6]])
  // the fuse: its twist runs down towards the stick
  const cord: readonly (readonly [number, number])[] = [[11, 3], [11, 2], [12, 2]]
  cord.forEach(([x, y], i) => put(a, x, y, mod(i + f, 2) === 0 ? 'w' : 'x'))
  for (const [x, y, k] of BURNING[f % 4]!) put(c, x, y, k)
  // sparks thrown off, further each frame
  const s = f % 4
  dots(c, s < 2 ? 'L' : 'O', [[14 + s, 2 - Math.min(2, s)], [12 - Math.floor(s / 2), Math.max(0, 1 - Math.floor(s / 2))], [15 + Math.floor(s / 2), 3 + Math.floor(s / 2)]])
  // smoke drifting off to the right
  for (const start of [0, 4]) {
    const t = mod(f + start, 8)
    dots(c, 'S', [[15 + Math.floor(t / 2), t < 4 ? 1 : 0]])
  }
}

// someone else is at work too: a young one stands on the wall and taps away, much faster than the old one
function helper(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  drawWorld(c, wall)
  shadow(c, 0, 10)
  const move = ['ready', 'ready', 'ready', 'raised', 'raised', 'swing', 'hit', 'swing', 'ready', 'ready', 'ready', 'ready'][f]!
  skin.draw(a, { lift: 0, eyes: f === 1 ? 'shut' : 'open', lamp: 2, tail: Math.floor(f / 2) % 3 })
  if (move === 'raised') pickUpright(a, skin, 1)
  else if (move === 'swing') pickSwing(a, skin)
  else if (move === 'hit') { pickHit(a, skin); sparks(c) }
  else pickUpright(a, skin, 2)
  // the little one and its little pick, on top of the wall: it does not hop when the old one does
  const beat = f % 4
  stamp(c, 18, 0, skin.small)
  if (beat < 2) {
    line(c, 24, 1, 24, 3, 'w')
    dots(c, 'm', [[23, 1], [24, 0], [25, 1]])
  } else if (beat === 2) {
    line(c, 24, 3, 25, 2, 'w')
    dots(c, 'm', [[24, 1], [25, 1], [26, 2], [26, 3]])
  } else {
    line(c, 24, 3, 25, 3, 'w')
    dots(c, 'm', [[26, 2], [26, 3], [26, 4]])
    dots(c, 'L', [[25, 4], [27, 3]])
    dots(c, 'W', [[27, 1]])
  }
  dots(c, skin.paw, [[23, 3]])
  glow(c, wall, f)
}

function dig(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  const front = wall.kind(0)
  drawGround(c)
  shadow(c, 0, 10)
  drawWall(c, wall, 0, j => j === 0)
  // the front block: whole, cracked, cracked and shaken, then only crumbs
  if (f <= 4) {
    const dx = f === 4 ? 1 : 0
    stamp(c, FRONT + dx, TOP, frontLook(wall))
    const crack = f === 3 ? CRACKS[0] : f === 4 ? CRACKS[1] : []
    for (const [cx, cy] of crack ?? []) put(c, FRONT + dx + cx, TOP + cy, 'C')
  } else {
    const { b, l, d } = tonesOf(wall.made, front)
    const bits: readonly (readonly [number, number, string])[] = [
      [0, 3, b], [1, 3, d], [2, 3, b], [3, 3, l], [1, 2, b], [2, 2, d], [0, 0, l], [3, 1, b], [1, 0, d],
    ]
    for (const [cx, cy, k] of bits) put(c, FRONT + cx, TOP + cy, k)
  }
  const eyes: Eyes = f === 3 || f === 4 ? 'shut' : 'open'
  skin.draw(a, { lift: 0, eyes, lamp: 2, tail: f % 2 })
  if (f === 0) pickUpright(a, skin, 2)
  else if (f === 1) pickUpright(a, skin, 1)
  else if (f === 2 || f === 4) pickSwing(a, skin)
  else if (f === 3) pickHit(a, skin)
  else pickUpright(a, skin, 3)
  if (f === 3) sparks(c)
}

function place(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  drawGround(c)
  shadow(c, 0, 9)
  const fresh = blockAt(wall.mined)
  // the wall makes room (it gets one block longer at its front), then the block comes down into the gap
  const shift = [0, 0, 2, 4, 4][f]!
  // every block has the number it will have in the next scene from the first frame, so its look never changes in the middle of the act
  drawWall(c, { ...wall, seed: j => wall.seed(j) + 2 }, shift)
  const look = frontLook({ ...wall, kind: () => fresh, seed: () => wall.seed(0) + 1 })
  const at = [[9, 4], [9, 1], [11, 1], [FRONT, 1], [FRONT, TOP]][f]!
  stamp(f < 3 ? a : c, at[0]!, at[1]!, look)
  skin.draw(a, { lift: 0, eyes: 'open', lamp: 2, tail: f % 2 })
  // the paws hold the block, then let go
  const paw = (x: number, y: number) => put(a, x, y, skin.limb)
  if (f === 0) { paw(8, 6); paw(8, 7) }
  else if (f === 1) { paw(8, 3); paw(8, 4) }
  else if (f === 2) { paw(9, 2); paw(10, 2) }
  if (f === 4) for (const [dx, dy, k] of [[-1, 3, 'S'], [-2, 3, 'S'], [-1, 2, 'S']] as const) put(c, FRONT + dx, TOP + dy, k)
}

// the flash: rings of colour around the stick that grow and then thin out
function flash(c: Canvas, f: number) {
  const rings: Record<number, readonly (readonly [number, string])[]> = {
    3: [[1.5, 'W'], [2.5, 'L']],
    4: [[2.4, 'W'], [3.5, 'L'], [4.5, 'O']],
    5: [[3.2, 'W'], [4.4, 'L'], [5.4, 'O'], [6.2, 'R']],
  }
  const set = rings[f] ?? []
  const reach = (set[set.length - 1]?.[0] ?? 0) + 2
  for (let y = FLASH_AT.y - Math.ceil(reach); y <= FLASH_AT.y + reach; y++) {
    for (let x = FLASH_AT.x - Math.ceil(reach); x <= FLASH_AT.x + reach; x++) {
      const dx = x - FLASH_AT.x, dy = y - FLASH_AT.y
      // a star: the four points reach a little further than the ring
      const r = Math.hypot(dx, dy) - (dx === 0 || dy === 0 ? 1.6 : 0)
      const ring = set.find(([limit]) => r <= limit)
      if (ring) put(c, x, y, ring[1])
    }
  }
}

const FUSE: readonly (readonly [number, number])[] = [[10, 4], [11, 3], [11, 2], [12, 1]]
// speed of the flying pieces: x, y, big or small
const PIECES: readonly (readonly [number, number, boolean])[] = [
  [-2, -2.2, true], [2.4, -3, true], [4.2, -1.6, true], [6, -2.4, true], [1, -1, false], [7, -0.8, false],
  [-3.2, -0.8, false], [3.4, -3.6, false], [5, 0.2, true], [-0.6, -3.6, false], [8.5, -1.4, false],
  [2, -4.6, false], [-1.4, -1.8, false], [6.4, -3.6, false],
]

function boom(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  drawGround(c)
  shadow(c, 0, 9)
  // the two blocks the blast takes go at f5; the rest slides up to the cat, and is in place at the last frame
  const shift = f <= 5 ? 0 : f === 6 ? -4 : -8
  drawWall(c, wall, shift, j => (f >= 5 && j < 2) || (f < 5 && j === 0))
  if (f < 5) stamp(c, FRONT, TOP, frontLook(wall))
  skin.draw(a, { lift: 0, eyes: f < 2 ? 'open' : 'shut', lamp: 3, tail: f % 3 })
  if (f < 3) {
    // the stick stands in front of the cat, the fuse burns down towards it
    for (const y of [5, 6, 7, 8]) { put(c, 10, y, y === 6 ? 'H' : 'B'); put(c, 11, y, y === 6 ? 'H' : 'B') }
    const len = [4, 3, 1][f]!
    FUSE.slice(0, len).forEach(([x, y], i) => put(c, x, y, i === len - 1 ? (f === 1 ? 'L' : 'O') : 'x'))
    if (f === 0) put(c, 13, 0, 'L')
  }
  flash(c, f)
  if (f >= 5) {
    // the block in front flies apart in what it was made of, the one behind it in its own colours
    const stuff = [tonesOf(wall.made, wall.kind(0)), ROCK[wall.kind(1)]]
    const t = f - 4 // 1, 2, 3 after the flash began to fade
    PIECES.forEach(([vx, vy, big], i) => {
      const x = Math.round(FLASH_AT.x + vx * t), y = Math.round(FLASH_AT.y + vy * t + 0.9 * t * t)
      const k = stuff[i % 3 === 1 ? 1 : 0]!
      const key = i % 3 === 0 ? k.l : k.b
      put(c, x, y, key)
      if (big) { put(c, x + 1, y, key); put(c, x, y + 1, k.d); put(c, x + 1, y + 1, k.d) }
    })
  }
  if (f >= 6) for (const [dx, dy] of f === 6 ? [[-1, -1], [1, -3]] as const : [[-1, -3], [1, -5], [0, -7]] as const) put(c, FLASH_AT.x + dx, FLASH_AT.y + dy, 'S')
}

const JUMP = [0, 1, 1, 0, 0, 1, 1, 0, 0, 0]
function win(c: Canvas, a: Canvas, wall: Wall, f: number, hop: number, skin: Skin) {
  drawWorld(c, wall)
  // the jump and a hop share the one row of head room above the cat
  const lift = Math.max(0, Math.min(JUMP[f]!, 1 - hop))
  // in the air its shadow is smaller
  if (lift + hop > 0) shadow(c, 2, 8)
  else shadow(c, 0, 10)
  skin.draw(a, { lift, eyes: 'glad', lamp: 3, tail: f % 3 })
  pickUpright(a, skin, 1 - lift, lift)
  // a few sparks twinkle beside the raised pick: nothing, a dot, a little cross, a white dot, an orange one
  const spots = [[15, 1], [18, 3], [20, 1], [23, 3], [16, 4]] as const
  spots.forEach(([x, y], k) => {
    const phase = (f + 2 * k) % 5
    if (phase === 1) put(c, x, y, 'L')
    else if (phase === 2) {
      put(c, x, y, 'W')
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) put(c, x + dx, y + dy, 'L')
    } else if (phase === 3) put(c, x, y, 'W')
    else if (phase === 4) put(c, x, y, 'O')
  })
}

// ---- no connection ----

// Claude cannot be reached: the wall steps back, and where it stood there is a cable that has come apart. The miner
// holds the plug and tries to get it into the socket, under a sign with the signal.
const FAR = 16 // how far the wall steps back
const SIGN_X = 15
// the signal as a fan: 1 the dot, 2 the middle arc, 3 the outer one
const SIGNAL: readonly string[] = [
  '..3333333..',
  '33.......33',
  '...22222...',
  '..2.....2..',
  '....111....',
]
const CROSS: readonly string[] = ['R...R', '.R.R.', '..R..', '.R.R.', 'R...R']
const CROSS_AT = { x: 23, y: 1 }
// the plug with its two long prongs to the right, and the socket with its two holes to the left
const PLUG: readonly string[] = ['<<mm', '>>..', '>>mm']
const SOCKET: readonly string[] = ['Cm<', 'mm>', 'Cm>']
const SOCKET_X = 16
// the cable that comes from outside: from the back of the socket down to the floor, then along it into the wall
function cable(c: Canvas, end: number) {
  const x0 = SOCKET_X + 3
  dots(c, '<', [[x0, TOP + 1], [x0 + 1, TOP + 2]])
  for (let x = x0 + 2; x < Math.min(c[0]!.length, end - 1); x++) put(c, x, GROUND - 1, '<')
  if (end <= c[0]!.length) dots(c, '<', [[end - 1, TOP + 2], [end, TOP + 1]])
}

// the arcs up to `lit` in one colour, those beyond it in another; '.' leaves them out
function signal(c: Canvas, lit: number, on: string, off: string) {
  SIGNAL.forEach((row, y) => Array.from(row).forEach((k, x) => {
    if (k === '.') return
    const key = Number(k) <= lit ? on : off
    if (key !== '.') put(c, SIGN_X + x, y, key)
  }))
}

// the red cross at the corner of the sign, with a clear edge so that the two never merge
function cross(c: Canvas) {
  const marks = CROSS.flatMap((row, dy) => Array.from(row).flatMap((k, dx) => (k === 'R' ? [[CROSS_AT.x + dx, CROSS_AT.y + dy] as const] : [])))
  for (const [x, y] of marks) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) if (c[y + dy]?.[x + dx] !== undefined) put(c, x + dx, y + dy, '.')
  dots(c, 'R', marks)
}

// the ground, the wall further off, and the cable that runs from it to the socket
function drawBroken(c: Canvas, wall: Wall) {
  drawGround(c)
  drawWall(c, wall, FAR)
  shadow(c, 0, 10)
  cable(c, FRONT + FAR)
  stamp(c, SOCKET_X, TOP, SOCKET)
}

// the miner holding the plug, `push` pixels nearer the socket
function holdPlug(a: Canvas, skin: Skin, push: number, look: Omit<Look, 'lift'>) {
  skin.draw(a, { lift: 0, ...look })
  arm(a, skin, 9, 7)
  stamp(a, 10 + push, TOP, PLUG)
  // its cable hangs down behind the hand
  dots(a, '>', [[10 + push, GROUND - 1]])
  dots(a, skin.paw, [[10 + push, 7]])
}

// how far the plug is pushed at each frame: 2 is up against the socket, -1 has given up and sat down
const TRIES = [0, 0, 0, 0, 1, 1, 2, 2, 1, 0, 0, 0, 1, 2, 2, 1, 0, -1, -1, -1, -1, -1, -1, 0]

function offline(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin, sit: boolean) {
  drawBroken(c, wall)
  const push = TRIES[f]!
  if (push < 0) {
    // the plug lies on the ground; a drop of sweat
    skin.draw(a, { lift: 0, sit, eyes: f < 21 ? 'shut' : 'open', lamp: 0, tail: 1 })
    stamp(a, 10, TOP + 1, PLUG)
    const y = 2 + Math.floor((f - 17) / 2)
    dots(a, ',', [[9, y]])
    dots(a, '<', [[9, y + 1]])
  } else {
    holdPlug(a, skin, push, { eyes: push === 2 || f === 10 ? 'shut' : 'open', lamp: push === 2 ? 3 : 2, tail: Math.floor(f / 4) % 2 })
    // it sparks, and does not take
    if (push === 2) dots(c, f % 2 === 0 ? 'W' : 'L', [[15, 4], [14, 3], [16, 3]])
    if (f === 8 || f === 15) dots(c, 'O', [[14, 4], [16, 4]])
  }
  // the signal is gone; now and then even its outline breaks up
  signal(c, f === 11 || f === 23 ? 2 : 3, '|', '|')
  cross(c)
}

// a request is being tried again: the same cable, pushed at steadily, and the signal searched for arc by arc
const PUSHES = [0, 0, 1, 1, 2, 2, 1, 1, 0, 0, 1, 1, 2, 2, 1, 1]
function retry(c: Canvas, a: Canvas, wall: Wall, f: number, skin: Skin) {
  drawBroken(c, wall)
  const push = PUSHES[f]!
  holdPlug(a, skin, push, { eyes: f === 7 ? 'shut' : 'open', lamp: push === 2 ? 3 : 2, tail: Math.floor(f / 4) % 2 })
  if (push === 2) dots(c, f % 2 === 0 ? 'W' : 'L', [[15, 4]])
  signal(c, 1 + (Math.floor(f / 4) % 3), 'Q', 'S')
}

// ---- from the scene to the picture ----

const isAct = (a: unknown): a is Act => typeof a === 'string' && Object.prototype.hasOwnProperty.call(LENGTH, a)
// the acts that go round for as long as the work does; the others play once
const LOOPS: readonly Act[] = ['wait', 'think', 'carve', 'plan', 'inspect', 'drill', 'build', 'fuse', 'helper', 'offline', 'retry']

export function drawScene(s: Scene, columns: number, hop = 0, miner: Miner = 'cat'): Run[][] {
  const w = Number.isFinite(columns) ? Math.min(MAX_COLUMNS, Math.max(0, Math.trunc(columns))) : 0
  const c = canvas(w)
  try {
    paint(c, s, Number.isFinite(hop) ? Math.min(8, Math.max(0, Math.trunc(hop))) : 0, miner === 'crab' ? SKINS.crab : SKINS.cat)
  } catch {
    // the picture is a decoration: whatever went wrong, the rows keep their size
  }
  return drawPixels(c.map(r => r.join('')), PALETTE)
}

function paint(c: Canvas, s: Scene, hop: number, skin: Skin) {
  const act: Act = isAct(s?.act) ? s.act : 'rest'
  const length = LENGTH[act]
  const raw = Number.isFinite(s?.frame) ? Math.trunc(s.frame) : 0
  const f = LOOPS.includes(act) ? mod(raw, length) : Math.min(length - 1, Math.max(0, raw))
  const mined = Number.isFinite(s?.mined) ? Math.trunc(s.mined) : 12
  const list: unknown = Array.isArray(s?.wall) ? s.wall : []
  const wall: Wall = {
    // a block the scene does not hold (the wall is longer than 12 on a wide screen, or damaged) is what the scene would add
    kind: j => {
      const b = (list as unknown[])[j]
      return isBlock(b) ? b : blockAt(mined - 12 + j)
    },
    seed: j => mined - 12 + j,
    mined,
    made: isStuff(s?.material) ? s.material : 'rock',
  }
  // the world first, the miner and what it holds on top of it: a hop lifts only those
  const actor = canvas(c[0]!.length)
  // a click on a sitting miner makes it spring to its feet
  const sit = hop === 0
  if (act === 'rest') rest(c, actor, wall, skin)
  else if (act === 'ask') ask(c, actor, wall, skin)
  else if (act === 'wait') wait(c, actor, wall, f, skin)
  else if (act === 'think') think(c, actor, wall, f, skin, sit)
  else if (act === 'tired') tired(c, actor, wall, f, skin, sit)
  else if (act === 'carve') carve(c, actor, wall, f, skin)
  else if (act === 'plan') plan(c, actor, wall, f, skin)
  else if (act === 'inspect') inspect(c, actor, wall, f, skin)
  else if (act === 'drill') drill(c, actor, wall, f, skin)
  else if (act === 'build') build(c, actor, wall, f, skin)
  else if (act === 'fuse') fuse(c, actor, wall, f, skin)
  else if (act === 'helper') helper(c, actor, wall, f, skin)
  else if (act === 'dig') dig(c, actor, wall, f, skin)
  else if (act === 'place') place(c, actor, wall, f, skin)
  else if (act === 'boom') boom(c, actor, wall, f, skin)
  else if (act === 'offline') offline(c, actor, wall, f, skin, sit)
  else if (act === 'retry') retry(c, actor, wall, f, skin)
  else win(c, actor, wall, f, hop, skin)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < actor[y]!.length; x++) if (actor[y]![x] !== '.') put(c, x, y - hop, actor[y]![x]!)
  }
}
