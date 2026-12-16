// The colours everything the mod draws is painted with. A palette names what each colour is for, never where it is
// used, so one change of palette repaints the panel, the band, the menus and the picture behind them together.
// Pure: no JSX and no `$`.
import type { Lang } from './i18n'

export const PALETTE_IDS = ['masaustu', 'gece', 'orman', 'magara', 'gunbatimi', 'kagit', 'claude-code'] as const
export type PaletteId = (typeof PALETTE_IDS)[number]
export const DEFAULT_PALETTE: PaletteId = 'masaustu'

// As the setting names them. Up to 0.20 it held the ids above; those are still understood.
export const PALETTE_OPTIONS = { desktop: 'masaustu', night: 'gece', forest: 'orman', cave: 'magara', sunset: 'gunbatimi', paper: 'kagit', 'claude-code': 'claude-code' } as const satisfies Record<string, PaletteId>
export const paletteOption = (id: PaletteId): string => Object.entries(PALETTE_OPTIONS).find(([, own]) => own === id)![0]
/** null: nothing was chosen, or nothing that is known. */
export const paletteOf = (option: unknown): PaletteId | null =>
  typeof option !== 'string' ? null : Object.hasOwn(PALETTE_OPTIONS, option) ? PALETTE_OPTIONS[option as keyof typeof PALETTE_OPTIONS] : isPaletteId(option) ? option : null

// the tabs of the panel, and the small chat that opens beside them
export type TabHue = 'project' | 'outputs' | 'sites' | 'folders' | 'usage' | 'prompts' | 'settings' | 'mini'

// A colour is "#rrggbb" or the name of one in Claude Code's own theme.
export type Palette = {
  id: PaletteId
  name: Readonly<Record<Lang, string>>
  note: Readonly<Record<Lang, string>> // what it is like, in a few words
  scheme: 'dark' | 'light' | 'any' // the terminal background it is made for
  accent: string // what is chosen, what a pointer lights up
  accent2: string // a second voice beside it
  border: string // the panel's frame
  title: string // headings
  text: string | undefined // plain words on the panel; undefined: the terminal's own
  muted: string // words that may be skipped
  track: string // the empty part of a bar, a line between two parts
  good: string
  warn: string
  bad: string
  info: string // buttons and links
  chipText: string // words on a filled chip
  card: string | undefined // the ground of a card lying on the panel
  panel: string | undefined // the ground of the panel; undefined: none, the terminal shows
  plan: string // plan mode
  edits: string // "accept edits", and Remote Control while it is connected
  bars: { context: string; five: string; week: string } // one colour for each measure while all is well
  tabs: Readonly<Record<TabHue, string | undefined>>
  sky: readonly [faint: string, soft: string, bright: string] // the marks behind everything, never as strong as a word
  isShallow?: true // made for a terminal of 256 colours
}

