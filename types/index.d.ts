// the mining scene (hooks/mine.ts keeps the same shapes)
export type MineMaterial = 'rock' | 'code' | 'text' | 'config' | 'web' | 'data' | 'crystal' | 'powder'
export type MineEvent = { n: number; kind: 'dig' | 'place' | 'boom'; material?: MineMaterial }
export type MineDoing = { job: 'wait' | 'think' | 'carve' | 'plan' | 'inspect' | 'drill' | 'build' | 'fuse' | 'helper'; material: MineMaterial }
export type MineCount = Record<'dig' | 'place' | 'boom', number>
// folder: where the chat was working then (records made before v0.18 have none)
export type OutputItem = { path: string; at: number; session: string; folder?: string }
// a conversation: `ids` are the files and jobs it is made of; `mark` says who else is running it
export type ChatRow = { id: string; ids: string[]; title: string; at: number; pinned: boolean; folder: string; mark: '' | 'open' | 'back' | 'busy' }
// hits: the files whose messages hold the words; done: the query that has been searched to the end; partial: some
// files could not be searched, or none, as the program for it is missing
export type ChatFind = { on: boolean; query: string; hits: string[]; done: string; partial: '' | 'some' | 'perl' }
export type ChatList = { rows: ChatRow[]; here: string; more: boolean; error: string | null }
// on the way to a chat of another folder (hooks/chatmove.ts)
export type ChatMoveEnd = { id: string | null; ids: string[]; jobs: string[]; project: string; folder: string }
export type ChatMove = { empty: string; to: ChatMoveEnd; back: ChatMoveEnd | null; why: string }
export type ChatAsk = { id: string; kind: '' | 'delete' | 'close' | 'busy' | 'window' | 'off'; stops: boolean; why?: string }

declare module 'claude-code' {
  interface PluginState {
    quickband: {
      view: string
      dayOffset: number
      outputs: OutputItem[]
      active: string | null
      message: string | null
      firstRun: boolean
      notifyTrouble: string
      tick: number
      statusTick: number
      figuresTick: number
      projectTick: number
      ageTick: number
      footTick: number
      skyTick: number
      pictureTick: number
      weekTick: number
      changePages: number
      outFilter: string
      outScope: 'chat' | 'folder' | 'all'
      outPages: { of: string; n: number }
      settingsPage: string
      voice: string
      voiceFrame: number
      voiceSwitch: boolean
      files: string[]
      filesLocked: boolean
      filesShown: number
      filesListed: boolean
      turnNow: string
      turnSince: number
      asksYou: string
      footHeight: number
      menu: string
      panel: boolean
      ground: string
      chats: ChatList
      chatPages: number
      chatAsk: ChatAsk
      chatMove: ChatMove | null
      toolOpen: string[]
      siteMode: boolean
      siteAsk: { ad: string; url: string } | null
      chatFind: ChatFind
      effort: string
      remote: string
      mineEvents: MineEvent[]
      mineCount: MineCount
      mineDoing: MineDoing
      net: { down: boolean; fault: 'none' | 'retry' | 'failed' }
      boxText: boolean
      stepTick: number
      mini: { open: boolean; model: 'haiku' | 'sonnet' | 'opus'; turns: { role: 'user' | 'assistant'; text: string; cut?: true }[]; busy: boolean; error: string }
      miniView: number
      hubNow: { tool: string | null; detail: string; mood: string; bash: string }
      spinTick: number
      hubTasks: { id: string; subject: string; active: string; status: 'pending' | 'in_progress' | 'completed' }[]
      hubTurn: { startedAt: number; lastMs: number; how: string }
    }
  }
}
