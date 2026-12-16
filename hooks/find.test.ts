import { expect, test } from 'claude-code/testing'
import { fold, MESSAGE_LINE, queryWords, searchInput, SKIPPED_LINE, TEXT_START, titleMatches, WRITTEN_TEXT } from './find'

test('find: Turkish letters and case do not matter', async () => {
  expect(fold('  Çıktı   IŞIK İğne ')).toBe('cikti isik igne')
  expect(titleMatches('Yan panel Çıktıları', 'cikti')).toBe(true)
  expect(titleMatches('Yan panel Çıktıları', 'ÇIKTI panel')).toBe(true) // any order
  expect(titleMatches('Yan panel', 'panel disk')).toBe(false)
  expect(titleMatches('Yan panel', '')).toBe(true)
})

// The program is perl; its patterns are read by JavaScript too, so what it must and must not find is checked here
// (that both find the same was checked over real files).
const finds = (query: string, ...rows: unknown[]) => {
  const words = queryWords(query)
  if (words === null) return false
  const lines = rows.map(r => JSON.stringify(r)).filter(l => new RegExp(MESSAGE_LINE).test(l) && !new RegExp(SKIPPED_LINE).test(l))
  const texts = lines
    .flatMap(l => [...l.matchAll(new RegExp(`(?:${TEXT_START})((?:[^"\\\\]|\\\\.)*)"`, 'g'))].map(m => JSON.parse(`"${m[1]!}"`) as string))
    .filter(x => !new RegExp(WRITTEN_TEXT).test(x))
  const plain = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return words.every(w => texts.some(x => new RegExp(w.map(letter => `(?:${letter.map(plain).join('|')})`).join('')).test(x)))
}
const said = (content: unknown, next: Record<string, unknown> = {}) => ({ type: 'user', message: { role: 'user', content }, uuid: 'u', ...next })
const replied = (content: unknown) => ({ type: 'assistant', message: { model: 'm', role: 'assistant', content }, uuid: 'u' })

test('find: what you typed and what Claude answered is found, words in any order and message', async () => {
  expect(finds('sohbet', said('Sohbeti silebilelim'))).toBe(true)
  expect(finds('CIKTI', said('şu çıktıyı göster'))).toBe(true)
  expect(finds('iki bir', said('bir\niki'))).toBe(true)
  expect(finds('a "b" c', said('a "b" c'))).toBe(true)
  expect(finds('c:\\d', said('c:\\d'))).toBe(true)
  expect(finds('1+1 (x)', said('kaç eder 1+1 (x)?'))).toBe(true)
  expect(finds('panel', said([{ type: 'image', source: { data: 'AA' } }, { type: 'text', text: 'şu [paneli] düzelt' }]))).toBe(true)
  expect(finds('yanit', replied([{ type: 'text', text: 'İşte yanıtım' }]))).toBe(true)
  expect(finds('yanit soru', said('soru şu'), replied([{ type: 'text', text: 'yanıt bu' }]))).toBe(true)
  expect(finds('yok', said('Sohbeti silebilelim'))).toBe(false)
  expect(finds('soru yok', said('soru şu'))).toBe(false)
})

test('find: what Claude Code, a command, an agent or a tool wrote is not', async () => {
  expect(finds('panel', said('panel', { isMeta: true }))).toBe(false)
  expect(finds('panel', said('panel', { isSidechain: true }))).toBe(false)
  expect(finds('panel', said('panel', { isCompactSummary: true }))).toBe(false)
  expect(finds('panel', said('<command-name>panel</command-name>'))).toBe(false)
  expect(finds('panel', said([{ tool_use_id: 't', type: 'tool_result', content: 'panel' }]))).toBe(false)
  expect(finds('panel', replied([{ type: 'tool_use', id: 't', name: 'Write', input: { content: 'panel' } }]))).toBe(false)
  expect(finds('panel', { type: 'attachment', attachment: { content: 'panel' } })).toBe(false)
  // a word that is only a field's name is not in what was said
  expect(finds('role', said('merhaba'))).toBe(false)
  expect(queryWords('a')).toBe(null)
  expect(queryWords('  ')).toBe(null)
})

