import { expect, test } from 'claude-code/testing'

import { fitLine, isChatId, isJobId, lineCells, padLine, plainLine, readChat, tidyTitle } from './chats'

const jsonl = (...rows: unknown[]) => rows.map(r => JSON.stringify(r)).join('\n') + '\n'
const ID = '11111111-1111-4111-8111-111111111111'
const NEXT = '22222222-2222-4222-8222-222222222222'
const asked = (content: string, more: Record<string, unknown> = {}) => ({ type: 'user', entrypoint: 'cli', cwd: '/Users/u/proj', message: { role: 'user', content }, ...more })
const answered = (more: Record<string, unknown> = {}) => ({ type: 'assistant', entrypoint: 'cli', message: { role: 'assistant', content: [{ type: 'text', text: 'ok' }] }, ...more })

test('chats: only UUIDs are conversation ids, only 8 hex digits are job ids', () => {
  expect(isChatId(ID)).toBe(true)
  for (const bad of ['memory', 's1', `${ID}x`, `../${ID}`, '', '11111111-1111-4111-8111-11111111111/']) expect([bad, isChatId(bad)]).toEqual([bad, false])
  expect(isJobId('5dc1b065')).toBe(true)
  for (const bad of ['5dc1b06', '5dc1b0655', '../5dc1b', 'pins.json', '-5dc1b06']) expect([bad, isJobId(bad)]).toEqual([bad, false])
})

test('chats: a conversation says its folders, its names and whether anything was said', () => {
  const file = readChat(
    jsonl(asked('diski temizle'), answered()),
    jsonl(asked('bir de bu', { cwd: '/Users/u/a' }), { type: 'ai-title', aiTitle: 'Temizlik' }, { type: 'custom-title', customTitle: 'Disk' }),
  )!
  expect(file).toMatchObject({ custom: 'Disk', generated: 'Temizlik', said: true, asked: ['diski temizle', 'bir de bu'], cwds: ['/Users/u/proj', '/Users/u/a'], continuedIn: null })
  expect(readChat(jsonl({ type: 'ai-title', aiTitle: 'Boş' }), '')).toMatchObject({ said: false, generated: 'Boş', custom: null, asked: [] })
})

test('chats: an empty custom title, written last, takes the name away again', () => {
  const rows = jsonl(asked('soru'), answered(), { type: 'custom-title', customTitle: 'Eski ad' }, { type: 'ai-title', aiTitle: 'Başlık' }, { type: 'custom-title', customTitle: '' })
  expect(readChat(rows, '')).toMatchObject({ custom: null, generated: 'Başlık' })
  expect(readChat(rows + jsonl({ type: 'custom-title', customTitle: 'Yeni ad' }), '')).toMatchObject({ custom: 'Yeni ad' })
})

test('chats: "continued-in" names where the conversation went on, unless it was carried on here too', () => {
  const moved = { type: 'continued-in', sessionId: ID, continuedInSessionId: NEXT }
  const after = [{ type: 'cost-state' }, { type: 'last-prompt' }]
  expect(readChat(jsonl(asked('soru'), answered()), jsonl(moved, ...after))).toMatchObject({ continuedIn: NEXT })
  expect(readChat(jsonl(asked('soru'), answered()), jsonl(moved, asked('buradan devam')))).toMatchObject({ continuedIn: null })
  // only an id that could be a file is followed
  expect(readChat(jsonl(asked('soru'), { ...moved, continuedInSessionId: '../../x' }), '')).toMatchObject({ continuedIn: null })
})

test('chats: a program run is not a conversation', () => {
  expect(readChat(jsonl(asked('x', { entrypoint: 'sdk-cli' })), '')).toBeNull()
  expect(readChat(jsonl(asked('x', { entrypoint: 'sdk-ts' })), '')).toBeNull()
  expect(readChat(jsonl(asked('x', { entrypoint: 'claude-vscode' })), '')).not.toBeNull()
})

test('chats: a title is one plain line, whatever stands in the file', () => {
  expect(plainLine('\u001b[31mERROR\u001b[0m build\u0007 failed')).toBe('ERROR build failed')
  expect(plainLine('ad\u0092i\u0085x\u007f')).toBe('ad i x')
  expect(plainLine('a\tb\r\nc')).toBe('a b c')
  expect(plainLine('a\u202eb\u2066c')).toBe('abc')
  expect(plainLine('x\ud83d y')).toBe('x y') // half an emoji
  expect(plainLine('👨‍👩‍👧 ok')).toBe('👨‍👩‍👧 ok')
  expect(plainLine('k'.repeat(200_000)).length).toBe(400)
  const file = readChat(jsonl(asked('\u001b[1mkırmızı\u0007'), answered(), { type: 'ai-title', aiTitle: 'A\u009b1mB' }, { type: 'custom-title', customTitle: 'C\u0000D' }), '')!
  expect(file).toMatchObject({ asked: ['kırmızı'], generated: 'A 1mB', custom: 'C D' })
  expect(tidyTitle('"Bir\u0007 başlık."')).toBe('Bir başlık')
})

