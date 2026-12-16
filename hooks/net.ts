// Whether Claude can be reached, told without sending anything: by what Claude Code reports of its own requests,
// and by what the machine says of its network (`scutil --nwi`, a local look). Pure.

// 'retry': a request failed and is tried again. It cannot be told apart from an overloaded server there, so it
// is not called "no internet". 'offline': the machine has no network, or a turn ended because nothing answered.
export type Link = 'ok' | 'retry' | 'offline'
// down: the machine has no network; fault: what the requests tell
export type Net = { down: boolean; fault: 'none' | 'retry' | 'failed' }

export const ONLINE: Net = { down: false, fault: 'none' }

export const linkOf = (n: Net): Link => (n.fault === 'retry' ? (n.down ? 'offline' : 'retry') : n.down || n.fault === 'failed' ? 'offline' : 'ok')

// A piece of a response arriving. 'engine' pieces are Claude Code's own (a retry's mark among them); any
// other is the model's answer, and then the line works, whatever was thought before.
export const onPiece = (n: Net, kind: string): Net => (kind === 'engine' ? n : ONLINE)

// a request failed and Claude Code is about to try it again
export const onRetry = (n: Net): Net => (n.fault === 'retry' ? n : { ...n, fault: 'retry' })

// The codes of a connection that never got through. The error's text is all there is and starts with
// "API Error:"; an answer that only talks about one of these is no error.
const LOST = /^\s*API Error:[^\n]*\([^()\n]*\b(?:ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ENETUNREACH|EAI_AGAIN)\b[^()\n]*\)/
export const isNetworkError = (answer: string): boolean => typeof answer === 'string' && LOST.test(answer)

// Your turn is over, for whatever reason: nothing is retried any more. Only a lost connection is remembered.
// `said`: the texts that may name the error. On 2.1.346 the turn's answer is empty then, and the error stands in
// a row of its own.
export function afterTurn(n: Net, reason: string, ...said: string[]): Net {
  const fault = reason === 'error' && said.some(isNetworkError) ? 'failed' : 'none'
  return fault === n.fault ? n : { ...n, fault }
}

// What `scutil --nwi` says: each protocol ends with a "REACH : flags 0x..." line. 0x2 is "reachable", 0x4
// "a connection has to be made first", which is none yet. No such line: it cannot be told.
export function nwiSays(out: string): boolean | undefined {
  if (typeof out !== 'string') return undefined
  const flags = [...out.matchAll(/^\s*REACH\s*:\s*flags\s+0x([0-9a-f]+)/gim)].map(m => parseInt(m[1]!, 16))
  return flags.length === 0 ? undefined : flags.some(f => (f & 0x2) !== 0 && (f & 0x4) === 0)
}

// A new reading of the machine's network. Only a network that is back (it was seen gone) says that requests
// will get through again: one that was there all along says nothing about a server that did not answer.
export function afterNwi(n: Net, up: boolean | undefined): Net {
  if (up === undefined || up === !n.down) return n
  return up ? ONLINE : { ...n, down: true }
}
