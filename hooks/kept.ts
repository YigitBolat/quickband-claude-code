// What the moving pictures of the panel tell, and the rows you unfolded: kept beside the state, as a write to the state
// draws its readers and a read crosses to the engine. It all belongs to one conversation.
import type { Task } from './hub'
import type { Doing, MineCount, MineEvent } from './mine'

export type News = {
  now: { tool: string | null; detail: string; mood: string; bash: string }
  turn: { startedAt: number; lastMs: number; how: string }
  tasks: Task[]
  events: MineEvent[]
  count: MineCount
  doing: Doing
}

export const NO_NEWS: News = {
  now: { tool: null, detail: '', mood: '', bash: '' },
  turn: { startedAt: 0, lastMs: 0, how: 'answer' },
  tasks: [],
  events: [],
  count: { dig: 0, place: 0, boom: 0 },
  doing: { job: 'wait', material: 'rock' },
}

export const thisChat = {
  news: NO_NEWS,
  unfolded: [] as string[],
  // what was last written to the state, so that it is not written for nothing
  shownDoing: '',
  shownNow: '',
}

/** Another conversation. The state is not asked: within the swap's own dispatch it still answers for the one that left. */
export function forgetNews(): void {
  thisChat.news = NO_NEWS
  thisChat.unfolded = []
  thisChat.shownDoing = ''
  thisChat.shownNow = ''
}

/** The mod was read anew: what the state holds of the same conversation. Lists of another shape are empty ones. */
export function recallNews(news: News, unfolded: unknown): void {
  thisChat.news = { ...news, events: Array.isArray(news.events) ? news.events : [] }
  thisChat.unfolded = Array.isArray(unfolded) ? unfolded : []
  thisChat.shownDoing = ''
  thisChat.shownNow = ''
}