test('chats: what starts with "<" is yours unless the tag is one Claude Code writes', () => {
  expect(readChat(jsonl(asked('<div>merhaba</div> bunu düzelt')), '')).toMatchObject({ asked: ['<div>merhaba</div> bunu düzelt'] })
  for (const written of ['<command-name>/x</command-name>', '<local-command-stdout>x</local-command-stdout>', '<bash-input>ls</bash-input>', '<system-reminder>\nx', '<task-notification>x', '<ide_opened_file>x</ide_opened_file>', '[Request interrupted by user]'])
    expect([written, readChat(jsonl(asked(written)), '')!.asked]).toEqual([written, []])
  // the editor's note stands in a block of its own before your words
  const blocks = [{ type: 'text', text: '<ide_opened_file>a.ts</ide_opened_file>' }, { type: 'text', text: 'şunu düzelt' }]
  expect(readChat(jsonl({ ...asked(''), message: { role: 'user', content: blocks } }), '')!.asked).toEqual(['şunu düzelt'])
  expect(readChat(jsonl(asked('\n\n<pasted_content id="b475">\nilk satır\nikinci\n</pasted_content id="b475">')), '')!.asked).toEqual(['ilk satır'])
  expect(readChat(jsonl({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 5 }] } }, asked('sonra')), '')!.asked).toEqual(['sonra'])
})

test('chats: a chat of yours stays in the list after a program wrote into it', () => {
  const program = asked('-p ile', { entrypoint: 'sdk-cli' })
  expect(readChat(jsonl(asked('terminalde'), answered(), program, answered({ entrypoint: 'sdk-cli' })), '')).toMatchObject({ asked: ['terminalde', '-p ile'], said: true })
  expect(readChat(jsonl(program, answered({ entrypoint: 'sdk-cli' }), asked('sonra ben')), '')).not.toBeNull()
  expect(readChat(jsonl(program, answered({ entrypoint: 'sdk-cli' }), { type: 'attachment', entrypoint: 'cli' }), '')).toBeNull()
})

test('chats: a name given before the first message is yours; one a /clear handed on is not', () => {
  const name = (n: string) => [{ type: 'custom-title', customTitle: n }, { type: 'agent-name', agentName: n }]
  const cleared = asked('<command-name>/clear</command-name>\n            <command-message>clear</command-message>')
  const byMod = { type: 'system', subtype: 'informational', content: 'quickband: cleared the conversation' }
  const renamed = { type: 'system', subtype: 'local_command', content: '<command-name>/rename</command-name>\n <command-args>Ad</command-args>' }
  // claude -n, /rename first: written again after the first message
  expect(readChat(jsonl(...name('Ad'), asked('ilk'), ...name('Ad'), answered()), '')).toMatchObject({ custom: 'Ad', carried: false })
  expect(readChat(jsonl(...name('Ad'), renamed, asked('ilk'), answered()), '')).toMatchObject({ custom: 'Ad', carried: false })
  for (const how of [cleared, byMod]) {
    expect(readChat(jsonl(...name('Eski'), how, asked('ilk'), ...name('Eski'), answered()), '')).toMatchObject({ custom: null, carried: true, asked: ['ilk'] })
    expect(readChat(jsonl(...name('Eski'), how, asked('ilk'), answered(), ...name('Yeni')), '')).toMatchObject({ custom: 'Yeni' })
    expect(readChat(jsonl(...name('Eski'), how, asked('ilk'), answered(), renamed, ...name('Eski')), '')).toMatchObject({ custom: 'Eski' }) // the same name, given by you
  }
})

test('chats: a row is measured in cells and never cut inside a sign', () => {
  expect(lineCells('日本語')).toBe(6)
  expect(fitLine('日本語のタイトル', 9)).toBe('日本語の…')
  expect(lineCells(padLine('日本語のタイトル', 10))).toBe(10)
  expect(padLine('한국어', 10)).toBe('한국어    ')
  expect(fitLine('emoji 🎉 klasör', 8)).toBe('emoji …')
  expect(fitLine('👨‍👩‍👧👨‍👩‍👧👨‍👩‍👧', 5)).toBe('👨‍👩‍👧👨‍👩‍👧…')
  expect(padLine('kısa', 6)).toBe('kısa  ')
  expect(fitLine('tam sığan', 9)).toBe('tam sığan')
})

test('chats: a first message that was pasted names the chat by its words, not by the tag around it', () => {
  const pasted = '\n\n<pasted_content id="b475">\nPlan the move\nsecond line\n</pasted_content id="b475">\n'
  expect(readChat(jsonl(asked(pasted)), '')).toMatchObject({ asked: ['Plan the move'] })
  expect(readChat(jsonl(asked('<command-name>/clear</command-name>')), '')?.asked ?? []).toEqual([]) // still no message
})
