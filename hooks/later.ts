import type { EngineInterface } from 'claude-code'

const WAITS = [0, 30, 60, 120, 250, 500, 1000]

/**
 * A write that a drawing finds it needs. The engine refuses one while anything is being drawn, also from a timer that
 * a drawing started and that fires before it is through: then it is tried again a moment later. What is written is to
 * be read inside `write`, as a later drawing may have found something newer.
 */
export function afterDraw($: EngineInterface, write: () => Promise<unknown>, tried = 0): void {
  const wait = WAITS[tried]
  if (wait === undefined) return
  $.clock.after(wait, () => void write().catch(() => afterDraw($, write, tried + 1)))
}
