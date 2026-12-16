import { expect, test } from 'claude-code/testing'
import { places } from './chain'

const you = (text: string) => ({ role: 'user', text, toolUses: [], uuid: `u:${text}` })
const answer = { role: 'user', text: '', toolUses: [], uuid: 'r' }
const said = (uuid: string, ...calls: string[]) => ({ role: 'assistant', text: uuid, toolUses: calls.map(tool_use_id => ({ tool_use_id })), uuid })
const called = (...calls: string[]) => ({ role: 'assistant', text: '', toolUses: calls.map(tool_use_id => ({ tool_use_id })), uuid: 'x' })

test('chain: the first step after your words is the first, the rest follow, the newest is open', () => {
  const p = places([you('bir'), said('a'), called('t1'), answer, said('b'), you('iki'), called('t2'), answer, said('c')], true)
  expect(Object.fromEntries(p)).toEqual({
    a: { isFirst: true, next: 'step' },
    t1: { isFirst: false, next: 'step' },
    b: { isFirst: false, next: 'end' },
    t2: { isFirst: true, next: 'step' },
    c: { isFirst: false, next: 'open' },
  })
})

test('chain: text and calls in one row, several calls at once', () => {
  const p = places([you('x'), said('a', 't1', 't2')], true)
  expect([p.get('a')?.next, p.get('t1'), p.get('t2')]).toEqual(['step', { isFirst: false, next: 'step' }, { isFirst: false, next: 'open' }])
})

test('chain: of a part nothing is guessed about its first row', () => {
  const p = places([said('a'), called('t1'), you('x'), said('b')], false)
  expect(p.has('a')).toBe(false)
  expect(p.get('t1')?.isFirst).toBe(false)
  expect(p.get('b')).toEqual({ isFirst: true, next: 'open' })
})
