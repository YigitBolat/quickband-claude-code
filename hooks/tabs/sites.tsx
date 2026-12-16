// The sites tab: your bookmarks as buttons, adding and removing them, and what still has to be filled in.
import type { Key } from '../i18n'
import { valueName } from '../names'
import { plain } from './kit'
import type { Kit } from './kit'

export type Site = { ad: string; url: string; yedek?: string }

// what the example file has where your own value goes
export const PLACEHOLDER = /KULLANICI_ADINIZ|KLASOR_ID|YOUR_[A-Z_]+/

export const isSite = (s: unknown): s is Site => {
  const x = s as Partial<Site> | null
  return !!x && typeof x.ad === 'string' && x.ad.trim() !== '' && typeof x.url === 'string'
}

// Where a site's button goes, and what to say when its address is not filled in yet (then the fallback, if any).
export function siteTarget(s: Site, values: object): { url: string; missing: Key | null } {
  let unfilled = ''
  const url = s.url.replace(/\{(\w+)\}/g, (_m, name: string) => {
    const k = valueName(name)
    const v = (values as Record<string, unknown>)[k]
    if (typeof v !== 'string' || v === '') {
      unfilled ||= k
      return ''
    }
    return v
  })
  if (unfilled === '' && url !== '' && !PLACEHOLDER.test(url)) return { url, missing: null }
  const missing = unfilled === 'driveAdresi' ? 'siteNeedsDrive' : unfilled === 'githubKullaniciAdi' ? 'siteNeedsGithub' : 'siteNeedsUrl'
  return { url: typeof s.yedek === 'string' ? s.yedek : '', missing }
}

// A web address as typed by hand. Without "https://" a name with a dot means it, and this computer or a name with a port
// means "http://", as servers there speak. null: it is no address.
export function typedUrl(said: string): string | null {
  const s = said.trim()
  if (s === '' || /\s/.test(s)) return null
  const named = /^https?:\/\//i.test(s)
  if (!named && /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(s)) return null
  const host = /^(?:[^/?#@]*@)?(\[[0-9a-f:.]+\]|[^/?#:@[\]]+)(:\d+)?(?=[/?#]|$)/i.exec(named ? s.replace(/^https?:\/\//i, '') : s)
  const name = host?.[1]
  if (name === undefined || !(name.startsWith('[') || /^[^.]+(?:\.[^.]+)*\.?$/.test(name))) return null
  if (named) return s.replace(/^https?/i, x => x.toLowerCase())
  const isHere = /^(?:localhost|127(?:\.\d+){3}|0\.0\.0\.0|\[::1\])$/i.test(name)
  const isNear = !name.includes('.') && host?.[2] !== undefined
  if (!name.includes('.') && !isHere && !isNear) return null
  return `${isHere || isNear ? 'http' : 'https'}://${s}`
}

export type SitesProps = {
  sites: Site[]
  values: object // the config's own values, for {githubUser} and the like
  removing: boolean // a click on a site asks to remove it
  asking: { ad: string; url: string } | null
  skipped: number // entries of the file that are no site
  notList: boolean // the file has sites, but no list of them
  onOpen: (s: Site) => unknown
  onAsk: (s: Site | null) => unknown
  onRemove: (s: Site) => unknown
  onAdd: () => unknown
  onMode: () => unknown
  onFile: () => unknown
}

export function sitesView(k: Kit, p: SitesProps) {
  const { Box, Text, Button, t } = k
  // a grid: every link gets the same width, so they line up in columns
  const cell = Math.max(10, ...p.sites.map(s => s.ad.length)) + 5
  const unfilled = p.sites.map(s => ({ s, missing: siteTarget(s, p.values).missing })).filter(x => x.missing !== null)
  const asked = p.asking
  return (
    <Box flexDirection="column">
      {p.sites.length === 0 ? <Text color={k.colors.muted}>{t('noSites')}</Text> : null}
      <Box flexDirection="row" flexWrap="wrap">
        {p.sites.map((s, i) => (
          <Box key={`b:site:${i}`} width={cell}>
            {p.removing ? (
              <Button key={`siterm:${i}`} plain hover={{ color: k.colors.bad, bold: true }} onPress={() => p.onAsk(s)}>
                <Text color={k.colors.bad}>× </Text>
                <Text>{plain(s.ad)}</Text>
              </Button>
            ) : (
              <Button key={`site:${i}`} plain hover={{ color: k.accent, underline: true, bold: true }} onPress={() => p.onOpen(s)}>
                <Text color={k.colors.tabs.sites ?? k.accent}>↗ </Text>
                <Text>{plain(s.ad)}</Text>
              </Button>
            )}
          </Box>
        ))}
      </Box>
      {asked === null ? null : (
        <Box key="b:siteask" flexDirection="row" columnGap={2} marginTop={1} flexWrap="wrap">
          <Text color={k.colors.warn}>{t('siteRemoveAsk', plain(asked.ad))}</Text>
          {k.action('siterm:yes', t('siteRemoveYes'), () => p.onRemove(asked), k.colors.bad)}
          {k.action('siterm:no', t('chatCancel'), () => p.onAsk(null))}
        </Box>
      )}
      {unfilled.length === 0 ? null : (
        <Box flexDirection="column" marginTop={1}>
          {unfilled.map((x, i) => (
            <Text key={`need:${i}`} color={k.colors.warn} wrap="wrap">{`⚠ ${plain(x.s.ad)}: ${t(x.missing!)}`}</Text>
          ))}
        </Box>
      )}
      {p.notList ? <Text color={k.colors.warn} wrap="wrap">{t('sitesNotList')}</Text> : null}
      {p.skipped === 0 ? null : <Text color={k.colors.warn} wrap="wrap">{t(p.skipped === 1 ? 'skippedOne' : 'skippedSites', p.skipped)}</Text>}
      <Box flexDirection="row" columnGap={3} flexWrap="wrap" marginTop={1}>
        {k.action('site:add', t('siteAdd'), p.onAdd)}
        {p.sites.length === 0 ? null : k.action('site:remove', p.removing ? t('done') : t('siteRemove'), p.onMode, k.colors.muted)}
        {k.action('openfile', t('openFile'), p.onFile, k.colors.muted)}
      </Box>
      <Text color={k.colors.muted} wrap="wrap">{p.removing ? t('siteRemoveHint') : t('sitesHint')}</Text>
    </Box>
  )
}
