import { expect, test } from 'claude-code/testing'
import { WORDS } from './look'
import { PHRASES, bashKind, spinKey, spinText } from './spin'

test('spin: a command is told by the word in command position, never by a word inside it', () => {
  expect(bashKind('claude plugin test . 2>&1 | tail -3')).toBe('test')
  expect(bashKind("cd /p && npm run test")).toBe('test')
  expect(bashKind('cd /p && git log --oneline')).toBe('git')
  expect(bashKind('brew install jq')).toBe('install')
  expect(bashKind('ls -la')).toBe('run')
  expect(bashKind('echo "git test install"')).toBe('run')
  expect(bashKind('grep -n pytest a.py')).toBe('run')
})

test('spin: the tool at work decides, else what the model is at', () => {
  expect(spinKey('Read', '', 'tool-use')).toBe('read')
  expect(spinKey('Bash', 'test', 'tool-use')).toBe('test')
  expect(spinKey('Bash', '', 'tool-use')).toBe('run')
  expect(spinKey('mcp__a__b', '', 'tool-use')).toBe('mcp')
  expect([null, 'thinking', 'requesting', 'responding', 'tool-input', 'tool-use'].slice(1).map(m => spinKey(null, '', m as string))).toEqual(['think', 'wait', 'answer', 'prepare', 'work'])
})

test('spin: the line says the work and what it is done to, and stays short', () => {
  const said = spinText('edit', 'register.tsx', 0, 'tr', [])
  expect(PHRASES.tr.edit).toContain(said.split(' · ')[0]!)
  expect(said.endsWith(' · register.tsx')).toBe(true)
  expect(spinText('run', 'x'.repeat(80), 0, 'tr', []).split(' · ')[1]!.length).toBe(32)
  expect(spinText('think', 'register.tsx', 0, 'tr', [])).not.toContain('·')
  expect(spinText('read', '', 0, 'en', [])).not.toContain('·')
})

test('spin: your own words stand where nothing exact can be said; the written stock list is not yours', () => {
  expect(spinText('think', '', 0, 'tr', ['Kazıyorum'])).toBe('Kazıyorum')
  expect(spinText('edit', 'a.ts', 0, 'tr', ['Kazıyorum'])).toContain('a.ts')
  expect(PHRASES.tr.think).toContain(spinText('think', '', 0, 'tr', WORDS.tr))
})

test('spin: it turns: the next seed gives another phrase', () => {
  expect(spinText('test', '', 1, 'tr', [])).not.toBe(spinText('test', '', 2, 'tr', []))
})
