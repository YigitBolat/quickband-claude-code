import { expect, test } from 'claude-code/testing'
import { WORDS, drawPixels, greeting, readLogo, readWords, tookText, wordFor } from './look'

const ESC = String.fromCharCode(27)

test('look: sözcük listeleri dolu, kısa ve noktasız', async () => {
  for (const lang of ['tr', 'en'] as const) {
    const list = WORDS[lang]
    expect(list.length >= 20).toBe(true)
    expect(new Set(list).size).toBe(list.length)
    for (const w of list) {
      expect(w.length > 0 && w.length <= 28).toBe(true)
      expect(/[.…]$/.test(w)).toBe(false)
      expect(w).toBe(w.trim())
    }
  }
  expect(WORDS.tr).toContain('Düşünüyorum')
  expect(WORDS.tr).not.toContain('Bitti')
})

test('look: readWords temizler, kırpar ve sınırlar', async () => {
  expect(readWords(['  Çay   demliyorum  ', 'Bir\tiki\nüç'])).toEqual(['Çay demliyorum', 'Bir iki üç'])
  expect(readWords(['Düşünüyorum...', 'Bakıyorum…', 'Yazıyorum . . .', 'Tamam.…'])).toEqual([
    'Düşünüyorum',
    'Bakıyorum',
    'Yazıyorum',
    'Tamam',
  ])
  expect(readWords(['', '   ', '...', '…', 'Kaldı'])).toEqual(['Kaldı'])
  expect(readWords([`${ESC}[31mKırmızı${ESC}[0m`, `${ESC}]0;başlık\u0007Düz`])).toEqual(['Kırmızı', 'Düz'])
  expect(readWords(['a\u0000b\u007fc'])).toEqual(['a b c'])
  const long = readWords(['x'.repeat(100), `${'y'.repeat(39)}...........`])
  expect(long[0]).toBe('x'.repeat(40))
  expect(long[1]).toBe('y'.repeat(39))
  expect(Array.from(readWords(['😀'.repeat(60)])[0]!).length).toBe(40)
  const many = readWords(Array.from({ length: 80 }, (_, i) => `Kelime ${i}`))
  expect(many.length).toBe(50)
  expect(many[49]).toBe('Kelime 49')
})

test('look: readWords yanlış türde boş döner', async () => {
  for (const bad of [null, undefined, 3, 'metin', {}, { a: 'b' }, true, [1], ['a', 2], ['a', null], [['x']], [{}]])
    expect(readWords(bad)).toEqual([])
  expect(readWords([])).toEqual([])
})

test('look: wordFor kararlı, komşular farklı, asla patlamaz', async () => {
  const list = WORDS.tr
  expect(wordFor(7, list)).toBe(wordFor(7, list))
  for (let i = -60; i < 60; i++) {
    expect(list).toContain(wordFor(i, list))
    expect(wordFor(i, list)).not.toBe(wordFor(i + 1, list))
  }
  const seen = new Set(Array.from({ length: list.length }, (_, i) => wordFor(i, list)))
  expect(seen.size).toBe(list.length)
  expect(wordFor(1.7, list)).toBe(wordFor(1, list))
  for (const n of [2, 3, 4, 5, 6, 10, 12]) {
    const l = Array.from({ length: n }, (_, i) => `w${i}`)
    for (let i = 0; i < 30; i++) expect(wordFor(i, l)).not.toBe(wordFor(i + 1, l))
  }
})

test('look: wordFor uç değerler', async () => {
  expect(wordFor(3, [])).toBe('')
  expect(wordFor(NaN, WORDS.en)).toBe(wordFor(0, WORDS.en))
  expect(wordFor(Infinity, WORDS.en)).toBe(wordFor(0, WORDS.en))
  expect(wordFor(-Infinity, WORDS.en)).toBe(wordFor(0, WORDS.en))
  expect(WORDS.en).toContain(wordFor(-1, WORDS.en))
  expect(WORDS.en).toContain(wordFor(Number.MAX_SAFE_INTEGER * 4, WORDS.en))
  expect(wordFor(5, ['tek'])).toBe('tek')
  expect(wordFor(-5, ['tek'])).toBe('tek')
  expect(wordFor(0, ['a', 'b'])).not.toBe(wordFor(1, ['a', 'b']))
})

