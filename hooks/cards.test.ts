import { expect, test } from 'claude-code/testing'
import { COMMAND_LINES, HEAD_LINES, OPEN_LINES, TAIL_LINES, callState, cardOf, cells, commandLines, cutEnd, cutMiddle, diffRows, foldLines, foldRows, linesOf, saidRows, tidy, wrapCells } from './cards'
import { fileSize } from './tools'
import type { Call } from './tools'

const call = (over: Partial<Call> = {}): Call => ({ tool: 'Bash', input: { command: 'ls' }, output: { stdout: '', stderr: '' }, isRunning: false, isErrored: false, isInterrupted: false, ...over })
const lines = (n: number, of = 'satır') => Array.from({ length: n }, (_, i) => `${of} ${i + 1}`).join('\n')

test('cards: colour codes, links, bells and a rewritten line leave only what a reader would have seen', () => {
  expect(tidy('\x1b[31mkırmızı\x1b[0m düz')).toBe('kırmızı düz')
  expect(tidy('\x1b]8;;https://x.y\x07bağ\x1b]8;;\x07 \x1b]0;başlık\x1b\\son')).toBe('bağ son')
  expect(tidy('%10\r%50\r%100 bitti\r\nikinci\x07')).toBe('%100 bitti\nikinci')
  expect(tidy('a\tb')).toBe('a       b')
  expect(tidy('x\u202eters\u202c y\u0000')).toBe('xters y')
  expect(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/.test(tidy(Array.from({ length: 160 }, (_, i) => String.fromCharCode(i)).join('')))).toBe(false)
  // a link that never ends does not eat the lines after it
  expect(tidy('\x1b]8;;https://x\nikinci')).toBe('\nikinci')
})

test('cards: a wide letter takes two cells, a mark over a letter none', () => {
  expect(cells('abc')).toBe(3)
  expect(cells('日本語')).toBe(6)
  expect(cells('e\u0301')).toBe(1)
  expect(cells('👍')).toBe(2)
})

test('cards: a line is cut at blanks, and a word longer than the row inside', () => {
  expect(wrapCells('bir iki üç dört', 8)).toEqual(['bir iki', 'üç dört'])
  expect(wrapCells('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij'])
  expect(wrapCells('cd abcdefghij; ls', 8)).toEqual(['cd abcde', 'fghij;', 'ls'])
  expect(wrapCells('日本語です', 4)).toEqual(['日本', '語で', 'す'])
  expect(wrapCells('', 10)).toEqual([''])
  for (const w of [1, 2, 3, 7]) for (const row of wrapCells('bir 日本語 iki üçdörtbeş', w)) expect(cells(row) <= Math.max(2, w)).toBe(true)
})

test('cards: a command keeps five rows; the rest is counted', () => {
  const short = commandLines('git status', 40, COMMAND_LINES)
  expect(short).toEqual({ rows: ['git status'], more: 0 })
  const long = commandLines(lines(9, 'echo'), 40, COMMAND_LINES)
  expect(long.rows.length).toBe(COMMAND_LINES)
  expect(long.more).toBe(4)
  expect(commandLines('a '.repeat(60), 20, 5).rows.every(r => cells(r) <= 20)).toBe(true)
  expect(commandLines('\n\nls\n', 20, 5).rows).toEqual(['ls'])
})

test('cards: an output shows its first three and last five lines', () => {
  const f = foldLines(lines(214), { isOpen: false, width: 80 })
  expect(f.head).toEqual(['satır 1', 'satır 2', 'satır 3'])
  expect(f.tail).toEqual(['satır 210', 'satır 211', 'satır 212', 'satır 213', 'satır 214'])
  expect(f.hidden).toBe(214 - HEAD_LINES - TAIL_LINES)
  expect(f.isFoldable).toBe(true)
  // one line more than fits is shown rather than counted
  const all = foldLines(lines(HEAD_LINES + TAIL_LINES + 1), { isOpen: false, width: 80 })
  expect([all.hidden, all.head.length, all.isFoldable]).toEqual([0, 9, false])
})

