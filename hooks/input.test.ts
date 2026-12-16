import { expect, test } from 'claude-code/testing'
import { CHAT_KEEP, QUESTION_MAX, answerCap, apiMessages, fieldCap, fieldView, folded, newLineHint, nextModel, tidy, visible, withTurn, wrapRows } from './chat'
import type { Turn } from './chat'
import { chips, isSendEnter, placeholderFor, shortcuts, slug, statusText } from './input'
import { MINI_ROWS, MINI_WIDTH, miniRows } from './mini'

const PROMPTS = [
  { ad: 'Testleri çalıştır', metin: 'Testleri çalıştır ve özetle.' },
  { ad: 'Değişiklikleri özetle', metin: 'Son değişiklikleri\nözetle.' },
  { ad: 'Kodu gözden geçir', metin: 'Kodu gözden geçir.' },
]

test('input: as many chips as the row holds, long names cut', async () => {
  expect(chips(PROMPTS, 100).map(c => c.label)).toEqual(['Testleri çalıştır', 'Değişiklikleri özetle', 'Kodu gözden geçir'])
  expect(chips(PROMPTS, 50).map(c => c.label)).toEqual(['Testleri çalıştır', 'Değişiklikleri özetle'])
  expect(chips(PROMPTS, 10)).toEqual([])
  expect(chips([{ ad: 'x'.repeat(60), metin: 'y' }], 100)[0]!.label).toBe(`${'x'.repeat(23)}…`)
})

test('input: ";" finds a saved prompt by its name, Turkish letters or not', async () => {
  expect(slug('Değişiklikleri özetle!')).toBe('degisiklikleri-ozetle')
  expect(shortcuts(PROMPTS, ';').map(s => s.label)).toEqual([';testleri-calistir', ';degisiklikleri-ozetle', ';kodu-gozden-gecir'])
  expect(shortcuts(PROMPTS, ';ÖZET')).toEqual([{ text: 'Son değişiklikleri\nözetle.', label: ';degisiklikleri-ozetle', description: 'Son değişiklikleri özetle.' }])
  expect(shortcuts(PROMPTS, ';yok')).toEqual([])
  expect(shortcuts(PROMPTS, ';)')).toEqual([]) // punctuation asks for nothing
  expect(shortcuts(PROMPTS, ';;')).toEqual([])
  expect(shortcuts(PROMPTS, 'test')).toEqual([])
})

test('input: the example line stays the same for a conversation, and the status says what is known', async () => {
  expect(placeholderFor('abc', 'tr')).toBe(placeholderFor('abc', 'tr'))
  expect(new Set(Array.from({ length: 40 }, (_, i) => placeholderFor(`s${i}`, 'tr'))).size).toBeGreaterThan(3)
  const words = { context: (p: number) => `Bağlam %${p}`, five: (p: number) => `5 sa %${p}` }
  expect(statusText({ branch: 'main', changed: 3, context: 12.4, five: 29, took: '0:42' }, words)).toBe('⎇ main ● 3 · Bağlam %12 · 5 sa %29 · ✓ 0:42')
  expect(statusText({ branch: null, changed: 0, context: null, five: null, took: '' }, words)).toBe('')
})

test('chat: turns are kept short, start with you, and a question without an answer is left out', async () => {
  let turns: Turn[] = []
  for (let i = 0; i < 20; i++) turns = withTurn(turns, { role: i % 2 ? 'assistant' : 'user', text: `t${i}` })
  expect(turns.length).toBeLessThanOrEqual(CHAT_KEEP)
  expect(turns[0]!.role).toBe('user')
  expect(apiMessages([{ role: 'assistant', text: 'x' }, { role: 'user', text: 'a' }, { role: 'user', text: 'b' }, { role: 'assistant', text: ' ' }])).toEqual([{ role: 'user', content: 'b' }])
  expect([nextModel('haiku'), nextModel('sonnet'), nextModel('opus'), nextModel('x')]).toEqual(['sonnet', 'opus', 'haiku', 'haiku'])
  expect(tidy('a\x1b[31mb\x07\r\n\n\n\nc')).toBe('ab \n\nc')
  const long: Turn[] = [{ role: 'user', text: 'soru' }, { role: 'assistant', text: 'x'.repeat(400) }, { role: 'user', text: 'kısa' }]
  expect(visible(long, 40, 8).map(t => t.text)).toEqual(['kısa'])
  expect(visible(long, 40, 40)).toHaveLength(3)
})