test('look: tookText Türkçe', async () => {
  expect(tookText(3000, 'tr')).toBe('3 sn')
  expect(tookText(64000, 'tr')).toBe('1 dk 4 sn')
  expect(tookText(120000, 'tr')).toBe('2 dk')
  expect(tookText(7500000, 'tr')).toBe('2 sa 5 dk')
  expect(tookText(7200000, 'tr')).toBe('2 sa')
  // with hours the seconds are noise
  expect(tookText(3600000 + 59000, 'tr')).toBe('1 sa')
})

test('look: tookText İngilizce', async () => {
  expect(tookText(3000, 'en')).toBe('3s')
  expect(tookText(64000, 'en')).toBe('1m 4s')
  expect(tookText(120000, 'en')).toBe('2m')
  expect(tookText(7500000, 'en')).toBe('2h 5m')
  expect(tookText(7200000, 'en')).toBe('2h')
})

test('look: tookText sınırlar ve bozuk değerler', async () => {
  for (const lang of ['tr', 'en'] as const) {
    const one = lang === 'tr' ? '1 sn' : '1s'
    for (const ms of [0, 1, 400, -5, NaN, Infinity, -Infinity]) expect(tookText(ms, lang)).toBe(one)
  }
  expect(tookText(59400, 'en')).toBe('59s')
  expect(tookText(59600, 'en')).toBe('59s') // rounded down, like Claude Code and the clocks of the mod
  expect(tookText(60000, 'tr')).toBe('1 dk')
})

// Some terminals (Terminal.app with line spacing) draw a block glyph a little below the top of its cell and let the
// background show above it. So a cell of one colour is all background, and a cell of two keeps the upper one behind.
test('look: drawPixels hücre kuralları', async () => {
  const p = { r: '#f00', g: '#0f0', b: '#00f' }
  expect(drawPixels(['r', 'g'], p)).toEqual([[{ text: '▄', color: '#0f0', backgroundColor: '#f00' }]])
  expect(drawPixels(['r', 'r'], p)).toEqual([[{ text: ' ', backgroundColor: '#f00' }]])
  expect(drawPixels(['r', '.'], p)).toEqual([[{ text: '▀', color: '#f00' }]])
  expect(drawPixels(['.', 'g'], p)).toEqual([[{ text: '▄', color: '#0f0' }]])
  expect(drawPixels(['.', '.'], p)).toEqual([[{ text: ' ' }]])
  expect(drawPixels(['r', ' '], p)).toEqual([[{ text: '▀', color: '#f00' }]])
  expect(drawPixels(['r', 'z'], p)).toEqual([[{ text: '▀', color: '#f00' }]])
})

test('look: drawPixels birleştirir, doldurur, hizalar', async () => {
  const p = { r: '#f00', g: '#0f0' }
  expect(drawPixels(['rrg', 'rrg'], p)).toEqual([[{ text: '  ', backgroundColor: '#f00' }, { text: ' ', backgroundColor: '#0f0' }]])
  expect(drawPixels(['...', '...'], p)).toEqual([[{ text: '   ' }]])
  // a filled cell and a top-only one are different paint, so they are two runs
  expect(drawPixels(['rr', 'r.'], p)).toEqual([[{ text: ' ', backgroundColor: '#f00' }, { text: '▀', color: '#f00' }]])
  // short rows are padded, an odd last row gets a transparent partner
  const rows = drawPixels(['rrrr', 'g', 'r'], p)
  expect(rows.length).toBe(2)
  const len = (line: { text: string }[]) => line.reduce((n, r) => n + r.text.length, 0)
  expect(rows.map(len)).toEqual([4, 4])
  expect(rows[0]![0]).toEqual({ text: '▄', color: '#0f0', backgroundColor: '#f00' })
  expect(rows[0]![1]).toEqual({ text: '▀▀▀', color: '#f00' })
  expect(rows[1]).toEqual([{ text: '▀', color: '#f00' }, { text: '   ' }])
})