test('cards: opened it is whole up to a limit, and a long single line can be opened too', () => {
  const open = foldLines(lines(50), { isOpen: true, width: 80 })
  expect([open.head.length, open.hidden, open.tail.length, open.isFoldable]).toEqual([50, 0, 0, true])
  const huge = foldLines(lines(5000), { isOpen: true, width: 80 })
  expect([huge.head.length, huge.hidden]).toEqual([OPEN_LINES, 5000 - OPEN_LINES])
  const wide = foldLines('x'.repeat(300), { isOpen: false, width: 80 })
  expect([wide.hidden, wide.isFoldable]).toEqual([0, true])
  // whatever comes, what is drawn stays small
  const mad = foldLines(('y'.repeat(9000) + '\n').repeat(300), { isOpen: true, width: 80 })
  expect(mad.head.join('\n').length <= 60_000).toBe(true)
})

test('cards: blank lines around an output are no lines', () => {
  expect(linesOf('\n\na\n\nb\n\n')).toEqual(['a', '', 'b'])
  expect(linesOf('  \n')).toEqual([])
})

test('cards: waiting, running, done, failed and stopped are told apart', () => {
  expect(callState(call({ output: undefined }))).toBe('wait')
  expect(callState(call({ isRunning: true, output: undefined }))).toBe('run')
  expect(callState(call())).toBe('ok')
  expect(callState(call({ isErrored: true, output: 'Error: x' }))).toBe('bad')
  expect(callState(call({ isInterrupted: true, output: undefined }))).toBe('stop')
})

test('cards: a command’s card', () => {
  const c = cardOf(call({ input: { command: 'ls -la', description: 'Dosyaları listele' }, output: { stdout: 'a\nb', stderr: 'uyarı' } }), 'tr')
  expect(c).toMatchObject({ name: 'Bash', what: 'Dosyaları listele', state: 'ok', note: '', file: null, body: { kind: 'shell', command: 'ls -la', out: 'a\nb', err: 'uyarı' } })
  expect(cardOf(call({ output: { stdout: '', stderr: '', backgroundTaskId: 'x' } }), 'tr')?.note).toBe('arka planda')
})

test('cards: a command the stop button cut off is stopped, with what it had printed', () => {
  expect(cardOf(call({ output: { stdout: 'adım 1', stderr: '', backgroundTaskId: 'x', backgroundedByTurnAbort: true } }), 'tr')).toMatchObject({ state: 'stop', note: 'durduruldu', body: { out: 'adım 1' } })
})

test('cards: a failed command says its exit code beside the name and its words in the card', () => {
  const c = cardOf(call({ isErrored: true, output: 'Error: Exit code 2\nolmadı\nhiç olmadı' }), 'tr')
  expect(c).toMatchObject({ state: 'bad', note: 'çıkış kodu 2', body: { kind: 'shell', out: 'olmadı\nhiç olmadı' } })
  // a refusal has no code: it is still called an error
  expect(cardOf(call({ isErrored: true, output: 'The user doesn’t want to proceed' }), 'tr')).toMatchObject({ note: 'hata', body: { out: 'The user doesn’t want to proceed' } })
  expect(cardOf(call({ isInterrupted: true, output: undefined }), 'tr')).toMatchObject({ state: 'stop', note: 'durduruldu' })
})

test('cards: reading is one line, with its file', () => {
  const c = cardOf(call({ tool: 'Read', input: { file_path: '/p/a.ts' }, output: { type: 'text', file: { content: 'x\ny\n' } } }), 'tr')
  expect(c).toMatchObject({ name: 'Read', what: 'a.ts', note: '2 satır', file: '/p/a.ts', body: null })
})

const patch = { structuredPatch: [{ oldStart: 4, oldLines: 4, newStart: 4, newLines: 5, lines: [' a', ' b', '-c', '+C', '+D', ' e', ' f'] }] }

