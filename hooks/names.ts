// The names in ~/.claude/quickband.json. They were Turkish up to 0.20 and are English now; a file keeps the ones it
// was written with, for good. Inside the mod the first names stand, so a file is read into those. Pure.

const NAMES = {
  githubKullaniciAdi: 'githubUser',
  driveAdresi: 'driveUrl',
  siteler: 'sites',
  klasorler: 'folders',
  istemler: 'prompts',
  calismaYazilari: 'workingLines',
  animasyon: 'animation',
} as const
const ENTRY = { ad: 'name', yedek: 'fallback', metin: 'text' } as const
export type Field = keyof typeof NAMES

type Raw = Record<string, unknown>
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Whether the file has the first names: one of them is there, and none of the English ones is. */
export const isOldFile = (file: Raw): boolean => Object.keys(NAMES).some(k => k in file) && !Object.values(NAMES).some(k => k in file)

/** The name a field has in this file, or gets when it is not there yet. */
export const nameIn = (file: Raw, field: Field): string => (NAMES[field] in file ? NAMES[field] : field in file || isOldFile(file) ? field : NAMES[field])

/** A site or a prompt of the list, in the mod's own names; anything else as it is. */
export function readEntry(v: unknown): unknown {
  if (!isRaw(v)) return v
  const out: Raw = { ...v }
  for (const [old, now] of Object.entries(ENTRY)) if (v[now] !== undefined) out[old] = v[now]
  return out
}

/** A site or a prompt as this file writes them. */
export function writeEntry(file: Raw, v: Raw): Raw {
  if (isOldFile(file)) return v
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [(ENTRY as Record<string, string>)[k] ?? k, x]))
}

/** The whole file in the mod's own names. */
export function readNames(file: unknown): Raw {
  if (!isRaw(file)) return {}
  const out: Raw = { ...file }
  for (const field of Object.keys(NAMES) as Field[]) {
    const v = file[nameIn(file, field)]
    if (v === undefined) continue
    out[field] = (field === 'siteler' || field === 'istemler') && Array.isArray(v) ? v.map(readEntry) : v
  }
  return out
}

/** A {value} in a site's address, by either name. */
export const valueName = (name: string): string => Object.entries(NAMES).find(([, now]) => now === name)?.[0] ?? name
