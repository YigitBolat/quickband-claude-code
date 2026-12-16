import { expect, test } from 'claude-code/testing'
import { codeId, headLines, printable, runStarts, splitReply, toolMark, unwrapPastes } from './chatflow'

test('chatflow: a reply is split around its top-level code', () => {
  expect(splitReply('a\n\n```ts\nconst x = 1\n```\n\nb')).toEqual([{ kind: 'md', text: 'a' }, { kind: 'code', language: 'ts', source: 'const x = 1' }, { kind: 'md', text: 'b' }])
  expect(splitReply('````md\n```js\n1\n```\n````')).toEqual([{ kind: 'code', language: 'md', source: '```js\n1\n```' }])
})

test('chatflow: an open fence, an empty one and one in a list stay markdown', () => {
  for (const said of ['x\n```ts\nhalf', '```\n```', '- a\n  ```sh\n  ls\n  ```']) expect(splitReply(said)).toEqual([{ kind: 'md', text: said }])
})

test('chatflow: small helpers', () => {
  expect(printable('a\x1b[1m\r\n\tb')).toBe('a[1m\n\tb')
  expect(headLines('1\n2\n3', 2)).toEqual({ shown: '1\n2', more: 1 })
  expect(codeId('ts', 'a')).toBe(codeId('ts', 'a'))
  expect(codeId('ts', 'a') === codeId('js', 'a')).toBe(false)
  expect(['Read', 'Edit', 'Bash', 'Grep', 'mcp__a__b'].map(toolMark)).toEqual(['≡', '✎', '❯', '⌕', '·'])
})

test('chatflow: only the first call after something said opens a run', () => {
  const use = (...ids: string[]) => ids.map(tool_use_id => ({ tool_use_id }))
  const rows = [
    { text: 'do it', toolUses: [] },
    { text: '', toolUses: use('a') },
    { text: '', toolUses: [] }, // its result
    { text: '', toolUses: use('b') },
    { text: 'now the other', toolUses: use('c', 'd') },
  ]
  expect([...runStarts(rows)]).toEqual([['a', true], ['b', false], ['c', true], ['d', false]])
})

test('chatflow: the tags around a paste are not shown', () => {
  expect(unwrapPastes('\n\n<pasted_content id="de0a">\none\ntwo\n</pasted_content id="de0a">\n')).toBe('one\ntwo\n')
  expect(unwrapPastes('see <pasted_content> in the middle')).toBe('see <pasted_content> in the middle')
})