test('cards: an edit carries its changed lines with their numbers', () => {
  const rows = diffRows({}, patch)
  expect(rows).toEqual([
    { sign: ' ', at: 4, text: 'a' }, { sign: ' ', at: 5, text: 'b' }, { sign: '-', at: 6, text: 'c' },
    { sign: '+', at: 6, text: 'C' }, { sign: '+', at: 7, text: 'D' }, { sign: ' ', at: 8, text: 'e' }, { sign: ' ', at: 9, text: 'f' },
  ])
  // folded: one line around what changed
  expect(foldRows(rows, false).rows.map(r => r.text)).toEqual(['b', 'c', 'C', 'D', 'e'])
  expect(foldRows(rows, true).rows.length).toBe(7)
  const c = cardOf(call({ tool: 'Edit', input: { file_path: '/p/a.ts' }, output: patch }), 'tr')
  expect(c).toMatchObject({ name: 'Edit', what: 'a.ts', plus: 2, minus: 1, file: '/p/a.ts', body: { kind: 'diff' } })
})

test('cards: without a patch the edit is told from what was asked; a new file is all added', () => {
  expect(diffRows({ old_string: 'a', new_string: 'b\nc' }, {}).map(r => r.sign + r.text)).toEqual(['-a', '+b', '+c'])
  const made = cardOf(call({ tool: 'Write', input: { file_path: '/p/n.md', content: lines(40) }, output: { type: 'create', content: lines(40), structuredPatch: [] } }), 'tr')
  expect(made).toMatchObject({ name: 'Write', plus: 40, minus: 0 })
  if (made?.body?.kind !== 'diff') throw new Error('no diff')
  const f = foldRows(made.body.rows, false)
  expect([f.rows.length, f.hidden]).toEqual([10, 30])
  expect(f.rows[0]).toEqual({ sign: '+', at: 1, text: 'satır 1' })
  // written again with the same content: nothing to show
  expect(cardOf(call({ tool: 'Write', input: { file_path: '/p/n.md', content: 'x' }, output: { type: 'update', structuredPatch: [] } }), 'tr')?.body).toBe(null)
})

test('cards: two places of one file are parted, and control characters never get through', () => {
  const two = foldRows(diffRows({}, { structuredPatch: [{ oldStart: 1, newStart: 1, lines: ['-a\x1b[31m', '+b\x00'] }, { oldStart: 90, newStart: 90, lines: ['+z\tz'] }] }), true).rows
  expect(two.map(r => r.sign)).toEqual(['-', '+', '…', '+'])
  expect(two.map(r => r.text)).toEqual(['a', 'b', '', 'z       z'])
})

test('cards: a running call is told too; tools Claude Code draws itself are left to it', () => {
  expect(cardOf(call({ isRunning: true, output: undefined }), 'tr')).toMatchObject({ state: 'run', note: 'çalışıyor', body: { kind: 'shell', out: '' } })
  expect(cardOf(call({ tool: 'Edit', input: { file_path: '/p/a.ts', old_string: 'a', new_string: 'b' }, output: undefined }), 'tr')).toMatchObject({ state: 'wait', note: '', body: null })
  for (const tool of ['Agent', 'AskUserQuestion', 'ExitPlanMode', 'TodoWrite', 'Task']) expect(cardOf(call({ tool }), 'tr')).toBe(null)
  // what another service says while it works stays on screen
  for (const tool of ['mcp__a__b', 'WebFetch', 'WebSearch', 'Skill']) expect(cardOf(call({ tool, isRunning: true, output: undefined }), 'tr')).toBe(null)
  expect(cardOf(call({ tool: 'mcp__claude_ai_Notion__notion-search', output: {} }), 'tr')).toMatchObject({ name: 'Notion', what: 'notion-search' })
})

