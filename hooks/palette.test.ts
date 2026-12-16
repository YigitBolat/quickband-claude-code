import { expect, test } from 'claude-code/testing'
import { ACCENTS, DEFAULT_PALETTE, PALETTES, PALETTE_IDS, PALETTE_OPTIONS, TAB_ICONS, barColor, contrast, dotTones, levelColor, mix, nearest, paletteFor, paletteOf, paletteOption, plateOf, quietDot, rounded, saidGround, shallow, themeFile, themeName, themeValue } from './palette'
import type { Palette } from './palette'

const own = PALETTE_IDS.filter(id => id !== 'claude-code').map(id => PALETTES[id])
const HEX = /^#[0-9a-f]{6}$/

// every colour a word is written in
const words = (p: Palette): [string, string][] => [
  ...(['accent', 'accent2', 'title', 'text', 'muted', 'good', 'warn', 'bad', 'info', 'plan', 'edits'] as const).map((k): [string, string] => [k, p[k] ?? '']),
  ...Object.entries(p.bars).map(([k, v]): [string, string] => [`bar ${k}`, v]),
  ...Object.entries(p.tabs).map(([k, v]): [string, string] => [`tab ${k}`, v ?? '']),
]

test('palette: contrast is measured as WCAG does', () => {
  expect([contrast('#000000', '#ffffff'), contrast('#ffffff', '#ffffff'), contrast('#777777', '#ffffff')].map(c => c.toFixed(2))).toEqual(['21.00', '1.00', '4.48'])
})

test('palette: every colour of the mod’s own palettes is written out, and each has a name in both languages', () => {
  for (const id of PALETTE_IDS) {
    expect(PALETTES[id].id).toBe(id)
    expect(PALETTES[id].name.tr.length > 0 && PALETTES[id].name.en.length > 0).toBe(true)
  }
  for (const p of own) {
    for (const [role, color] of [...words(p), ['border', p.border], ['track', p.track], ['chipText', p.chipText], ['card', p.card ?? ''], ['panel', p.panel ?? ''], ...p.sky.map((c): [string, string] => ['sky', c])] as [string, string][]) {
      if (!HEX.test(color)) throw new Error(`${p.id} ${role}: ${color}`)
    }
  }
})

test('palette: words are read on the terminals they are made for, on the panel and on a card', () => {
  for (const p of own) {
    const grounds = [...(p.scheme === 'light' ? ['#faf7f0'] : ['#1a1b26', '#262b3a']), p.panel!, p.card!]
    for (const [role, color] of words(p)) {
      for (const ground of grounds) {
        const c = contrast(color, ground)
        if (c < 4.5) throw new Error(`${p.id} ${role} ${color} on ${ground}: ${c.toFixed(2)}`)
      }
    }
  }
})

test('palette: words on a chip are read on every colour a chip can have', () => {
  for (const p of own) {
    for (const color of [p.accent, p.good, p.edits, ...Object.values(p.tabs)]) {
      if (contrast(p.chipText, color!) < 4.5) throw new Error(`${p.id} chip ${color}: ${contrast(p.chipText, color!).toFixed(2)}`)
    }
  }
})

test('palette: the sky stays weaker than any word, and each tab has a colour of its own', () => {
  for (const p of own) {
    const ground = p.scheme === 'light' ? '#faf7f0' : '#1a1b26'
    expect(contrast(p.sky[0], ground) < 2).toBe(true)
    expect(contrast(p.sky[1], ground) < contrast(p.muted, ground)).toBe(true)
    expect(new Set(Object.values(p.tabs)).size).toBe(Object.keys(p.tabs).length)
    expect(new Set(Object.values(p.bars)).size).toBe(3)
  }
})

test('palette: a name nobody knows gives the default one', () => {
  expect(paletteFor('gece').id).toBe('gece')
  for (const bad of [undefined, '', 'toString', 'neon', 7]) expect(paletteFor(bad).id).toBe(DEFAULT_PALETTE)
  expect(DEFAULT_PALETTE).toBe('masaustu')
})

test('palette: an accent you picked yourself lies over the palette, and the palette’s own is the default', () => {
  expect(ACCENTS[0]).toBe('palette')
  expect(paletteFor('gece', 'palette')).toEqual(PALETTES.gece)
  const p = paletteFor('gece', 'success')
  expect([p.accent, p.chipText, p.border, p.tabs.mini]).toEqual(['#74c78c', PALETTES.gece.chipText, PALETTES.gece.border, PALETTES.gece.tabs.mini])
  // Claude Code's look: one colour for the frame, the chips and the small chat, as it was
  const c = paletteFor('claude-code', 'suggestion')
  expect([c.accent, c.border, c.tabs.mini, c.tabs.project]).toEqual(['suggestion', 'suggestion', 'suggestion', undefined])
})