export const PALETTES: Readonly<Record<PaletteId, Palette>> = {
  // neutral greys and one warm colour, like the desktop app
  masaustu: {
    id: 'masaustu',
    name: { tr: 'Masaüstü', en: 'Desktop' },
    note: { tr: 'sade gri, mercan', en: 'quiet grey, coral' },
    scheme: 'dark',
    accent: '#e08562', accent2: '#e2b96f', border: '#57554e', title: '#eba487', text: '#ece9e2', muted: '#a9a69d', track: '#514f49',
    good: '#74c78c', warn: '#e6b45c', bad: '#f08a80', info: '#8caaf2', chipText: '#1f1f1e', card: '#2b2b29', panel: '#1f1f1e',
    plan: '#6cc5bd', edits: '#bda2f0',
    bars: { context: '#e08562', five: '#8caaf2', week: '#74c78c' },
    tabs: { project: '#e08562', outputs: '#e2b96f', sites: '#8caaf2', folders: '#74c78c', usage: '#6cc5bd', prompts: '#bda2f0', settings: '#bfb9a9', mini: '#eb9ab0' },
    sky: ['#474540', '#65625a', '#94796a'],
  },
  // deep blue with stars
  gece: {
    id: 'gece',
    name: { tr: 'Gece', en: 'Night' },
    note: { tr: 'lacivert, yıldızlı', en: 'deep blue, stars' },
    scheme: 'dark',
    accent: '#8fabff', accent2: '#f2d07f', border: '#42507f', title: '#f2d07f', text: '#e4e9f8', muted: '#9ca9ca', track: '#3c486f',
    good: '#82d3a4', warn: '#efc36d', bad: '#f78f99', info: '#79c5f2', chipText: '#12172a', card: '#202846', panel: '#151b2f',
    plan: '#6fd0cb', edits: '#bda7fb',
    bars: { context: '#8fabff', five: '#6fd0cb', week: '#bda7fb' },
    tabs: { project: '#8fabff', outputs: '#f2d07f', sites: '#79c5f2', folders: '#82d3a4', usage: '#6fd0cb', prompts: '#bda7fb', settings: '#aab6d6', mini: '#f2a3c4' },
    sky: ['#39456b', '#5d6c9c', '#b9a978'],
  },
  // moss and fireflies
  orman: {
    id: 'orman',
    name: { tr: 'Orman', en: 'Forest' },
    note: { tr: 'yosun, ateş böcekleri', en: 'moss, fireflies' },
    scheme: 'dark',
    accent: '#93cb7f', accent2: '#e8cb6b', border: '#46644e', title: '#cfe08f', text: '#e6eddf', muted: '#a1b3a3', track: '#3d5344',
    good: '#84d08f', warn: '#e8c060', bad: '#f0907f', info: '#83c8d6', chipText: '#141c17', card: '#23302a', panel: '#18211c',
    plan: '#74cdb6', edits: '#c3aeea',
    bars: { context: '#93cb7f', five: '#83c8d6', week: '#c3aeea' },
    tabs: { project: '#93cb7f', outputs: '#e8cb6b', sites: '#83c8d6', folders: '#d9b27c', usage: '#74cdb6', prompts: '#c3aeea', settings: '#b3bda9', mini: '#efa79a' },
    sky: ['#35493b', '#6d7442', '#d8c65a'],
  },
  // the miner's cave: violet rock, bright crystals
  magara: {
    id: 'magara',
    name: { tr: 'Mağara', en: 'Cave' },
    note: { tr: 'mor kaya, kristal', en: 'violet rock, crystals' },
    scheme: 'dark',
    accent: '#bd9bf8', accent2: '#72d8d4', border: '#584a7b', title: '#83dcd8', text: '#ece7f6', muted: '#b0a6c6', track: '#4a3f66',
    good: '#82d2a2', warn: '#f2b95c', bad: '#f78ba4', info: '#8fb8f5', chipText: '#1a1526', card: '#2b233c', panel: '#1d1829',
    plan: '#72d8d4', edits: '#d9a0ee',
    bars: { context: '#bd9bf8', five: '#72d8d4', week: '#ef9cc6' },
    tabs: { project: '#bd9bf8', outputs: '#f0c274', sites: '#8fb8f5', folders: '#82d2a2', usage: '#72d8d4', prompts: '#d9a0ee', settings: '#bbb1d0', mini: '#ef9cc6' },
    sky: ['#443a63', '#6a5c9a', '#62a7ab'],
  },
  // the last light: orange into pink
  gunbatimi: {
    id: 'gunbatimi',
    name: { tr: 'Gün batımı', en: 'Sunset' },
    note: { tr: 'turuncudan pembeye', en: 'orange into pink' },
    scheme: 'dark',
    accent: '#fa9870', accent2: '#f39ac0', border: '#74505f', title: '#f39ac0', text: '#f8eae4', muted: '#c2aaa9', track: '#5d434d',
    good: '#9fcf8c', warn: '#f5c467', bad: '#fb8b8b', info: '#a8b4f5', chipText: '#25181e', card: '#39272f', panel: '#271b21',
    plan: '#86ccc4', edits: '#d3a6f0',
    bars: { context: '#fa9870', five: '#f39ac0', week: '#b7a4f2' },
    tabs: { project: '#fa9870', outputs: '#f5c467', sites: '#a8b4f5', folders: '#9fcf8c', usage: '#86ccc4', prompts: '#d3a6f0', settings: '#ccb6b1', mini: '#f39ac0' },
    sky: ['#54404b', '#86596a', '#c98d6f'],
  },
  // ink on paper, for a terminal with a light background
  kagit: {
    id: 'kagit',
    name: { tr: 'Kâğıt', en: 'Paper' },
    note: { tr: 'açık zeminli terminal', en: 'for a light terminal' },
    scheme: 'light',
    accent: '#a34424', accent2: '#7c590a', border: '#cdc3ae', title: '#8f3d20', text: '#2f2b25', muted: '#635e52', track: '#d3cab8',
    good: '#286a3d', warn: '#7d5600', bad: '#b0332b', info: '#2d5cae', chipText: '#fffdf8', card: '#e9e2d2', panel: '#f3eee2',
    plan: '#1b6664', edits: '#7343b0',
    bars: { context: '#a34424', five: '#2d5cae', week: '#286a3d' },
    tabs: { project: '#a34424', outputs: '#7c590a', sites: '#2d5cae', folders: '#286a3d', usage: '#1b6664', prompts: '#7343b0', settings: '#5f5a4e', mini: '#9f3762' },
    sky: ['#e2dac8', '#d0c6b0', '#c2b497'],
  },
  // the colours of the theme you picked in Claude Code, as the mod looked before it had palettes
  'claude-code': {
    id: 'claude-code',
    name: { tr: 'Claude Code', en: 'Claude Code' },
    note: { tr: 'temanın renkleri', en: 'your theme’s colours' },
    scheme: 'any',
    accent: 'claude', accent2: 'suggestion', border: 'claude', title: 'inactive', text: undefined, muted: 'inactive', track: 'inactive',
    good: 'success', warn: 'warning', bad: 'error', info: 'suggestion', chipText: 'inverseText', card: undefined, panel: undefined,
    plan: 'planMode', edits: 'autoAccept',
    bars: { context: 'suggestion', five: 'suggestion', week: 'suggestion' },
    tabs: { project: undefined, outputs: undefined, sites: undefined, folders: undefined, usage: undefined, prompts: undefined, settings: undefined, mini: 'claude' },
    sky: ['#4b4f60', '#6a6f84', '#8e8a7c'],
  },
}