test('cards: the text of other tools’ answers can be opened', () => {
  const out = (tool: string, output: unknown) => {
    const b = cardOf(call({ tool, input: { pattern: 'x', query: 'x', url: 'https://a.b' }, output }), 'tr')?.body
    return b?.kind === 'shell' ? [b.command, b.out] : null
  }
  expect(out('mcp__a__b', [{ type: 'text', text: 'bir' }, { type: 'image' }, { type: 'text', text: 'iki' }])).toEqual(['', 'bir\n[görsel]\niki'])
  expect(out('Grep', { mode: 'files_with_matches', filenames: ['a.ts', 'b.ts'], numFiles: 2 })).toEqual(['', 'a.ts\nb.ts'])
  expect(out('Grep', { mode: 'content', content: 'a.ts:1:x', filenames: [], numLines: 1 })).toEqual(['', 'a.ts:1:x'])
  expect(out('WebFetch', { result: 'sayfa', code: 200 })).toEqual(['', 'sayfa'])
  expect(out('WebSearch', { results: [{ content: [{ title: 'T', url: 'https://t' }] }, 'özet'] })).toEqual(['', 'T  https://t\nözet'])
  expect(out('Skill', { success: true })).toBe(null)
})

test('cards: odd shapes never throw', () => {
  for (const input of [null, undefined, 5, 'x', { command: 5 }, { file_path: {} }]) {
    for (const output of [null, undefined, 5, 'x', [], { stdout: 5 }, { structuredPatch: [null, { lines: 5 }] }]) {
      for (const tool of ['Bash', 'Read', 'Edit', 'Write', 'Grep', 'NotebookEdit', 'mcp__x__y']) cardOf(call({ tool, input, output }), 'en')
    }
  }
})

test('cards: how many rows a message takes', () => {
  expect(saidRows('kısa', 40)).toBe(1)
  expect(saidRows('bir\niki\nüç', 40)).toBe(3)
  expect(saidRows('a '.repeat(50).trim(), 20)).toBe(5)
})

test('cards: what is cut says so', () => {
  expect(cutEnd('kısa', 10)).toBe('kısa')
  expect(cutEnd('uzun bir satır', 10)).toBe('uzun bir…')
  expect(cells(cutEnd('日本語です', 6)) <= 6).toBe(true)
})

test('cards: a long file name loses its middle, not its ending', () => {
  expect(cutMiddle('kisa.md', 20)).toBe('kisa.md')
  const cut = cutMiddle('TOPLANTI_NOTLARI_VE_EKLERI_2026.md', 20)
  expect(cells(cut) <= 20).toBe(true)
  expect(cut).toMatch(/^TOPLANTI.*….*\.md$/)
})

test('cards: a thousand cards of long outputs are worked out quickly', () => {
  const big = call({ input: { command: 'cat x' }, output: { stdout: lines(3000), stderr: '' } })
  const from = Date.now()
  for (let i = 0; i < 1000; i++) {
    const c = cardOf(big, 'tr')
    if (c?.body?.kind === 'shell') foldLines(c.body.out, { isOpen: false, width: 100 })
  }
  expect(Date.now() - from < 2000).toBe(true)
})

const shellOf = (c: Partial<Call>) => {
  const card = cardOf(call(c), 'tr')
  return { card, body: card?.body?.kind === 'shell' ? card.body : null }
}

test('cards: a long output that was cut is never shown as whole', () => {
  // `seq 1 60000`: Claude Code keeps the first 30,000 characters and the rest in a file
  const all = Array.from({ length: 60000 }, (_, i) => String(i + 1)).join('\n')
  const output = { stdout: all.slice(0, 30000), stderr: '', persistedOutputPath: '/h/tool-results/x.txt', persistedOutputSize: 348894 }
  const { body } = shellOf({ output })
  expect(body?.cut).toEqual({ path: '/h/tool-results/x.txt', size: '341 KB', hasEnd: false })
  expect(body?.out.split('\n').at(-1)).toBe('6221') // "62" is a piece of 6222
  const f = foldLines(body!.out, { isOpen: false, width: 80, cut: body!.cut })
  expect([f.head, f.tail, f.hidden > 0, f.isFoldable]).toEqual([['1', '2', '3'], [], true, true])
  // where the kept part has the true end, it is shown
  const both = shellOf({ output: { ...output, stdout: '1\n2\n3\n4\n[... left out ...]\n59996\n59997\n59998\n59999\n60000', stdoutHoldsOutputEnd: true } }).body!
  expect(foldLines(both.out, { isOpen: false, width: 80, cut: both.cut }).tail.at(-1)).toBe('60000')
  expect(foldLines(both.out, { isOpen: false, width: 80, cut: both.cut }).isFoldable).toBe(true)
  // a path that is none is not offered; the size alone still says that it was cut
  expect(shellOf({ output: { ...output, persistedOutputPath: '-x' } }).body?.cut?.path).toBe(null)
  expect(shellOf({ output: { stdout: 'a', stderr: '' } }).body?.cut).toBe(null)
})

