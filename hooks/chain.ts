// Where a step of Claude's stands among the others: the first after your message, or one that follows another, and
// whether something has come after it. The thin line between the dots is drawn from this. Pure.

export type Place = {
  isFirst: boolean // nothing of Claude's stands between your message and it
  next: 'step' | 'end' | 'open' // what follows: another step, your words, or nothing yet
}
type Row = { role: string; text: string; toolUses: readonly { tool_use_id: string }[]; uuid?: string | undefined }

/** Places by the row's id (a text) or the call's. A part of a conversation says nothing of what stood before it. */
export function places(rows: readonly Row[], isWhole: boolean): Map<string, Place> {
  const out = new Map<string, Place>()
  let before: 'you' | 'step' | 'unknown' = isWhole ? 'you' : 'unknown'
  let last: Place | null = null
  const follow = (what: 'step' | 'end') => {
    if (last !== null) last.next = what
    last = null
  }
  const add = (id: string | undefined) => {
    follow('step')
    const place: Place = { isFirst: before === 'you', next: 'open' }
    if (id !== undefined && before !== 'unknown') out.set(id, place)
    last = place
    before = 'step'
  }
  for (const r of rows) {
    const isSaid = r.text.trim() !== ''
    if (r.role === 'user') {
      if (!isSaid) continue // the answers of tools
      follow('end')
      before = 'you'
      continue
    }
    if (isSaid) add(r.uuid)
    for (const u of r.toolUses) add(u.tool_use_id)
  }
  return out
}