test('look: drawPixels boş ve garip girdi', async () => {
  expect(drawPixels([], {})).toEqual([])
  expect(drawPixels([''], {})).toEqual([[]])
  const rows = drawPixels(['ab', 'a', '', 'toString'], { a: '#111' })
  expect(rows.map(r => r.reduce((n, x) => n + x.text.length, 0))).toEqual([8, 8])
  // prototype keys are not palette keys
  expect(drawPixels(['_', '_'], {})).toEqual([[{ text: ' ' }]])
  expect(drawPixels(['a', 'a'], { a: '' })).toEqual([[{ text: ' ' }]])
})

test('look: readLogo satırları temizler', async () => {
  expect(readLogo(['  ab', 'cd   '])).toEqual(['  ab', 'cd'])
  expect(readLogo('a\nb\r\nc\rd')).toEqual(['a', 'b', 'c', 'd'])
  expect(readLogo(['a\tb'])).toEqual(['a  b'])
  expect(readLogo(['\t x'])).toEqual(['   x'])
  expect(readLogo([`${ESC}[31mkırmızı${ESC}[0m`, `${ESC}]0;t\u0007düz`, 'a\u0000b\u007fc'])).toEqual(['kırmızı', 'düz', 'abc'])
  expect(readLogo(['a  b', '', 'c'])).toEqual(['a  b', '', 'c'])
})

test('look: readLogo boşları ve sınırları uygular', async () => {
  expect(readLogo(['', '  ', 'x', '', 'y', '   ', ''])).toEqual(['x', '', 'y'])
  expect(readLogo('\n\nx\n\n')).toEqual(['x'])
  expect(readLogo(Array.from({ length: 12 }, (_, i) => `s${i}`))).toEqual(Array.from({ length: 8 }, (_, i) => `s${i}`))
  expect(readLogo(['x'.repeat(100)])).toEqual(['x'.repeat(60)])
  // cut by code point, never in the middle of an emoji
  expect(Array.from(readLogo(['😀'.repeat(70)])![0]!).length).toBe(60)
  // the cut may leave trailing spaces: they go too
  expect(readLogo([`${'x'.repeat(59)}  y`])).toEqual(['x'.repeat(59)])
})

test('look: readLogo yanlış girdide null', async () => {
  for (const bad of [null, undefined, 5, {}, true, [1], ['a', 2], ['a', null], [['a']], [], [''], ['  ', '\t'], '', '  \n \n', ESC])
    expect(readLogo(bad)).toBeNull()
})

test('look: greeting saate göre', async () => {
  const tr = [0, 4, 5, 11, 12, 17, 18, 21, 22, 23].map(h => greeting(h, 'tr'))
  expect(tr).toEqual([
    'İyi geceler',
    'İyi geceler',
    'Günaydın',
    'Günaydın',
    'İyi günler',
    'İyi günler',
    'İyi akşamlar',
    'İyi akşamlar',
    'İyi geceler',
    'İyi geceler',
  ])
  expect(greeting(8, 'en')).toBe('Good morning')
  expect(greeting(14, 'en')).toBe('Good afternoon')
  expect(greeting(20, 'en')).toBe('Good evening')
  expect(greeting(2, 'en').length > 0).toBe(true)
})

test('look: greeting bozuk saatte patlamaz', async () => {
  expect(greeting(24, 'tr')).toBe('İyi geceler')
  expect(greeting(29, 'tr')).toBe('Günaydın')
  expect(greeting(-1, 'tr')).toBe('İyi geceler')
  expect(greeting(8.9, 'tr')).toBe('Günaydın')
  for (const h of [NaN, Infinity, -Infinity]) expect(greeting(h, 'tr').length > 0).toBe(true)
})