// "palette" leaves the palette its own accent; the others are the colours the mod offered before
export const ACCENTS = ['palette', 'claude', 'suggestion', 'success'] as const
export type Accent = (typeof ACCENTS)[number]

const FIXED: Readonly<Record<'dark' | 'light', Readonly<Record<Exclude<Accent, 'palette'>, string>>>> = {
  dark: { claude: '#e08562', suggestion: '#8caaf2', success: '#74c78c' },
  light: { claude: '#a34424', suggestion: '#2d5cae', success: '#286a3d' },
}

const isPaletteId = (v: unknown): v is PaletteId => PALETTE_IDS.includes(v as PaletteId)

/** The palette to paint with: the one named (else the default), with an accent you picked yourself laid over it. */
export function paletteFor(id: unknown, accent: Accent = 'palette', isFilled = true): Palette {
  const base = PALETTES[isPaletteId(id) ? id : DEFAULT_PALETTE]
  const p = isFilled ? base : { ...base, panel: undefined }
  if (accent === 'palette') return p
  // on a palette of the mod's own the fixed colours are made for its ground, not for that of Claude Code's theme
  if (p.id !== 'claude-code') return { ...p, accent: FIXED[p.scheme === 'light' ? 'light' : 'dark'][accent] }
  return {
    ...p,
    accent,
    chipText: 'inverseText',
    // Claude Code's look has one colour for all of these
    border: accent,
    tabs: { ...p.tabs, mini: accent },
  }
}

/** A bar's colour: its own while all is well, amber from 70 %, red from 90 %. */
export const levelColor = (p: Palette, percent: number, own: string): string => (percent >= 90 ? p.bad : percent >= 70 ? p.warn : own)

// Your message lies on a slightly lighter plate than what Claude's tools say (darker on paper).
export const saidGround = (p: Palette): string | undefined => (p.card === undefined || p.text === undefined ? undefined : plateOf(p, p.card, p.text, 0.035))

/** The dot before Claude's words: there, and quieter than the words. */
export const quietDot = (p: Palette): string => {
  const ground = PALETTES[p.id].panel
  return ground === undefined ? p.muted : blend(p, p.muted, ground, 0.3)
}

/** Three strengths of the accent, for the dots that run while Claude works. */
export const dotTones = (p: Palette): string[] =>
  p.accent.startsWith('#') && p.track.startsWith('#') ? [p.accent, blend(p, p.accent, p.track, 0.35), blend(p, p.accent, p.track, 0.65)] : [p.accent, p.accent, p.muted]

