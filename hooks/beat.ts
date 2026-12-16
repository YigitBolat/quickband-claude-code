// The clock of everything that moves. Each picture the terminal gets paints the whole panel anew, so two timers that fire
// apart cost twice: here they are brought together, and fire in the same moment. Runs in the surface modules.
export const SMOOTH_MS = 166 // six pictures a second
export const CALM_MS = 333 // three

type Surface = { every: (ms: number, fn: () => void) => () => void }
type Mover = { surface: Surface; ms: number; fn: () => void; stop: () => void; at: number; off: number } // off: how far behind the first one it was last

const movers: Mover[] = [] // the first one gives the time
const APART = 25 // two pictures, when they are further apart than this

function tick(m: Mover): void {
  const now = Date.now()
  const took = now - m.at
  m.at = now
  // one whose surface went without a word does not tick any more; one that comes back (the computer slept) is taken in again
  for (let i = movers.length - 1; i >= 0; i--) if (now - movers[i]!.at > movers[i]!.ms * 3 + 1000) movers.splice(i, 1)
  if (!movers.includes(m)) movers.push(m)
  // judged only while the time between two ticks is what it should be, and when it was so twice: a busy moment is no reason
  if (movers[0] === m && Math.abs(took - m.ms) < m.ms / 5) {
    for (const o of movers) {
      if (o === m) continue
      const round = Math.min(m.ms, o.ms)
      const off = (now - o.at) % round
      const isApart = Math.min(off, round - off) > APART
      const isSame = Math.abs(off - o.off) < APART
      o.off = isApart ? off : -round
      if (!isApart || !isSame) continue
      o.stop()
      o.at = now
      try {
        o.stop = o.surface.every(o.ms, () => tick(o))
      } catch {
        o.at = 0 // its surface has gone: the next tick leaves it out
      }
    }
  }
  m.fn()
}

/** Calls `fn` every `ms` milliseconds, together with whatever else moves. Returns what ends it. */
export function beat(surface: Surface, ms: number, fn: () => void): () => void {
  const m: Mover = { surface, ms, fn, stop: () => undefined, at: Date.now(), off: -ms }
  movers.push(m)
  m.stop = surface.every(ms, () => tick(m))
  return () => {
    m.stop()
    const i = movers.indexOf(m)
    if (i >= 0) movers.splice(i, 1)
  }
}

/** How many things move now; for the tests. */
export const moving = (): number => movers.length
