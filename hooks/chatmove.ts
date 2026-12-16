// Going to a chat of another folder. A conversation is loaded only into the project it belongs to, and Claude Code's
// /cd takes the one on screen along: so an empty one is put on screen first, and the move is checked before anything
// is loaded. /cd also makes Claude Code read the mods anew, this one too: whatever it was awaiting is cut off there.
// So where the way leads is kept in `$.state`, which outlives that, and the copy that starts walks on from it.
// No $ here: what is done goes through the host, so that every way it can break off is tested.

// id null: nothing was said there, it was empty; `ids` and `jobs` are all the parts of that chat, to see who has it
export type MoveEnd = { id: string | null; ids: string[]; jobs: string[]; project: string; folder: string }
export type ChatMove = {
  empty: string // the empty conversation on screen on the way: with any other there the move is over
  to: MoveEnd
  back: MoveEnd | null // what was left; null when this is the way back
  why: string // why it is the way back
}

export type MoveHost = {
  get: () => Promise<ChatMove | null>
  set: (move: ChatMove | null) => Promise<unknown>
  here: () => Promise<string>
  project: () => Promise<string>
  sleep: (ms: number) => Promise<unknown>
  cd: (folder: string) => Promise<unknown>
  load: (end: MoveEnd & { id: string }) => Promise<{ skip?: string }> // looks first whether somebody has it by now: it may have been asked for minutes ago
  arrived: (move: ChatMove) => Promise<unknown> // on screen: what was picked or, with `why`, what was left
  lost: (why: string) => Promise<unknown> // not even the way back worked
}

const STEP_MS = 250
const TRIES = 40 // the swap is refused while a question or a turn is up: ten seconds of that
const OTHER_COPY_MS = 1500 // the time the copy that /cd starts has to take over
const STAYED = '' // /cd ended without moving and without a word: you answered that you do not trust the folder

const said = (err: unknown) => (err instanceof Error ? err.message : String(err))

/** The whole way. The move is written down before the first step that may cut this copy off. */
export async function walkMove(host: MoveHost, move: ChatMove): Promise<void> {
  await host.set(move)
  let why = STAYED
  if ((await host.project()) !== move.to.project) {
    try {
      await host.cd(move.to.folder)
    } catch (err) {
      why = said(err)
    }
    if ((await host.project()) === move.to.project) await host.sleep(OTHER_COPY_MS)
  }
  await finishMove(host, { why, walked: move.to })
}

/** From /cd on: by the copy that gave the command, or by the one that was started meanwhile. Both may be at it:
 * loading twice is loading once. `walked`: where this copy has just been sent by its own /cd. */
export async function finishMove(host: MoveHost, { why = STAYED, walked }: { why?: string; walked?: MoveEnd } = {}): Promise<void> {
  let last: ChatMove | null = null
  for (let tries = 0; ; tries++) {
    const now = await host.get()
    const move: ChatMove | null = now ?? last // the state starts over when the other copy has loaded it
    if (move === null) return
    last = move
    if ((await host.here()) !== move.empty) {
      if ((await host.here()) === move.to.id) await host.arrived(move)
      else if (now !== null) await host.set(null) // you went somewhere else yourself
      return
    }
    if (now === null) return // the other copy has ended it here
    if ((await host.project()) !== move.to.project) {
      // its own /cd has ended without getting there; another copy's may still be under way
      if (walked?.project === move.to.project) return await turnBack(host, move, why)
      // the copy that was on the way back was cut off before its /cd
      if (tries >= TRIES / 2) return move.back === null ? await walkMove(host, move) : await turnBack(host, move, why)
    } else if (move.to.id === null) {
      await host.arrived(move)
      return
    } else {
      try {
        const { skip } = await host.load({ ...move.to, id: move.to.id })
        if (skip !== undefined) return await turnBack(host, move, skip)
        // its word is not taken for it: a copy started anew is answered what an earlier one was, and nothing is done
        if ((await host.here()) === move.to.id) return void (await host.arrived(move))
        if (tries >= TRIES) return await turnBack(host, move, why)
      } catch (err) {
        if (tries >= TRIES) return await turnBack(host, move, said(err))
      }
    }
    await host.sleep(STEP_MS)
  }
}

async function turnBack(host: MoveHost, move: ChatMove, why: string): Promise<void> {
  if (move.back !== null) return await walkMove(host, { empty: move.empty, to: move.back, back: null, why })
  await host.set(null)
  await host.lost(move.why || why)
}