test('cards: sizes in words', () => {
  expect([fileSize(12, 'tr'), fileSize(348894, 'tr'), fileSize(5_400_000, 'tr'), fileSize(5_400_000, 'en')]).toEqual(['12 B', '341 KB', '5,1 MB', '5.1 MB'])
})

test('cards: a picture is named with its size, not printed', () => {
  const { card, body } = shellOf({ output: { stdout: `data:image/png;base64,${'A'.repeat(4096)}`, stderr: '', isImage: true } })
  expect(card?.note).toBe('görsel · 3 KB')
  expect([body?.out, body?.err]).toEqual(['', ''])
  expect(shellOf({ output: { stdout: 'data:image/png;base64,AAAA', stderr: '', isImage: true, persistedOutputSize: 348894, persistedOutputPath: '/h/x.txt' } }).body?.cut).toBe(null)
})

test('cards: what went on in the background is not called done', () => {
  for (const output of [{ stdout: '', stderr: '', backgroundTaskId: 'x' }, { stdout: 'a', stderr: '', backgroundedByUser: true }]) expect(cardOf(call({ output }), 'tr')).toMatchObject({ state: 'back', note: 'arka planda' })
})

test('cards: a command whose words are not known yet is Claude Code’s to draw', () => {
  for (const input of [{}, { command: '' }, { command: '  \n' }]) {
    expect(cardOf(call({ input, output: undefined }), 'tr')).toBe(null)
    expect(cardOf(call({ input, output: undefined, isRunning: true }), 'tr')).toBe(null)
  }
})

test('cards: a connected tool’s answer of an unknown shape is shown as it is, shortened; pictures are named', () => {
  const out = (output: unknown) => shellOf({ tool: 'mcp__a__b', input: {}, output }).body?.out
  expect(out({ id: 7, name: 'Toplantı' })).toBe('{\n  "id": 7,\n  "name": "Toplantı"\n}')
  expect(out([{ type: 'image', source: { data: 'A'.repeat(9999) } }])).toBe('[görsel]')
  expect(out([{ type: 'text', text: 'bak' }, { type: 'image', data: 'x' }])).toBe('bak\n[görsel]')
  const long = out({ blob: 'B'.repeat(50_000), rows: Array.from({ length: 5000 }, (_, i) => ({ i })) })!
  expect(long.length < 4000).toBe(true)
  for (const none of [{}, [], null, undefined, '']) expect([none, out(none)]).toEqual([none, undefined])
})

test('cards: a very long new file costs no more than its first lines', () => {
  const content = lines(50_000, 'uzun bir satır, sekmeli\t')
  const c = cardOf(call({ tool: 'Write', input: { file_path: '/p/n.md', content }, output: { type: 'create', structuredPatch: [] } }), 'tr')
  if (c?.body?.kind !== 'diff') throw new Error('no diff')
  expect(c.plus).toBe(50_000)
  // the card leaves the lines as they came: not one has been made clean
  expect(c.body.rows.map(r => r.text).join('\n') === content).toBe(true)
  // and the drawing looks at the words of those it shows alone, however long the file is
  for (const isOpen of [false, true]) {
    const looked = new Set<number>()
    const rows = c.body.rows.map((r, i) => ({ sign: r.sign, at: r.at, get text() { looked.add(i); return r.text } }))
    const shown = foldRows(rows, isOpen)
    expect(shown.hidden).toBe(50_000 - shown.rows.length)
    expect([isOpen, looked.size]).toEqual([isOpen, shown.rows.length])
    expect(shown.rows.length).toBe(isOpen ? OPEN_LINES : 10)
    expect(shown.rows.some(r => r.text.includes('\t'))).toBe(false)
  }
})

