import { expect, test } from 'claude-code/testing'
import { ONLINE, afterNwi, afterTurn, isNetworkError, linkOf, nwiSays, onPiece, onRetry } from './net'
import type { Net } from './net'

// what `scutil --nwi` prints, with and without a network
const nwi = (v4: string, v6: string) => `Network information

IPv4 network interface information
     en0 : flags      : 0x5 (IPv4,DNS)
           reach      : 0x00000002 (Reachable)

   REACH : flags ${v4}

IPv6 network interface information
   No IPv6 states found


   REACH : flags ${v6}

Network interfaces: en0
`
const YES = '0x00000002 (Reachable)'
const NO = '0x00000000 (Not Reachable)'
const OFF = `Network information

IPv4 network interface information
   No IPv4 states found


   REACH : flags ${NO}

IPv6 network interface information
   No IPv6 states found


   REACH : flags ${NO}

Network interfaces:
`

test('net: scutil says there is a network when either protocol reaches out', async () => {
  expect(nwiSays(nwi(YES, NO))).toBe(true)
  expect(nwiSays(nwi(NO, YES))).toBe(true)
  expect(nwiSays(nwi('0x00000003 (Reachable,Transient Connection)', NO))).toBe(true)
  expect(nwiSays(OFF)).toBe(false)
  // a connection that would have to be made first is none yet
  expect(nwiSays(nwi('0x00000007 (Reachable,Transient Connection,Connection Required)', NO))).toBe(false)
  // anything else says nothing either way
  expect(nwiSays('')).toBeUndefined()
  expect(nwiSays('scutil: command not found')).toBeUndefined()
  expect(nwiSays(undefined as unknown as string)).toBeUndefined()
})

test('net: only an API error that names a lost connection counts as one', async () => {
  for (const code of ['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', 'ENETUNREACH', 'EAI_AGAIN']) {
    expect(isNetworkError(`API Error: Unable to connect to API (${code})`)).toBe(true)
  }
  expect(isNetworkError('API Error: Connection error. (ECONNREFUSED)\n')).toBe(true)
  expect(isNetworkError('API Error: 529 Overloaded')).toBe(false)
  expect(isNetworkError('API Error: 401 {"error":"bad key"}')).toBe(false)
  // an answer that only talks about such an error is not one
  expect(isNetworkError('Node prints (ENOTFOUND) when a name cannot be resolved.')).toBe(false)
  expect(isNetworkError('Your log says "API Error: x (ENOTFOUND)".')).toBe(false)
  expect(isNetworkError('')).toBe(false)
  expect(isNetworkError(undefined as unknown as string)).toBe(false)
})

test('net: a retry, then a failed turn; a turn that ends any other way leaves nothing behind', async () => {
  expect(linkOf(ONLINE)).toBe('ok')
  const retrying = onRetry(ONLINE)
  expect(linkOf(retrying)).toBe('retry')
  expect(linkOf(afterTurn(retrying, 'error', 'API Error: x (ENOTFOUND)'))).toBe('offline')
  for (const [reason, answer] of [['answer', 'done'], ['aborted', ''], ['error', 'API Error: 529 Overloaded'], ['refusal', '']] as const) {
    expect(linkOf(afterTurn(retrying, reason, answer))).toBe('ok')
  }
  // any of the texts of the turn's end can name it: the answer is empty when the error stands in a row of its own
  expect(linkOf(afterTurn(retrying, 'error', '', 'API Error: x (ECONNREFUSED)'))).toBe('offline')
  expect(linkOf(afterTurn(retrying, 'answer', '', 'API Error: x (ECONNREFUSED)'))).toBe('ok')
  // a retry does not take back what is already known to be worse
  expect(linkOf(onRetry(afterTurn(ONLINE, 'error', 'API Error: x (ECONNREFUSED)')))).toBe('retry')
})

test('net: a piece of the answer ends every doubt; Claude Code\'s own pieces do not', async () => {
  const worst: Net = { down: true, fault: 'retry' }
  for (const kind of ['text', 'thinking', 'tool', 'input', 'stop']) expect(onPiece(worst, kind)).toBe(ONLINE)
  expect(onPiece(worst, 'engine')).toBe(worst)
})

test('net: the machine\'s own word: no network is offline at once, and its return clears everything', async () => {
  const down = afterNwi(ONLINE, false)
  expect(linkOf(down)).toBe('offline')
  expect(linkOf(afterNwi(onRetry(ONLINE), false))).toBe('offline')
  // a turn ending does not bring the network back
  expect(linkOf(afterTurn(down, 'aborted', ''))).toBe('offline')
  const failed: Net = { down: true, fault: 'failed' }
  expect(linkOf(afterNwi(failed, true))).toBe('ok')
  // a network that never went away says nothing about a server that did not answer
  const unanswered = afterTurn(ONLINE, 'error', 'API Error: x (ENOTFOUND)')
  expect(linkOf(afterNwi(unanswered, true))).toBe('offline')
  // and when it cannot be told, nothing changes
  expect(afterNwi(down, undefined)).toBe(down)
})
