import { expect, test } from 'claude-code/testing'
import { NO_NEWS, forgetNews, thisChat, recallNews } from './kept'
import type { News } from './kept'

const chat = (n: number): News => ({
  now: { tool: 'Bash', detail: `iş ${n}`, mood: 'tool', bash: '' },
  turn: { startedAt: n * 1000, lastMs: n, how: 'answer' },
  tasks: [{ id: `g${n}`, subject: 'x', status: 'pending' } as never],
  events: [{ n, kind: 'boom', material: 'rock' } as never],
  count: { dig: n, place: n, boom: n },
  doing: { job: 'fuse', material: 'rock' } as never,
})
const all = () => JSON.parse(JSON.stringify(thisChat))
const EMPTY = { news: NO_NEWS, unfolded: [], shownDoing: '', shownNow: '' }

test('kept: /clear and /resume leave nothing of the conversation before, and the next one has its own', () => {
  forgetNews()
  const none = JSON.stringify(NO_NEWS)
  recallNews(chat(1), ['a1'])
  Object.assign(thisChat, { shownDoing: 'a', shownNow: 'a' }) // as after a write
  expect(all()).toEqual({ news: chat(1), unfolded: ['a1'], shownDoing: 'a', shownNow: 'a' })
  forgetNews()
  expect(all()).toEqual(EMPTY)
  recallNews(chat(2), ['b1', 'b2'])
  expect(all()).toEqual({ ...EMPTY, news: chat(2), unfolded: ['b1', 'b2'] })
  forgetNews()
  expect(all()).toEqual(EMPTY)
  expect(JSON.stringify(NO_NEWS)).toBe(none)
})

test('kept: a value that is added later is forgotten too', () => {
  forgetNews()
  const keys = Object.keys(thisChat) as (keyof typeof thisChat)[]
  for (const k of keys) (thisChat as Record<string, unknown>)[k] = 'of the chat before'
  forgetNews()
  for (const k of keys) expect([k, JSON.stringify(thisChat[k]).includes('before')]).toEqual([k, false])
})

test('kept: after a reload lists of another shape are empty ones', () => {
  recallNews({ ...chat(1), events: 'x' as never }, { a: 1 })
  expect([thisChat.news.events, thisChat.unfolded, thisChat.news.count]).toEqual([[], [], chat(1).count])
})
