import { expect, test } from 'claude-code/testing'
import { effortSaid, savedEffort } from './effort'

const row = (s: string) => effortSaid(`<local-command-stdout>${s}</local-command-stdout>`)

test('effort: as Claude Code 2.1.347 prints it', () => {
  expect(row('Set effort level to low (saved as your default for new sessions): Quick, straightforward')).toEqual({ level: 'low', isSession: false })
  expect(row('Set effort level to max (this session only): Maximum capability')).toEqual({ level: 'max', isSession: true })
  expect(row('Effort level set to auto')).toEqual({ level: '', isSession: false })
  expect(row('Set model to `Opus 5.5 (default)` and saved as your default for new sessions · `max` effort for this session only')).toEqual({ level: 'max', isSession: true })
  expect(row('Set model to Sonnet 5.5 and saved as your default for new sessions with high effort')).toEqual({ level: 'high', isSession: false })
  expect(row('Set model to `Haiku 5.5` and saved as your default for new sessions')).toBe(null)
  expect(row('Unknown option: saçma. Options: low, medium, high, xhigh, max, auto, ultracode [on|off]')).toBe(null)
  expect(row('Fast mode OFF')).toBe(null)
  expect(effortSaid('Set effort level to low')).toBe(null)
})

test('effort: the level saved for a model; anything else is unknown', () => {
  const file = JSON.stringify({ modelSettings: { 'claude-opus-5-5': { effortLevel: 'high' }, 'claude-haiku-5-5': {}, odd: { effortLevel: 'huge' } } })
  expect(['claude-opus-5-5', 'claude-opus-5-5[1m]', 'claude-haiku-5-5', 'odd', 'none'].map(m => savedEffort(file, m))).toEqual(['high', 'high', '', '', ''])
  expect([savedEffort('{', 'x'), savedEffort('null', 'x'), savedEffort('{}', 'x')]).toEqual(['', '', ''])
})
