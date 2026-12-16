// What the computer and the terminal say of themselves, asked once for each loading of the mod: the language "auto"
// stands for, whether this is a Mac, and what colours can be shown. The reading of the answers is pure.
import type { EngineInterface } from 'claude-code'
import type { Lang } from './i18n'

export type Machine = {
  language: Lang // what "auto" means here
  isMac: boolean
  ground: 'light' | 'dark' | '' // the terminal's background; '' when it does not say
  isDeep: boolean // every colour is shown as it is; else it is rounded to one of 256
  isPlain: boolean // NO_COLOR: no colours at all
}
export const MAC: Machine = { language: 'en', isMac: true, ground: '', isDeep: true, isPlain: false }

/** The first one that says something decides: Claude Code's own setting, the system's list, the locale. */
export function languageOf(said: { claude?: string | undefined; apple?: string | undefined; locale?: string | undefined }): Lang {
  const claude = (said.claude ?? '').trim()
  if (claude !== '' && !/^(auto|default)\b/i.test(claude)) return /^(tr\b|tr[-_]|turk|türk)/i.test(claude) ? 'tr' : 'en'
  // defaults read -g AppleLanguages: ("tr-TR", "en-TR"), one to a line
  const first = /[A-Za-z][\w-]*/.exec(said.apple ?? '')?.[0] ?? said.locale ?? ''
  return /^tr\b|^tr[-_]/i.test(first) ? 'tr' : 'en'
}

/** COLORFGBG is "words;ground" (or "words;default;ground") in the numbers of the 16 colours. */
export function groundOf(colorfgbg: string | undefined): Machine['ground'] {
  const n = /;(\d+)$/.exec(colorfgbg ?? '')?.[1]
  return n === undefined ? '' : Number(n) === 7 || (Number(n) > 8 && Number(n) <= 15) ? 'light' : 'dark'
}

/** Where Claude Code sends colours as they are. Seen in 2.1.346; where it is not certain the answer is no. */
export function isDeepColor(env: { colorterm?: string | undefined; term?: string | undefined; program?: string | undefined; tmux?: string | undefined }): boolean {
  if (env.tmux) return false
  return env.colorterm === 'truecolor' || env.program === 'iTerm.app' || env.term === 'xterm-ghostty' || env.term === 'xterm-kitty'
}

export async function askMachine($: EngineInterface, wantsLanguage: boolean): Promise<Machine> {
  const orNothing = async <T,>(answer: Promise<T>): Promise<T | undefined> => {
    try {
      return await answer
    } catch {
      return undefined
    }
  }
  const platform = (await orNothing($.session.info()))?.platform
  const isMac = platform === undefined || platform === 'macos' || platform === 'unknown'
  let language: Lang = 'en'
  if (wantsLanguage) {
    const claude = (await orNothing($.config.list()))?.find(r => r.key === 'language')?.value
    const apple = isMac ? await orNothing($.process.run(['defaults', 'read', '-g', 'AppleLanguages'], { timeoutMs: 3000 })) : undefined
    language = languageOf({
      claude: typeof claude === 'string' ? claude : '',
      apple: apple?.exitCode === 0 ? apple.stdout : '',
      locale: (await $.env.get('LC_ALL')) || (await $.env.get('LC_MESSAGES')) || (await $.env.get('LANG')),
    })
  }
  return {
    language,
    isMac,
    ground: groundOf(await $.env.get('COLORFGBG')),
    isDeep: isDeepColor({ colorterm: await $.env.get('COLORTERM'), term: await $.env.get('TERM'), program: await $.env.get('TERM_PROGRAM'), tmux: await $.env.get('TMUX') }),
    isPlain: Boolean(await $.env.get('NO_COLOR')),
  }
}