test('palette: the panel’s ground can be taken away', () => {
  expect(paletteFor('gece', 'palette', false)).toEqual({ ...PALETTES.gece, panel: undefined })
})

test('palette: a bar has its own colour up to 70, amber up to 90, then red', () => {
  const p = PALETTES.gece
  const five = barColor(p, 'five_hour')
  expect([0, 69.9, 70, 89.9, 90, 130].map(n => levelColor(p, n, five))).toEqual([five, five, p.warn, p.warn, p.bad, p.bad])
  expect([barColor(p, 'context'), barColor(p, 'seven_day'), barColor(p, 'overage')]).toEqual([p.bars.context, p.bars.week, p.accent2])
})

test('palette: each tab’s mark is one cell, and no emoji', () => {
  for (const mark of Object.values(TAB_ICONS)) {
    expect(Array.from(mark)).toHaveLength(1)
    expect(/\p{Emoji_Presentation}|️/u.test(mark)).toBe(false)
  }
  expect(new Set(Object.values(TAB_ICONS)).size).toBe(8)
})

// A test cannot read a file of the mod, so it notices a palette that changed: then run `node tools/themes.mjs`,
// which writes themes/*.json, and put the new sums here.
test('themes: no palette changed without its theme file', () => {
  const sum = (text: string) => Array.from(text).reduce((n, c) => (n * 31 + c.codePointAt(0)!) % 1_000_000_007, 7)
  expect(Object.fromEntries(own.map(p => [p.id, sum(JSON.stringify(themeFile(p)))]))).toEqual({
    masaustu: 310744662, gece: 804879139, orman: 509111072, magara: 91535842, gunbatimi: 839773799, kagit: 932123818,
  })
  expect(themeName(PALETTES.masaustu)).toBe('quickband Desktop')
  expect(themeValue(PALETTES.masaustu)).toBe('custom:quickband:masaustu')
  expect([themeFile(PALETTES.kagit).base, themeFile(PALETTES.gece).base]).toEqual(['light', 'dark'])
})

test('themes: what Claude Code writes is read on the terminals the theme is made for', () => {
  for (const p of own) {
    const { overrides: o } = themeFile(p)
    const grounds = p.scheme === 'light' ? ['#faf7f0'] : ['#1a1b26', '#262b3a']
    for (const key of ['claude', 'text', 'inactive', 'subtle', 'suggestion', 'permission', 'remember', 'success', 'error', 'warning', 'merged', 'planMode', 'autoAccept', 'bashBorder', 'ide'] as const) {
      for (const g of grounds) if (contrast(o[key]!, g) < (key === 'subtle' ? 3 : 4.5)) throw new Error(`${p.id} ${key} ${o[key]} on ${g}: ${contrast(o[key]!, g).toFixed(2)}`)
    }
    // the words of a message, of a command and of a changed line, on their own grounds
    for (const key of ['userMessageBackground', 'userMessageBackgroundHover', 'bashMessageBackgroundColor', 'memoryBackgroundColor', 'selectionBg', 'composerSidebarBackground', 'diffAdded', 'diffRemoved', 'diffAddedWord', 'diffRemovedWord', 'diffAddedDimmed', 'diffRemovedDimmed'] as const) {
      if (contrast(o.text!, o[key]!) < 4.5) throw new Error(`${p.id} text on ${key}: ${contrast(o.text!, o[key]!).toFixed(2)}`)
    }
    for (const color of Object.values(o)) expect(HEX.test(color)).toBe(true)
  }
})

test('palette: the plates of the conversation can be read, and the dots are seen without being loud', () => {
  for (const id of PALETTE_IDS) {
    const p = paletteFor(id)
    const ground = saidGround(p)
    if (ground === undefined || p.card === undefined) {
      expect([id, quietDot(p)]).toEqual(['claude-code', p.muted])
      continue
    }
    for (const on of [ground, p.card]) {
      for (const words of [p.text!, p.muted]) expect([id, on, words, contrast(words, on) >= 4.5]).toEqual([id, on, words, true])
      for (const part of [0.16]) expect([id, 'diff', contrast(p.text!, mix(p.card, p.good, part)) >= 4.5 && contrast(p.text!, mix(p.card, p.bad, part)) >= 4.5]).toEqual([id, 'diff', true])
    }
    expect([id, ground === p.card]).toEqual([id, false])
    const dot = contrast(quietDot(p), p.panel!)
    expect([id, dot >= 3 && dot < contrast(p.muted, p.panel!)]).toEqual([id, true])
  }
})

