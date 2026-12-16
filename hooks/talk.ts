// What the rows of the conversation need to know of each other: where a step stands (chain.ts).
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'
import { keep } from './bounded'
import { places } from './chain'
import { afterDraw } from './later'
import type { Place } from './chain'

const stepTick = atom({ plugin: 'quickband', key: 'stepTick' } as const, 0) // something came after an open row

const NEAR = 12 // rows read for a new step: it stands at the end
const ALL = 4096 // the most Claude Code gives at once
const TRIES = 2 // a row that is in no list (another agent's transcript) is not looked for again and again
const KEPT = 3 * ALL // places remembered: more than one reading can bring
const UNKNOWN: Place = { isFirst: false, next: 'end' }

const known = new Map<string, Place>()
const missed = new Map<string, number>()
const shownOpen = new Set<string>() // texts drawn without a line below, as nothing had followed them
let whole: Promise<void> | null = null

let added = 0 // rows since the start, as far as they are told
let asked = -1 // what it was when the newest rows were last read
/** A row was added: what stood at the end may be followed by now. */
export const rowAdded = (): void => void added++

export function forgetPlaces() {
  asked = -1
  known.clear()
  missed.clear()
  shownOpen.clear()
}

async function learn($: EngineInterface, last: number) {
  const rows = await $.session.messages({ last })
  if (!Array.isArray(rows)) return
  for (const [id, place] of places(rows, rows.length < last)) keep(known, id, place, KEPT)
  let isNews = false
  for (const id of shownOpen) {
    if (known.get(id)?.next === 'open') continue
    shownOpen.delete(id)
    isNews = true
  }
  if (isNews) afterDraw($, () => update($, stepTick, n => n + 1))
}

/** Where the text or the call with this id stands. Never throws: without an answer it is a step like any other. */
export async function placeOf($: EngineInterface, id: string): Promise<Place> {
  const at = known.get(id)
  // nothing has come since it was found at the end: a row that is drawn many times asks once
  if (at !== undefined && (at.next !== 'open' || asked === added)) return at
  if ((missed.get(id) ?? 0) >= TRIES) return UNKNOWN
  try {
    const now = added
    await learn($, NEAR)
    asked = now
    if (!known.has(id)) {
      whole ??= learn($, ALL).finally(() => {
        whole = null
      })
      await whole
    }
  } catch {
    /* the row is drawn all the same */
  }
  const now = known.get(id)
  if (now === undefined) keep(missed, id, (missed.get(id) ?? 0) + 1, ALL)
  return now ?? UNKNOWN
}

/** The same for a text; it is drawn again once something follows it. */
export async function placeOfText($: EngineInterface, id: string): Promise<Place> {
  const place = await placeOf($, id)
  if (place.next === 'open') {
    shownOpen.add(id)
    await read($, stepTick)
  }
  return place
}

/** Columns the conversation has: a row's viewport is its own column, less than the window beside a panel. */
export const columnsOf = (e: { viewport?: { columns: number } }): number => Math.max(20, e.viewport?.columns ?? 80)
