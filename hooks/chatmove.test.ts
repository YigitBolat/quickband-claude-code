import { expect, test } from 'claude-code/testing'

import { finishMove, walkMove } from './chatmove'
import type { ChatMove, MoveHost } from './chatmove'

// What Claude Code is, as far as the way to another folder goes: a conversation on screen, a project, and a state
// that outlives a copy of the mod but not a swap. A copy that is cut off never gets another answer.
type World = {
  here: string
  project: string
  state: ChatMove | null
  said: string[]
  trusted: boolean
  refuseLoad: string[] // conversations that cannot be loaded
  busyLoads: number // so many loads are refused, as a turn or a question is up
  noReload: boolean // no copy is started by /cd
}
const LEFT = { id: 'left', ids: ['left'], jobs: [], project: 'A', folder: '/a' }
const TO = { id: 'picked', ids: ['picked'], jobs: [], project: 'B', folder: '/b' }
const world = (more: Partial<World> = {}): World => ({ here: 'empty', project: 'A', state: null, said: [], trusted: true, refuseLoad: [], busyLoads: 0, noReload: false, ...more })
const move = (more: Partial<ChatMove> = {}): ChatMove => ({ empty: 'empty', to: TO, back: LEFT, why: '', ...more })

class Cut extends Error {}

// Runs the way in this world. Both copies run side by side, their steps mixed in an order `seed` decides; a copy is
// cut off `lives` answers after the next one was started, as Claude Code does it after /cd.
async function run(w: World, first: ChatMove | null, seed: number, lives: number) {
  let n = seed
  const random = (to: number) => (n = (n * 1103515245 + 12345) % 2147483648) % to
  const copies: { left: number }[] = []
  const all: Promise<void>[] = []
  const start = (walk: (host: MoveHost) => Promise<void>) => {
    for (const older of copies) older.left = Math.min(older.left, lives)
    const copy = { left: Infinity }
    copies.push(copy)
    all.push(
      walk(hostFor(copy)).catch(err => {
        if (!(err instanceof Cut)) throw err
      }),
    )
  }
  function hostFor(copy: { left: number }): MoveHost {
    const answer = async <T>(what: () => T, slow = 4): Promise<T> => {
      for (let i = random(slow); i > 0; i--) await Promise.resolve()
      if (copy.left-- <= 0) throw new Cut()
      return what()
    }
    return {
      get: () => answer(() => w.state),
      set: m => answer(() => void (w.state = m)),
      here: () => answer(() => w.here),
      project: () => answer(() => w.project),
      sleep: ms => answer(() => undefined, ms / 10),
      cd: folder =>
        answer(() => {
          if (!w.trusted && folder === TO.folder) return
          w.project = folder === TO.folder ? 'B' : 'A'
          if (!w.noReload) start(host => finishMove(host))
        }, 30),
      load: ({ id }) =>
        answer(() => {
          if (w.here === id) return {}
          if (w.busyLoads > 0) {
            w.busyLoads--
            throw new Error('a turn is running')
          }
          if (w.refuseLoad.includes(id)) return { skip: `no ${id}` }
          if (w.project !== (id === 'picked' ? 'B' : 'A')) throw new Error('not of this project')
          w.here = id
          w.state = null // the state starts over with the conversation
          return {}
        }),
      arrived: m => answer(() => void ((w.state = null), w.said.push(m.back !== null ? 'moved' : `back:${m.why}`))),
      lost: why => answer(() => void ((w.state = null), w.said.push(`lost:${why}`))),
    }
  }
  if (first !== null) start(host => walkMove(host, first))
  else start(host => finishMove(host))
  while (all.length > 0) await all.shift()
}
const ORDERS = 300

test('chatmove: wherever the copy that set out is cut off, the picked chat is on screen in the end', async () => {
  for (let seed = 1; seed <= ORDERS; seed++)
    for (const lives of [0, 1, 2, 3, 5, 8, 13, Infinity]) {
      const w = world()
      await run(w, move(), seed, lives)
      expect([seed, lives, w.here, w.project, w.state]).toEqual([seed, lives, 'picked', 'B', null])
    }
  const alone = world({ noReload: true }) // nothing was read anew: the same copy ends it
  await run(alone, move(), 1, Infinity)
  expect([alone.here, alone.said]).toEqual(['picked', ['moved']])
})

test('chatmove: a folder you do not trust, or a chat that cannot be loaded, brings you back with the reason', async () => {
  const stayed = world({ trusted: false })
  await run(stayed, move(), 1, 0)
  expect([stayed.here, stayed.project, stayed.said]).toEqual(['left', 'A', ['back:']])
  for (let seed = 1; seed <= ORDERS; seed++)
    for (const lives of [0, 1, 2, 3, 5, 8, 13, Infinity]) {
      const w = world({ refuseLoad: ['picked'] })
      await run(w, move(), seed, lives)
      expect([seed, lives, w.here, w.project, w.said.some(x => x.startsWith('lost'))]).toEqual([seed, lives, 'left', 'A', false])
    }
})

test('chatmove: a question or a turn in the way is waited for; nothing is loaded over a conversation you opened yourself', async () => {
  const busy = world({ busyLoads: 5 })
  await run(busy, move(), 1, 2)
  expect(busy.here).toBe('picked')
  const own = world({ here: 'mine', project: 'B', state: move() })
  await run(own, null, 1, 0)
  expect([own.here, own.state, own.said]).toEqual(['mine', null, []])
})

test('chatmove: an empty conversation that was left is not loaded; when nothing can be, that is said', async () => {
  const empty = world({ trusted: false })
  await run(empty, move({ back: { ...LEFT, id: null } }), 1, 0)
  expect([empty.here, empty.project, empty.said]).toEqual(['empty', 'A', ['back:']])
  const none = world({ refuseLoad: ['picked', 'left'] })
  await run(none, move(), 1, 0)
  expect([none.here, none.said]).toEqual(['empty', ['lost:no picked']])
})

test('chatmove: an answer that did nothing is not believed', async () => {
  const w = world({ project: 'B', state: move() })
  const host = quiet(w)
  let asked = 0
  await finishMove({ ...host, load: end => (++asked === 1 ? Promise.resolve({}) : host.load(end)) })
  expect([asked, w.here]).toEqual([2, 'picked'])
})

function quiet(w: World): MoveHost {
  return {
    get: async () => w.state,
    set: async m => void (w.state = m),
    here: async () => w.here,
    project: async () => w.project,
    sleep: async () => undefined,
    cd: async folder => void (w.project = folder === TO.folder ? 'B' : 'A'),
    load: async ({ id }) => {
      w.here = id
      w.state = null
      return {}
    },
    arrived: async () => void w.said.push('moved'),
    lost: async why => void w.said.push(`lost:${why}`),
  }
}