test('palette: the setting has English names, and the ones it had before are understood', () => {
  expect(Object.values(PALETTE_OPTIONS).sort()).toEqual([...PALETTE_IDS].sort())
  for (const id of PALETTE_IDS) expect([paletteOf(paletteOption(id)), paletteOf(id)]).toEqual([id, id])
  for (const other of ['auto', 'neon', 'toString', '', undefined, 4]) expect(paletteOf(other)).toBe(null)
  expect([paletteOption('gece'), paletteOption('kagit')]).toEqual(['night', 'paper'])
})

test('256 colours: rounding is the one Claude Code does', () => {
  // seen in what it sent: 59, 23, 23, 53, 59 and 230 for the panels of the palettes
  expect(['#1f1f1e', '#151b2f', '#18211c', '#1d1829', '#271b21', '#f3eee2'].map(rounded)).toEqual(['#5f5f5f', '#005f5f', '#005f5f', '#5f005f', '#5f5f5f', '#ffffd7'])
  expect(['#1f1f1f', '#000000', '#ffffff', '#808080'].map(rounded)).toEqual(['#1c1c1c', '#000000', '#ffffff', '#808080'])
  expect(nearest('claude')).toBe('claude')
})

test('256 colours: every word can be read after the rounding, on the panel, on a card and on a plate', () => {
  for (const full of own) {
    for (const isFilled of [true, false]) {
      const p = shallow(paletteFor(full.id, 'palette', isFilled))
      const see = (c: string) => rounded(c)
      expect([full.id, p.panel === undefined]).toEqual([full.id, !isFilled])
      const said = saidGround(p)!
      const grounds = [...(p.scheme === 'light' ? ['#faf7f0'] : ['#1a1b26', '#262b3a']), see(p.panel ?? p.card!), see(p.card!)]
      for (const [role, color] of words(p)) for (const g of grounds) if (contrast(see(color), g) < 4.5) throw new Error(`${p.id} ${role} ${see(color)} on ${g}: ${contrast(see(color), g).toFixed(2)}`)
      for (const g of [said, ...[p.good, p.bad].map(c => plateOf(p, p.card!, c, 0.16))]) {
        for (const c of [p.text!, p.muted]) if (contrast(see(c), see(g)) < 4.5) throw new Error(`${p.id} ${see(c)} on a plate ${see(g)}: ${contrast(see(c), see(g)).toFixed(2)}`)
      }
      for (const chip of [p.accent, p.good, p.edits, ...Object.values(p.tabs)]) if (contrast(see(p.chipText), see(chip!)) < 4.5) throw new Error(`${p.id} chip ${see(chip!)}`)
      // a dark palette stays dark, and the grounds are told apart
      expect([full.id, contrast(see(p.card!), full.card!) < 1.35]).toEqual([full.id, true])
      if (isFilled) expect([full.id, contrast(see(p.panel!), full.panel!) < 1.35, see(p.panel!) !== see(p.card!), see(said) !== see(p.card!)]).toEqual([full.id, true, true, true])
      expect(new Set(Object.values(p.tabs).map(c => see(c!))).size).toBe(8)
      expect(new Set(Object.values(p.bars).map(see)).size).toBe(3)
      for (const c of [...dotTones(p), quietDot(p), ...p.sky]) expect(HEX.test(c)).toBe(true)
    }
  }
})

test('256 colours: the colours of a Claude Code theme are left to Claude Code', () => {
  const p = shallow(paletteFor('claude-code'))
  expect({ ...p, sky: 0, isShallow: 0 }).toEqual({ ...PALETTES['claude-code'], sky: 0, isShallow: 0 })
  expect(shallow(paletteFor('claude-code', 'success')).accent).toBe('success')
  expect(contrast(rounded(shallow(paletteFor('gece', 'success')).accent), rounded(shallow(paletteFor('gece')).panel!)) >= 4.5).toBe(true)
})

test('palette: a fixed accent is read on the panel of every palette, and the words on its chips too', () => {
  for (const id of PALETTE_IDS.filter(x => x !== 'claude-code')) {
    for (const accent of ACCENTS) {
      const p = paletteFor(id, accent)
      for (const [words, ground] of [[p.accent, p.panel!], [p.chipText, p.accent]] as const) expect([id, accent, words, ground, contrast(words, ground) >= 4.5]).toEqual([id, accent, words, ground, true])
    }
  }
})
