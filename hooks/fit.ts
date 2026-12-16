// How much of the project tab stands in a panel of so many rows, so that the chats under it stay in view. Pure.

export const PAGE = 10 // changed files shown at a time
export const CHATS_KEPT = 4 // chats that stay in view
const FEWEST = 3 // files that are worth the chart beside them

/** Rows the list of changed files takes: a blank one, the files, the count of the others, the hint. */
export const listRows = (shown: number, all: number): number => (all === 0 ? 0 : 2 + shown + (all > shown ? 1 : 0))

/** Rows that parts of these widths take, put side by side as long as they fit. */
export function packRows(widths: readonly number[], gap: number, room: number): number {
  let rows = 0
  let used = 0
  for (const w of widths) {
    if (rows > 0 && used + gap + w <= room) used += gap + w
    else {
      rows++
      used = w
    }
  }
  return rows
}

/**
 * The files shrink first; when fewer than three would be left beside the chart, the chart goes and they have its
 * room. One file is always there, with the count of the others.
 */
export function fitTab(o: { rows: number; fixed: number; chart: number; files: number }): { files: number; hasChart: boolean } {
  const most = Math.min(o.files, PAGE)
  const fits = (room: number) => {
    let n = most
    while (n > 0 && listRows(n, o.files) > room) n--
    return n
  }
  const room = o.rows - o.fixed
  const beside = fits(room - o.chart)
  if (room >= o.chart && beside >= Math.min(most, FEWEST)) return { files: beside, hasChart: true }
  return { files: Math.max(Math.min(1, most), fits(room)), hasChart: false }
}