// the measures keep their colour wherever they are drawn; a limit of another kind has the second accent
export const barColor = (p: Palette, kind: string): string =>
  kind === 'context' ? p.bars.context : kind === 'five_hour' ? p.bars.five : kind === 'seven_day' ? p.bars.week : p.accent2

// ---------- one mark for each tab ----------

// Every one is a single cell and is drawn by Menlo and by SF Mono themselves, so nothing is borrowed from another font.
export const TAB_ICONS: Readonly<Record<TabHue, string>> = {
  project: '◊', outputs: '▼', sites: '↗', folders: '□', usage: '%', prompts: '»', settings: '*', mini: '✦',
}

// ---------- contrast ----------

/** WCAG contrast of two "#rrggbb" colours, 1 to 21. */
export function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const part = (i: number) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * part(1) + 0.7152 * part(3) + 0.0722 * part(5)
  }
  const [x, y] = [light(a), light(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

// ---------- terminals of 256 colours ----------

// Claude Code rounds a colour for them: equal parts to one of 24 greys, anything else to a cube of 6 x 6 x 6 whose
// second step is already #5f. So #1f1f1e, which is nearly black, came out as a middle grey, and a dark blue as teal.
const STEPS = [0, 95, 135, 175, 215, 255]
const hexOf = (parts: readonly number[]) => '#' + parts.map(n => n.toString(16).padStart(2, '0')).join('')
const partsOf = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))

/** The colour that is seen where "#rrggbb" is rounded. */
export function rounded(hex: string): string {
  const [r = 0, g = 0, b = 0] = partsOf(hex)
  if (r === g && g === b) {
    if (r < 8) return '#000000'
    if (r > 248) return '#ffffff'
    const grey = 8 + 10 * Math.round(((r - 8) / 247) * 24)
    return hexOf([grey, grey, grey])
  }
  return hexOf([r, g, b].map(n => STEPS[Math.round((n / 255) * 5)]!))
}

// what to write for each of the colours that can be seen
const SEEN: readonly { write: string; seen: string }[] = [
  ...Array.from({ length: 24 }, (_, i) => Math.round(8 + (i * 247) / 24)).map(n => hexOf([n, n, n])),
  ...Array.from({ length: 216 }, (_, i) => hexOf([Math.floor(i / 36), Math.floor(i / 6) % 6, i % 6].map(n => n * 51))),
].map(write => ({ write, seen: rounded(write) }))

// how far two colours are apart; the differences between the parts count too, so that a green is not taken for a grey
const apart = (a: string, b: string) => {
  const d = partsOf(a).map((n, i) => n - partsOf(b)[i]!)
  return d.reduce((sum, n, i) => sum + n ** 2 + 2 * (n - d[(i + 1) % 3]!) ** 2, 0)
}

/** The nearest colour such a terminal can show, of those that are wanted. Theme names stay as they are. */
export function nearest(color: string, isWanted: (seen: string) => boolean = () => true): string {
  if (!color.startsWith('#')) return color
  let best: { write: string; far: number } | undefined
  for (const c of SEEN) {
    const far = apart(color, c.seen)
    if ((best === undefined || far < best.far) && isWanted(c.seen)) best = { write: c.write, far }
  }
  return best?.write ?? color
}

/** The palette for such a terminal: the same voices, and every word still 4.5:1 once it is rounded. */
export function shallow(p: Palette): Palette {
  const [faint, soft, bright] = p.sky
  const sky = [nearest(faint), nearest(soft), nearest(bright)] as const
  const full = PALETTES[p.id]
  if (full.panel === undefined || full.card === undefined) return { ...p, sky, isShallow: true }
  const panel = nearest(full.panel)
  const card = nearest(full.card, c => c !== rounded(panel))
  const grounds = [...(p.scheme === 'light' ? ['#faf7f0'] : ['#1a1b26', '#262b3a']), rounded(panel), rounded(card)]
  const isRead = (c: string) => grounds.every(g => contrast(c, g) >= 4.5)
  const word = <T extends string | undefined>(c: T): T => (c === undefined ? c : (nearest(c, isRead) as T))
  // of a row of colours that tell things apart, none twice
  const row = <T extends Readonly<Record<string, string | undefined>>>(colors: T): T => {
    const used = new Set<string>()
    const own = (c: string | undefined) => {
      if (c === undefined) return c
      const found = nearest(c, x => isRead(x) && !used.has(x))
      used.add(rounded(found.startsWith('#') ? found : '#000000'))
      return found
    }
    return Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, own(c)])) as T
  }
  const tabs = row(p.tabs)
  const [accent, good, edits] = [word(p.accent), word(p.good), word(p.edits)]
  const chips = [accent, good, edits, ...Object.values(tabs)].filter((c): c is string => c?.startsWith('#') === true).map(rounded)
  return {
    ...p, accent, good, edits, tabs, sky, card,
    accent2: word(p.accent2), title: word(p.title), text: word(p.text), muted: word(p.muted),
    warn: word(p.warn), bad: word(p.bad), info: word(p.info), plan: word(p.plan),
    border: nearest(p.border), track: nearest(p.track),
    chipText: nearest(p.chipText, c => chips.every(chip => contrast(c, chip) >= 4.5)),
    panel: p.panel === undefined ? undefined : panel,
    bars: row(p.bars),
    isShallow: true,
  }
}

