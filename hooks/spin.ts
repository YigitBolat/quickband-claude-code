// The line that turns while Claude works: what is being done, said lightly. Pure: names in, text out.
import type { Lang } from './i18n'
import { WORDS, wordFor } from './look'

export type SpinKey =
  | 'think' | 'wait' | 'answer' | 'prepare' | 'work'
  | 'read' | 'search' | 'write' | 'edit' | 'test' | 'git' | 'install' | 'run' | 'websearch' | 'webfetch' | 'agent' | 'mcp'

// with no tool at work there is nothing exact to say: here your own words may stand
const GENERAL: ReadonlySet<SpinKey> = new Set(['think', 'wait', 'work'])

export const PHRASES: Readonly<Record<Lang, Readonly<Record<SpinKey, readonly string[]>>>> = {
  tr: {
    think: ['Kafa yoruyorum', 'Beynimi ısıtıyorum', 'Çarklar dönüyor', 'Bir saniye, düşünüyorum'],
    wait: ['İsteği postaladım, bekliyorum', 'Yanıt yolda', 'Hatta bekliyorum'],
    answer: ['Yanıtı yazıyorum', 'Kalem oynatıyorum', 'Cümleleri diziyorum'],
    prepare: ['Aleti hazırlıyorum', 'Sıradaki hamleyi kuruyorum', 'Kolları sıvıyorum'],
    work: ['İş başındayım', 'Tıkır tıkır çalışıyorum', 'Elim dolu'],
    read: ['Gözlüğü taktım, okuyorum', 'Satır satır süzüyorum', 'Sayfaları çeviriyorum'],
    search: ['Samanlıkta iğne arıyorum', 'Dosyaları didikliyorum', 'Her taşın altına bakıyorum'],
    write: ['Sıfırdan yazıyorum', 'Boş sayfayı dolduruyorum', 'Yeni dosya döşüyorum'],
    edit: ['Kodu yontuyorum', 'Tornavidayla düzeltiyorum', 'İnce ayar çekiyorum'],
    test: ['Testleri koşturuyorum', 'Kodu sınava sokuyorum', 'Yeşil ışık bekliyorum'],
    git: ['Git defterini karıştırıyorum', 'Dallar arasında geziyorum', 'Git ile uğraşıyorum'],
    install: ['Paket kargosu bekliyorum', 'Kutuları açıyorum, kurulum var', 'Kurulum yapıyorum'],
    run: ['Terminale fısıldıyorum', 'Komut koşturuyorum', 'Siyah ekranla konuşuyorum'],
    websearch: ['İnterneti karıştırıyorum', 'Dünyaya soruyorum', 'Ağda iz sürüyorum'],
    webfetch: ['Sayfayı indirip okuyorum', 'Siteye misafirliğe gittim', 'Sayfanın altını üstüne getiriyorum'],
    agent: ['Çırağa iş verdim', 'Yardımcıyı bekliyorum', 'İşi paslaştım'],
    mcp: ['Komşuya soruyorum', 'Dış servise uğradım', 'Bağlı araçla konuşuyorum'],
  },
  en: {
    think: ['Scratching my head', 'Warming up the brain', 'Gears are turning', 'One second, thinking'],
    wait: ['Sent it off, waiting', 'Answer is on its way', 'Holding the line'],
    answer: ['Writing the answer', 'Moving the pen', 'Lining up sentences'],
    prepare: ['Getting the tool ready', 'Setting up the next move', 'Rolling up my sleeves'],
    work: ['On the job', 'Busy busy', 'Hands full'],
    read: ['Glasses on, reading', 'Going line by line', 'Turning pages'],
    search: ['Hunting a needle in the hay', 'Picking through files', 'Looking under every stone'],
    write: ['Writing from scratch', 'Filling a blank page', 'Laying a new file'],
    edit: ['Whittling the code', 'Fixing it with a screwdriver', 'Fine-tuning'],
    test: ['Running the tests', 'Giving the code an exam', 'Waiting for green'],
    git: ['Leafing through git', 'Hopping between branches', 'Wrestling with git'],
    install: ['Waiting for the parcel', 'Unboxing, installing', 'Installing'],
    run: ['Whispering to the terminal', 'Running a command', 'Talking to the black screen'],
    websearch: ['Rummaging the internet', 'Asking the world', 'Tracking it online'],
    webfetch: ['Fetching a page to read', 'Paying a site a visit', 'Turning the page upside down'],
    agent: ['Gave the apprentice a job', 'Waiting for the helper', 'Passed it on'],
    mcp: ['Asking the neighbours', 'Dropped by a service', 'Talking to a connector'],
  },
}

// What a shell command is for, by the word in command position. The command itself is never shown.
export function bashKind(command: string): 'test' | 'git' | 'install' | 'run' {
  const at = (words: string) => new RegExp(`(?:^|[;&|\\n(]\\s*)(?:${words})(?![\\w-])`).test(command)
  if (at('(?:npm|pnpm|yarn|bun)\\s+(?:run\\s+)?test|(?:go|cargo|swift|claude\\s+plugin|python3?\\s+-m)\\s+(?:test|pytest|unittest)|pytest|jest|vitest|xcodebuild\\s+test')) return 'test'
  if (at('(?:npm|pnpm|yarn|bun|brew|cargo|pip3?|gem|apt|apt-get)\\s+(?:i|install|add|ci)')) return 'install'
  if (at('git|gh')) return 'git'
  return 'run'
}

export function spinKey(tool: string | null, bash: string, mode: string): SpinKey {
  if (tool === null) {
    return mode === 'thinking' ? 'think' : mode === 'requesting' ? 'wait' : mode === 'responding' ? 'answer' : mode === 'tool-input' ? 'prepare' : 'work'
  }
  switch (tool) {
    case 'Read': return 'read'
    case 'Grep':
    case 'Glob': return 'search'
    case 'Write': return 'write'
    case 'Edit':
    case 'MultiEdit':
    case 'NotebookEdit': return 'edit'
    case 'Bash': return bash === 'test' || bash === 'git' || bash === 'install' ? bash : 'run'
    case 'WebSearch': return 'websearch'
    case 'WebFetch': return 'webfetch'
    case 'Agent':
    case 'Task': return 'agent'
    default: return tool.startsWith('mcp__') ? 'mcp' : 'work'
  }
}

const DETAIL_MAX = 32

const cut = (s: string, room: number) => {
  const chars = Array.from(s)
  return chars.length <= room ? s : `${chars.slice(0, room - 1).join('')}…`
}

// the list the "edit" button writes into the settings file is not yet "your words"
const isStock = (words: readonly string[]) => Object.values(WORDS).some(w => w.length === words.length && w.every((x, i) => x === words[i]))

// "Kodu yontuyorum · register.tsx": a phrase for the kind of work, then what it is done to
export function spinText(key: SpinKey, detail: string, seed: number, lang: Lang, own: readonly string[]): string {
  if (GENERAL.has(key) && own.length > 0 && !isStock(own)) return wordFor(seed, own)
  const word = wordFor(seed, PHRASES[lang][key])
  const what = detail.replace(/\s+/g, ' ').replace(/[\s.…]+$/u, '').trim()
  return GENERAL.has(key) || key === 'answer' || key === 'prepare' || what === '' ? word : `${word} · ${cut(what, DETAIL_MAX)}`
}
