import { expect, test } from 'claude-code/testing'
import { keep } from './bounded'

test('bounded: the oldest go first, and one used again is new', () => {
  const m = new Map<string, number>()
  for (let i = 0; i < 10; i++) keep(m, `k${i}`, i, 3)
  expect([...m.keys()]).toEqual(['k7', 'k8', 'k9'])
  keep(m, 'k7', 70, 3)
  keep(m, 'k10', 10, 3)
  expect([...m]).toEqual([['k9', 9], ['k7', 70], ['k10', 10]])
})