/** `mix` for a dot that is drawn: in such a terminal, what it can show. */
export const blend = (p: Palette, a: string, b: string, part: number): string => (p.isShallow ? nearest(mix(rounded(a), rounded(b), part)) : mix(a, b, part))

/** The same for a ground that holds words: they must still be read on it. */
export const plateOf = (p: Palette, a: string, b: string, part: number): string =>
  p.isShallow
    ? nearest(mix(rounded(a), rounded(b), part), c => [p.text, p.muted].every(x => x === undefined || !x.startsWith('#') || contrast(rounded(x), c) >= 4.5) && c !== rounded(a))
    : mix(a, b, part)

/** Without colours (NO_COLOR) a plate would be drawn as two bright bars: then it has a thin frame, as in Claude Code's look. */
export const withoutGrounds = (p: Palette): Palette => ({ ...p, panel: undefined, card: undefined })

// ---------- the same colours as a theme of Claude Code ----------

/** `a` with `part` (0 to 1) of `b` in it. */
export function mix(a: string, b: string, part: number): string {
  const at = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16)
  return '#' + [1, 3, 5].map(i => Math.round(at(a, i) + (at(b, i) - at(a, i)) * part).toString(16).padStart(2, '0')).join('')
}

export type ThemeFile = { name: string; base: 'dark' | 'light'; overrides: Record<string, string> }

// as Claude Code's /theme list shows it, and the value the setting then has
export const themeName = (p: Palette) => `quickband ${p.name.en}`
export const themeValue = (p: Palette) => `custom:quickband:${p.id}`

/** What themes/<id>.json holds; the files are written from this, and a test keeps them equal. */
export function themeFile(p: Palette): ThemeFile {
  const ground = p.panel!
  const card = p.card!
  const text = p.text!
  const lit = (c: string) => mix(c, text, 0.4) // the passing light of a word that shimmers
  return {
    name: themeName(p),
    base: p.scheme === 'light' ? 'light' : 'dark',
    overrides: {
      claude: p.accent,
      claudeShimmer: lit(p.accent),
      text,
      inverseText: p.chipText,
      inactive: p.muted,
      inactiveShimmer: lit(p.muted),
      subtle: mix(p.muted, ground, 0.2),
      suggestion: p.info,
      permission: p.info,
      permissionShimmer: lit(p.info),
      remember: p.accent2,
      success: p.good,
      error: p.bad,
      warning: p.warn,
      warningShimmer: lit(p.warn),
      merged: p.edits,
      promptBorder: mix(p.border, p.muted, 0.35),
      promptBorderShimmer: p.muted,
      planMode: p.plan,
      autoAccept: p.edits,
      bashBorder: p.tabs.mini!,
      ide: p.info,
      diffAdded: mix(ground, p.good, 0.2),
      diffAddedDimmed: mix(ground, p.good, 0.1),
      diffAddedWord: mix(ground, p.good, 0.36),
      diffRemoved: mix(ground, p.bad, 0.2),
      diffRemovedDimmed: mix(ground, p.bad, 0.1),
      diffRemovedWord: mix(ground, p.bad, 0.36),
      userMessageBackground: card,
      userMessageBackgroundHover: mix(card, text, 0.07),
      bashMessageBackgroundColor: mix(card, p.tabs.mini!, 0.08),
      memoryBackgroundColor: mix(card, p.info, 0.1),
      selectionBg: mix(ground, p.info, 0.32),
      composerSidebarBackground: ground,
      rate_limit_fill: p.accent,
      rate_limit_empty: p.track,
    },
  }
}
