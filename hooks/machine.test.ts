import { expect, test } from 'claude-code/testing'
import { groundOf, isDeepColor, languageOf } from './machine'

test('machine: "auto" is Turkish on a Turkish Mac and English anywhere else', () => {
  expect(languageOf({ apple: '(\n    "tr-TR",\n    "en-TR"\n)\n' })).toBe('tr')
  expect(languageOf({ apple: '(\n    tr\n)\n' })).toBe('tr')
  expect(languageOf({ apple: '(\n    "en-US",\n    "tr-US"\n)\n', locale: 'tr_TR.UTF-8' })).toBe('en') // the first one counts
  expect(languageOf({ apple: '', locale: 'tr_TR.UTF-8' })).toBe('tr')
  for (const locale of ['en_US.UTF-8', 'C', 'C.UTF-8', 'trv_TW', '', undefined]) expect(languageOf({ locale })).toBe('en')
})

test('machine: the language you set in Claude Code wins over the system’s', () => {
  const apple = '("en-US")'
  for (const claude of ['tr', 'Turkish', 'türkçe', 'tr-TR']) expect(languageOf({ claude, apple })).toBe('tr')
  for (const claude of ['english', 'japanese']) expect(languageOf({ claude, apple: '("tr-TR")' })).toBe('en')
  for (const claude of ['', ' ', 'Default (English)', 'auto']) expect(languageOf({ claude, apple: '("tr-TR")' })).toBe('tr')
})

test('machine: the ground of the terminal is told only where the terminal tells it', () => {
  expect(['0;15', '0;7', '12;default;15', '15;0', '7;8', '15;default;0', '0;default', '', undefined].map(groundOf)).toEqual(['light', 'light', 'light', 'dark', 'dark', 'dark', '', '', ''])
})

test('machine: colours are rounded unless it is certain that they are not', () => {
  expect(isDeepColor({ colorterm: 'truecolor', program: 'Apple_Terminal' })).toBe(true)
  expect(isDeepColor({ program: 'iTerm.app' })).toBe(true)
  expect(isDeepColor({ term: 'xterm-kitty' })).toBe(true)
  expect(isDeepColor({ term: 'xterm-256color', program: 'Apple_Terminal' })).toBe(false)
  expect(isDeepColor({ colorterm: '24bit' })).toBe(false) // as Claude Code has it
  expect(isDeepColor({ colorterm: 'truecolor', term: 'tmux-256color', tmux: '/tmp/tmux-501/default,1,0' })).toBe(false)
  expect(isDeepColor({})).toBe(false)
})
