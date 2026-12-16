import { expect, test } from 'claude-code/testing'
import { shownLimits, whole } from './limits'

const NOW = Date.parse('2026-12-14T08:48:00.000Z')
const week = { kind: 'seven_day', percent: 56, resetsAt: '2026-12-15T13:00:00.000Z' }
const five = { kind: 'five_hour', percent: 3, resetsAt: '2026-12-14T13:40:00.000Z' }

test('limits: open windows are shown as they are, the five hour one first', () => {
  expect(shownLimits([week, five], NOW)).toEqual([five, week])
})

test('limits: the five hour window left out between two windows is shown empty', () => {
  expect(shownLimits([week], NOW)).toEqual([{ kind: 'five_hour', percent: 0 }, week])
})

test('limits: a window whose time is up is empty, not the old share', () => {
  expect(shownLimits([{ ...five, percent: 97, resetsAt: '2026-12-14T01:50:00.000Z' }, week], NOW)).toEqual([{ kind: 'five_hour', percent: 0 }, week])
})

test('limits: nothing is made up without a subscription window', () => {
  expect(shownLimits([], NOW)).toEqual([])
  const spend = { kind: 'spend_limit', percent: 12 }
  expect(shownLimits([spend], NOW)).toEqual([spend])
})

test('limits: 100 is said only when it is all', () => {
  expect([0, 0.4, 69.6, 99.4, 99.9, 100, 130.2].map(whole)).toEqual([0, 0, 70, 99, 99, 100, 130])
})