test('mini: three rows of nine, moving only while working, a cat or a crab', async () => {
  for (const miner of ['cat', 'crab'] as const) {
    for (const state of ['work', 'ask', 'idle'] as const) {
      const rows = miniRows(miner, state, 0)
      expect(rows).toHaveLength(MINI_ROWS)
      expect(rows.map(r => r.reduce((n, x) => n + Array.from(x.text).length, 0))).toEqual([MINI_WIDTH, MINI_WIDTH, MINI_WIDTH])
    }
    expect(JSON.stringify(miniRows(miner, 'work', 0))).not.toBe(JSON.stringify(miniRows(miner, 'work', 2)))
    expect(miniRows(miner, 'idle', 0)).toEqual(miniRows(miner, 'idle', 7))
  }
  expect(JSON.stringify(miniRows('cat', 'idle', 0))).not.toBe(JSON.stringify(miniRows('crab', 'idle', 0)))
})

test('input: a plain Enter sends; with a modifier, or bound to a new line, it does not', async () => {
  expect(isSendEnter({})).toBe(true)
  expect(isSendEnter({ action: 'chat:submit' })).toBe(true)
  expect(isSendEnter({ shift: true })).toBe(false)
  expect(isSendEnter({ meta: true })).toBe(false)
  expect(isSendEnter({ ctrl: true })).toBe(false)
  expect(isSendEnter({ action: 'chat:newline' })).toBe(false)
})

// the engine tells neither how many rows a field's text takes nor where its cursor is: the mod counts them itself
test('mini: a text is broken between words, as the terminal breaks it', () => {
  // the two cases read off a real field 33 cells wide
  expect(wrapRows('gşçğüöı bir iki üç dört beş altı yedi sekiz', 33)).toEqual(['gşçğüöı bir iki üç dört beş altı ', 'yedi sekiz'])
  // a word longer than a row starts on the row it is on, when that costs no extra row
  expect(wrapRows(`onsekiz ondokuz yirmi ${'x'.repeat(76)}`, 33).map(r => r.length)).toEqual([33, 33, 32])
  expect(wrapRows('a'.repeat(99), 33)).toHaveLength(3) // exactly full rows: the cursor takes no row of its own
  expect(wrapRows('a'.repeat(100), 33)).toHaveLength(4)
  expect(wrapRows('', 33)).toEqual([''])
  expect(wrapRows('bir\n\niki\n', 33)).toEqual(['bir', '', 'iki', ''])
  expect(wrapRows('漢字漢字', 4)).toEqual(['漢字', '漢字']) // wide characters take two cells
})

test('mini: the field is three rows or as many as the draft takes, up to a limit that follows the panel', () => {
  expect([12, 19, 30, 44, 60].map(fieldCap)).toEqual([4, 6, 6, 8, 12])
  expect(fieldView('', 10, 6)).toEqual({ rows: 3, above: 0, empty: true, over: 0 })
  expect(fieldView('a'.repeat(45), 10, 6)).toEqual({ rows: 5, above: 0, empty: false, over: 0 })
  expect(fieldView('a'.repeat(95), 10, 6)).toEqual({ rows: 6, above: 4, empty: false, over: 0 })
})

test('mini: a long answer keeps its first rows and says how many are left', () => {
  const long = Array.from({ length: 30 }, (_, i) => `satır ${i + 1}`).join('\n')
  expect(folded(long, 40, 10)).toEqual({ text: long.split('\n').slice(0, 10).join('\n'), hidden: 20 })
  expect(folded('a\nb', 40, 10)).toEqual({ text: 'a\nb', hidden: 0 })
  expect(folded(long, 40, 29).hidden).toBe(0) // one row is not worth a button
  expect([19, 30, 44, 60].map(answerCap)).toEqual([8, 10, 14, 20])
  // a long answer counts as what is drawn of it, so it does not push the earlier turns out
  const turns = [{ role: 'user' as const, text: 'q' }, { role: 'assistant' as const, text: long }, { role: 'user' as const, text: 'r' }]
  expect(visible(turns, 40, 18)).toHaveLength(1)
  expect(visible(turns, 40, 18, 10)).toHaveLength(3)
})

// ---------- 1.0 ----------

test('mini: nothing is cut off a question or an answer, and a tab stays a tab', () => {
  const code = 'all:\n\techo ok'
  expect(tidy(code)).toBe(code)
  expect(tidy('x'.repeat(50_000))).toHaveLength(50_000)
  expect(fieldView('a'.repeat(QUESTION_MAX), 100, 6).over).toBe(0)
  expect(fieldView('a'.repeat(QUESTION_MAX + 7), 100, 6).over).toBe(7)
})

test('mini: what Claude Code writes in the field hangs on the terminal', () => {
  for (const program of ['Apple_Terminal', 'iTerm.app', 'WezTerm', 'ghostty', 'WarpTerminal']) expect(newLineHint(program, 'xterm-256color')).toBe(' · shift+⏎ new line')
  expect(newLineHint(undefined, 'xterm-kitty')).toBe(' · shift+⏎ new line')
  for (const program of ['vscode', 'tmux', undefined]) expect(newLineHint(program, 'xterm-256color')).toBe(' · \\⏎ new line')
})