// ---------- 1.0 ----------

test('cards: a call you refused never ran: it is neither an error nor stopped, and your own words are told', () => {
  const model = 'The user doesn\'t want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file).'
  const plain = cardOf(call({ isErrored: true, isInterrupted: true, output: 'User rejected tool use' }), 'tr')
  expect(plain).toMatchObject({ state: 'no', note: 'reddettin, çalışmadı', body: { command: 'ls', out: '' } })
  const worded = cardOf(call({ isErrored: true, output: `Error: ${model} To tell you how to proceed, the user said:\nbaşka bir şey yap` }), 'tr')
  expect(worded).toMatchObject({ state: 'no', note: 'reddettin, çalışmadı: başka bir şey yap', body: { out: '' } })
  expect(JSON.stringify(worded)).not.toContain('proceed')
  expect(cardOf(call({ tool: 'Write', input: { file_path: '/p/a.md', content: 'x' }, isErrored: true, output: `${model} STOP what you are doing.` }), 'en')).toMatchObject({ state: 'no', note: 'you refused it, not run', body: null })
  // a command that prints those words has run
  expect(callState(call({ output: { stdout: 'User rejected tool use', stderr: '' } }))).toBe('ok')
})

test('cards: a new file without content has no lines', () => {
  expect(cardOf(call({ tool: 'Write', input: { file_path: '/p/bos.txt', content: '' }, output: { type: 'create', content: '', structuredPatch: [] } }), 'tr')).toMatchObject({ plus: 0, minus: 0, note: 'boş', body: null })
})

test('cards: a folded change marks what it leaves out, and counts what a click brings', () => {
  const lines: string[] = []
  for (let i = 1; i < 50; i++) lines.push(...(i % 6 === 0 ? ['-elma', '+armut'] : [` satir ${i}`]))
  const rows = diffRows({}, { structuredPatch: [{ oldStart: 1, newStart: 1, lines }] })
  const f = foldRows(rows, false)
  expect(f.rows.slice(0, 6).map(r => [r.at, r.sign])).toEqual([[5, ' '], [6, '-'], [6, '+'], [7, ' '], [null, '…'], [11, ' ']])
  const told = f.rows.filter(r => r.sign !== '…').length
  expect(told + f.hidden).toBe(foldRows(rows, true).rows.length)
})

test('cards: marks that turn the direction are shown where you check what was written or run, and dropped from an output', () => {
  const [row] = foldRows(diffRows({ old_string: '', new_string: 'a \u202eters\u202c b\u2066' }, {}), true).rows
  expect(row?.text).toBe('a ⟨202E⟩ters⟨202C⟩ b⟨2066⟩')
  expect(commandLines('rm \u202etxt.a', 80, 5).rows).toEqual(['rm ⟨202E⟩txt.a'])
  expect(foldLines('a\u202eb', { isOpen: false, width: 80 }).head).toEqual(['ab'])
})

test('cards: signs drawn as pictures take two cells, so that a wrapped command loses nothing', () => {
  for (const ch of ['✅', '❌', '⭐', '⚡', '⏰', '❤️']) expect([ch, cells(ch)]).toEqual([ch, 2])
  expect([cells('✓'), cells('❯'), cells('🇹🇷')]).toEqual([1, 1, 2])
  const { rows } = commandLines(`echo "${'✅'.repeat(60)}"; ls`, 50, 99)
  expect(rows.every(r => cells(r) <= 50)).toBe(true)
  expect(rows.join('').split('✅').length - 1).toBe(60)
  expect(rows.at(-1)).toContain('ls')
})