test('find: the word as you typed it is found in any script', () => {
  const text = 'El niño quiere un café. Müller fährt. Привет, мой город, ещё раз. 한국어 질문입니다. ガラス 東京 हिन्दी में. Καλός ΚΌΣΜΟΣ. việt nam. Straße'
  for (const word of ['niño', 'café', 'CAFÉ', 'müller', 'fährt', 'мой', 'МОЙ', 'ещё', '질문', '한국어', 'ガラス', '東京', '東', 'हिन्दी', 'में', 'καλός', 'κόσμος', 'việt', 'Straße'])
    expect([word, finds(word, said(text))]).toEqual([word, true])
  for (const word of ['カラス', '일문', 'nina', 'मैं']) expect([word, finds(word, said(text))]).toEqual([word, false])
  expect(finds('café', said('cafe\u0301 noir'))).toBe(true) // letter and mark apart, as in the names of files
  expect(finds('cafe\u0301', said('café noir'))).toBe(true)
  expect(finds('café', said('CAFE noir'))).toBe(true)
  expect(finds('çıktı', said('CIKTI'))).toBe(true)
  expect(titleMatches('Café 한국어 ガラス', 'cafe')).toBe(true)
  expect(titleMatches('Café 한국어 ガラス', '한국')).toBe(true)
  expect(titleMatches('ガラス', 'カラス')).toBe(false)
  expect(queryWords('東')).not.toBe(null)
})

test('find: only what you and Claude said counts: not CLAUDE.md, reminders or the requests kept in the file', () => {
  const reminder = '<system-reminder>\nCodebase and user instructions are shown below'
  expect(finds('instructions', { type: 'api-request-blob', sessionId: 's', hash: 'h', message: { role: 'user', content: [{ type: 'text', text: reminder }] } })).toBe(false)
  expect(finds('tamam', { type: 'api-request-blob', message: { role: 'assistant', content: [{ type: 'text', text: 'tamam' }] } })).toBe(false)
  expect(finds('instructions', { parentUuid: null, ...said(reminder) })).toBe(false)
  expect(finds('tamam', { parentUuid: 'p', type: 'progress', data: { message: { message: { role: 'assistant', content: [{ type: 'text', text: 'tamam' }] } } } })).toBe(false)
  const both = said([{ type: 'text', text: reminder }, { type: 'text', text: 'asıl sözüm "burada"' }])
  expect(finds('instructions', both)).toBe(false)
  expect(finds('sozum', both)).toBe(true)
  expect(finds('zurafa', said('<div>merhaba</div> bunu düzelt zürafa'))).toBe(true)
  expect(finds('uzun', said('\n\n<pasted_content id="b">\nuzun metin\n</pasted_content id="b">'))).toBe(true)
  // a message you typed while Claude worked is kept only as a queued one
  expect(finds('araya', { type: 'queue-operation', operation: 'enqueue', content: 'araya giren söz' })).toBe(true)
  expect(finds('araya', { type: 'queue-operation', operation: 'enqueue', content: '<task-notification>araya</task-notification>' })).toBe(false)
})

test('find: the words go to the program as data, a line each, whatever is in them', () => {
  const input = searchInput(queryWords('a" $(x)\n@{[`id`]}')!, ['/p/a.jsonl', '/p/b.jsonl'])
  const lines = input.split('\n')
  expect(lines[0]).toBe('3')
  expect(lines.length).toBe(1 + 3 + 2 + 1)
  expect(lines[1]!.split('\x1e').at(-1)).toBe('"')
  expect(lines[3]!.split('\x1e').map(x => x.split('\x1f')[0]).join('')).toBe('@{[`id`]}')
  expect(lines.slice(4, 6)).toEqual(['/p/a.jsonl', '/p/b.jsonl'])
})
