// The theme page of the settings tab: the palettes with a taste of their colours, the picture behind the
// conversation, and the way to Claude Code's own theme.
import { BACKDROPS, DENSITIES, sceneFor } from '../backdrop'
import type { Backdrop, Density } from '../backdrop'
import type { Key, Lang } from '../i18n'
import { ACCENTS, PALETTES, PALETTE_IDS, themeName } from '../palette'
import type { Accent, Palette, PaletteId } from '../palette'
import type { Kit } from './kit'

export type ThemeProps = {
  palette: PaletteId
  accent: Accent
  isFilled: boolean
  isPlain: boolean // NO_COLOR: the chosen one is told by brackets
  backdrop: Backdrop
  density: Density
  language: Lang
  isFullscreen: boolean
  isBusy: boolean // Claude is working: a command waits
  isUsed: boolean // Claude Code has this palette's theme already
  onPalette: (id: PaletteId) => unknown
  onTheme: () => unknown
}

type Choice = { value: string | boolean; label: string; selected: boolean }
export type ThemeKit = Kit & { choiceRow: (field: string, choices: Choice[]) => unknown }

// four colours that tell one palette from another
export const taste = (p: Palette): string[] => [p.accent, p.accent2, p.tabs.sites ?? p.good, p.tabs.folders ?? p.warn]

export function themePage(k: ThemeKit, p: ThemeProps): unknown[] {
  const { Box, Text, Button, t, colors: c } = k
  const names = PALETTE_IDS.map(id => PALETTES[id].name[p.language])
  const nameW = Math.max(...names.map(n => n.length))
  const now = PALETTES[p.palette]
  const scene = sceneFor(p.backdrop, p.palette)
  return [
    <Text key="pal" color={c.title} bold>{t('set_palette')}</Text>,
    ...PALETTE_IDS.map((id, i) => {
      const isChosen = id === p.palette
      return (
        <Box key={`b:pal:${id}`}>
          {/* with a Box in it the button is a card: the pointer draws a bar at its left and leaves the colours alone */}
          <Button key={`set:palette:${id}`} plain onPress={() => (isChosen ? undefined : p.onPalette(id))}>
            <Box flexDirection="row">
              {taste(PALETTES[id]).map((color, n) => <Text key={`c${n}`} backgroundColor={color}>{'  '}</Text>)}
              <Box paddingLeft={2}>
                <Text bold={isChosen} {...(isChosen ? { color: c.chipText, backgroundColor: c.accent } : {})}>{isChosen && p.isPlain ? `[${names[i]!}]`.padEnd(nameW + 2) : ` ${names[i]!.padEnd(nameW)} `}</Text>
              </Box>
              <Box paddingLeft={1}>
                <Text color={c.muted} wrap="truncate-end">{PALETTES[id].note[p.language]}</Text>
              </Box>
            </Box>
          </Button>
        </Box>
      )
    }),
    now.scheme === 'light' ? <Text key="light" color={c.warn} wrap="wrap">{t('th_light')}</Text> : null,
    <Box key="gap" height={1} />,
    k.choiceRow('backdrop', BACKDROPS.map(v => ({ value: v, label: t(`bd_${v}` as Key), selected: p.backdrop === v }))),
    scene === 'none' ? null : k.choiceRow('backdropDensity', DENSITIES.map(v => ({ value: v, label: t(`den_${v}` as Key), selected: p.density === v }))),
    p.isFullscreen ? null : <Text key="classic" color={c.muted} wrap="wrap">{t('bd_classic')}</Text>,
    now.panel === undefined ? null : k.choiceRow('panelFill', [true, false].map(v => ({ value: v, label: t(`fill_${v}` as Key), selected: p.isFilled === v }))),
    k.choiceRow('accent', ACCENTS.map(v => ({ value: v, label: t(`acc_${v}` as Key), selected: p.accent === v }))),
    <Box key="theme" flexDirection="column" marginTop={1}>
      <Text color={c.title} bold>{t('th_head')}</Text>
      {now.scheme === 'any' ? (
        <Text color={c.muted} wrap="wrap">{t('th_any')}</Text>
      ) : p.isUsed ? (
        <Text color={c.good}>{t('th_used', themeName(now))}</Text>
      ) : null}
      {p.isUsed ? null : k.action('theme:open', t(now.scheme === 'any' ? 'th_change' : 'th_open'), p.onTheme)}
      {p.isUsed || now.scheme === 'any' ? null : <Text color={c.muted} wrap="wrap">{t('th_pick', themeName(now))}</Text>}
      {p.isUsed || !p.isBusy ? null : <Text color={c.warn} wrap="wrap">{t('th_busy')}</Text>}
    </Box>,
  ]
}
