// The usage limits as the mod shows them. Claude Code leaves a window out of its figures once its time is up, until
// the next reply opens a new one: read plainly, the five hour row would be missing just when it starts from zero.

export type Limit = { kind: string; percent: number; resetsAt?: string }

// how long each window is; other kinds (a gateway's spend limit) have no length here
export const WINDOW_MS: Record<string, number> = { five_hour: 5 * 3_600_000, seven_day: 7 * 86_400_000 }

const isOver = (l: Limit, now: number) => Date.parse(l.resetsAt ?? '') <= now

/** The rows to show: a window whose time is up is empty again, and the five hour one is always there beside the weekly one. */
export function shownLimits(limits: readonly Limit[], now: number): Limit[] {
  const rows = limits.map((l): Limit => (l.kind in WINDOW_MS && isOver(l, now) ? { kind: l.kind, percent: 0 } : l))
  const five = rows.find(l => l.kind === 'five_hour') ?? (rows.some(l => l.kind === 'seven_day') ? { kind: 'five_hour', percent: 0 } : undefined)
  return five === undefined ? rows : [five, ...rows.filter(l => l.kind !== 'five_hour')]
}

/** A share as it is written: whole, and 100 only when it is all of it. The colour goes by the same number. */
export const whole = (percent: number): number => (percent < 100 ? Math.min(99, Math.round(percent)) : Math.round(percent))
