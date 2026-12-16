// Reads a shell command for the folder guard: its words, where a command can start, where a `cd` leads, and which
// words are only text. Pure. What it cannot read for certain it says so, and the guard then takes the strict way.

export type Word = {
  from: number
  to: number
  raw: string // as written
  value: string // as the shell hands it over: quotes and backslashes gone
  pattern: string // the same with a mark for each quoted letter but "." and "/": a wildcard left in it is one to the shell
  isStart: boolean // a command can start here
  isRedirect: boolean // a file after ">" or "<", or the mark that ends a here-document
  isChoice: boolean // one of the patterns of a `case`
  group: number // words of one simple command have the same number
}
type Doc = { from: number; to: number; isQuoted: boolean; isClosed: boolean } // the text of a here-document
export type Shell = {
  words: Word[]
  docs: Doc[]
  isBalanced: boolean // no ")" closes what it did not open
  hasPipe: boolean
  ends: string[] // by group: the mark that ended it
  brackets: { at: number; mark: '(' | ')' }[] // where a shell of its own begins and ends
  isOdd: boolean // ">!" and the like: zsh and bash do not agree on the word after it
  called: string | null // a wildcard followed by a bracket: what zsh finds or even runs with it cannot be told
}

// every way to write to or read from a file, zsh's among them
const REDIRECT = /^(?:&>>?[|!]?|>>?&?[|!]?|<<<|<<-?|<>|<&|<)/

const QUOTED = '\u0001'
// words after which another command begins
const BEFORE = new Set(['if', 'elif', 'while', 'until', 'then', 'do', 'else', 'time', 'command', 'builtin', 'exec', 'eval', 'noglob', 'nocorrect', 'coproc', 'repeat', '-', '!', '{', '}'])
const ANYWHERE = new Set(['{', '!', 'then', 'do', 'else'])
const ASSIGNS = /^[A-Za-z_]\w*(?:\[[^\]]*\])?\+?=/

/** The words of a command; null when a quote never closes. */
export function readShell(cmd: string): Shell | null {
  const words: Word[] = []
  const docs: Doc[] = []
  const open: ('(' | 'case')[] = []
  const awaited: { mark: string; isQuoted: boolean; hasTabs: boolean }[] = []
  let isBalanced = true
  let hasPipe = false
  const ends: string[] = []
  const brackets: Shell['brackets'] = []
  let isOdd = false
  let called: string | null = null
  let choiceFrom = 0 // the first word of the patterns being read, inside a `case`
  let group = 0
  let isStart = true
  let last = '' // the word before, while a command can still start
  let next: 'word' | 'file' | 'doc' | 'tabbedDoc' = 'word'
  let word: { from: number; value: string; pattern: string } | null = null
  const begun = () => word?.from ?? -1
  const at = (i: number) => (word ??= { from: i, value: '', pattern: '' })
  const add = (i: number, text: string, isQuoted: boolean) => {
    const w = at(i)
    w.value += text
    w.pattern += isQuoted ? text.replace(/[^./]/g, QUOTED) : text
  }
  const close = (i: number) => {
    if (word === null) return
    const w = word
    word = null
    const raw = cmd.slice(w.from, i)
    const said: Word = { from: w.from, to: i, raw, value: w.value, pattern: w.pattern, isStart: next === 'word' && isStart, isRedirect: next !== 'word', isChoice: false, group }
    words.push(said)
    if (next !== 'word') {
      if (next !== 'file') awaited.push({ mark: w.value, isQuoted: /['"\\]/.test(raw), hasTabs: next === 'tabbedDoc' })
      next = 'word'
      return
    }
    if (said.isStart) {
      if (w.pattern === 'case') open.push('case')
      if (w.pattern === 'esac' && open.at(-1) === 'case') open.pop()
      isStart = BEFORE.has(w.value) || ASSIGNS.test(w.pattern) || (last !== '' && w.value.startsWith('-') && !(last === 'command' && /[vV]/.test(w.value))) || (last === 'repeat' && /^\d+$/.test(w.value))
      last = isStart ? (BEFORE.has(w.value) ? w.value : last) : ''
    } else if (ANYWHERE.has(w.pattern) || w.pattern === ']]') isStart = true // zsh: "if [[ a ]] b"
    if (w.pattern === 'in' && open.at(-1) === 'case') choiceFrom = words.length
  }
  const separate = (mark: string) => {
    ends.push(mark)
    group++
    isStart = true
    last = ''
    next = 'word'
  }
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i]!
    if (c === ' ' || c === '\t') close(i)
    else if (c === '\n') {
      close(i)
      separate(c)
      for (const doc of awaited.splice(0)) {
        const from = i + 1
        let end = from
        let isClosed = false
        while (end <= cmd.length && !isClosed) {
          const stop = cmd.indexOf('\n', end)
          const line = cmd.slice(end, stop < 0 ? cmd.length : stop)
          isClosed = (doc.hasTabs ? line.replace(/^\t+/, '') : line) === doc.mark
          if (isClosed) docs.push({ from, to: end, isQuoted: doc.isQuoted, isClosed })
          i = stop < 0 ? cmd.length : stop
          end = i + 1
          if (stop < 0) break
        }
        if (!isClosed) docs.push({ from: Math.min(from, cmd.length), to: cmd.length, isQuoted: doc.isQuoted, isClosed })
      }
    } else if (c === '<' || c === '>' || (c === '&' && cmd[i + 1] === '>')) {
      if (begun() >= 0 && /^\d+$/.test(cmd.slice(begun(), i))) word = null // "2>": a number, no word
      close(i)
      const mark = REDIRECT.exec(cmd.slice(i, i + 5))![0]
      next = mark === '<<' ? 'doc' : mark === '<<-' ? 'tabbedDoc' : 'file'
      if (mark.endsWith('!') || /&[|!]$/.test(mark)) isOdd = true
      i += mark.length - 1
    } else if (';&|()'.includes(c)) {
      close(i)
      if (c === '|' && cmd[i + 1] !== '|' && cmd[i - 1] !== '|') hasPipe = true
      if (c === '(') {
        open.push('(')
        brackets.push({ at: i, mark: c })
        const before = words.at(-1)
        if (before?.to === i && !before.isStart && /[?*+@!\])}]$|[*?[]/.test(before.pattern)) called ??= before.raw
        if (before?.to === i && before.isStart && /[?*+@!\]}]$|[*?[]/.test(before.pattern)) called ??= before.raw
      }
      if (c === ')') {
        if (open.at(-1) === '(') {
          open.pop()
          brackets.push({ at: i, mark: c })
        } else if (open.length === 0) isBalanced = false
        else for (const w of words.slice(choiceFrom)) Object.assign(w, { isChoice: true, isStart: false })
      }
      if (c === ';') choiceFrom = words.length
      separate(c)
    } else if (c === '#' && word === null) {
      while (i + 1 < cmd.length && cmd[i + 1] !== '\n') i++
    } else if (c === '\\') {
      if (cmd[i + 1] !== '\n') add(i, cmd[i + 1] ?? '', true)
      i++
    } else if (c === "'") {
      const end = cmd.indexOf("'", i + 1)
      if (end < 0) return null
      add(i, cmd.slice(i + 1, end), true)
      i = end
    } else if (c === '"') {
      at(i)
      for (i++; i < cmd.length && cmd[i] !== '"'; i++) {
        if (cmd[i] === '\\' && '"\\\n`$'.includes(cmd[i + 1] ?? ' ')) {
          if (cmd[++i] === '\n') continue
        }
        add(i, cmd[i]!, true)
      }
      if (i >= cmd.length) return null
    } else add(i, c, false)
  }
  close(cmd.length)
  return { words, docs, isBalanced: isBalanced && open.length === 0 && awaited.length === 0 && docs.every(d => d.isClosed), hasPipe, ends, brackets, isOdd, called }
}

// ---------- where a "cd" leads ----------

const MOVES = new Set(['cd', 'chdir', 'pushd', 'popd'])
// what runs the words it is given as a command once more, in this shell or in one of its own
const RUNS_TEXT = /^(?:eval|sh|bash|zsh|dash|ksh|csh|tcsh|fish|trap|alias|osascript|env)$/
const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1)

// the one folder a cd names, or null: none, "-", a place on the stack, two of them (zsh swaps the first for the second)
function folderOf(move: string, args: { value: string; pattern: string }[]): string | null {
  if (move === 'popd') return null
  let i = 0
  while (i < args.length && /^-[A-Za-z]+$/.test(args[i]!.value)) i++
  if (args[i]?.value === '--') i++
  const [folder, ...more] = args.slice(i)
  if (folder === undefined || more.length > 0 || folder.value === '' || /^[-+]\d*$/.test(folder.value) || /[*?[{]/.test(folder.pattern)) return null
  return folder.value
}

// A popd goes back to where its pushd was, which was inside. Without one it can lead out: the shell may have put the
// folder the session is in on that list itself. So there must be a pushd before it that has surely gone through:
// joined to the popd by "&&" all the way, or the very first thing done, and then its folder must be there.
function undone(shell: Shell): { isSure: boolean; mustBe: string[] } {
  const mustBe: string[] = []
  const isBent = shell.words.some(w => w.isStart && LOOPS.test(w.value)) || shell.ends.some(m => m === '(' || m === ')')
  const done: Word[] = []
  for (const w of shell.words) {
    if (!w.isStart) continue
    if (w.value === 'pushd') done.push(w)
    if (w.value !== 'popd') continue
    const went = done.pop()
    const isPlain = !shell.words.some(x => x !== w && x.group === w.group && !x.isRedirect)
    if (went === undefined || isBent || !isPlain) return { isSure: false, mustBe }
    let mark = ''
    const marks: string[] = []
    for (let g = went.group; g < w.group; g++) {
      mark += shell.ends[g]
      if (shell.words.some(x => x.group === g + 1)) {
        marks.push(mark)
        mark = ''
      }
    }
    if (marks.every(m => m === '&&')) continue
    const isFirst = shell.words[0] === went && /^(?:&&|\|\||;|\n+)$/.test(marks[0] ?? '')
    const folder = folderOf('pushd', argsOf(shell, went))
    if (!isFirst || folder === null) return { isSure: false, mustBe }
    mustBe.push(folder)
  }
  return { isSure: true, mustBe }
}

const argsOf = (shell: Shell, move: Word): Word[] => shell.words.filter(x => x.group === move.group && x.from > move.from && !x.isRedirect)

export type Step = { folder: string } | '(' | ')' // a bracket begins a shell of its own, and what it did is undone

/**
 * The folders the command's `cd`s go to, in order, and those that must be there already; null when one of them leads to
 * a place that cannot be checked.
 */
export function movesOf(command: string): { steps: Step[]; mustBe: string[] } | null {
  const shell = readShell(command)
  const folders: (string | null)[] = []
  const steps: Step[] = []
  let mustBe: string[] = []
  if (shell !== null) {
    const back = undone(shell)
    if (!back.isSure) return null
    mustBe = back.mustBe
    const turns = shell.isBalanced ? shell.brackets.map(b => ({ ...b })) : []
    const turnsTo = (at: number) => {
      while (turns[0] !== undefined && turns[0].at < at) steps.push(turns.shift()!.mark)
    }
    for (const w of shell.words) {
      if (!w.isStart || !MOVES.has(w.value) || w.value === 'popd') continue
      turnsTo(w.from)
      const folder = folderOf(w.value, argsOf(shell, w))
      folders.push(folder)
      if (folder !== null) steps.push({ folder })
    }
    turnsTo(Infinity)
  }
  // a command inside a command, or one that cannot be read: every such word counts, wherever it stands
  if (shell === null || shell.words.some(w => RUNS_TEXT.test(nameOf(w.value)))) {
    const hasTrap = shell === null || shell.words.some(w => w.value === 'trap')
    const plain = command.replace(/\\\n/g, '').replace(/['"\\]/g, '')
    for (const m of plain.matchAll(/(?:^|[\s;&|(){}=!])(cd|chdir|pushd|popd)(?![\w./=-])([^\n;&|()<>{}#]*)/g)) {
      const args = m[2]!.split(/\s+/).filter(x => x !== '').map(x => ({ value: x, pattern: x }))
      const folder = hasTrap ? null : folderOf(m[1]!, args) // "trap cd DEBUG" names a signal, no folder
      folders.push(folder)
      if (folder !== null) steps.push({ folder })
    }
  }
  return folders.includes(null) ? null : { steps, mustBe }
}

// Would bash find ".." with this part of a path? It looks only for names the part begins with a "." itself.
function findsParent(part: string): boolean {
  if (!part.startsWith('.') || !/[?*[]/.test(part)) return false
  let rule = ''
  for (let i = 0; i < part.length; i++) {
    const c = part[i]!
    const set = c === '[' ? /^\[([!^]?)(\]?(?:\[[:.=][^\]]*\]|[^\]])*)\]/.exec(part.slice(i)) : null
    if (set !== null) {
      const [whole, not, inner] = set as unknown as [string, string, string]
      // "!-/" holds the dot too; a class by name ("[:punct:]") may
      const holds = /\[[:.=]/.test(inner) || inner.includes('.') || [...inner.matchAll(/(.)-(.)/g)].some(m => m[1]! <= '.' && m[2]! >= '.')
      rule += /\[[:.=]/.test(inner) || holds !== (not !== '') ? '\\.' : '(?!)'
      i += whole.length - 1
    } else rule += c === '*' ? '.*' : c === '?' ? '.' : c === '.' ? '\\.' : '(?!)'
  }
  return new RegExp(`^${rule}$`).test('..')
}

/** A part of a path with which bash finds "..", such as ".?" or ".[!a]". null: there is none. */
export function dotWildcard(command: string): string | null {
  const isDots = findsParent
  const shell = readShell(command)
  // `ls -d .*` only names what it finds, as long as nothing else in the command could open a name
  const isNamed = (w: Word) => {
    const words = shell!.words.filter(x => x.group === w.group)
    return words[0]?.value === 'ls' && words.some(x => /^-[A-Za-z]*d[A-Za-z]*$/.test(x.value)) && !w.pattern.split('/').slice(0, -1).some(isDots) && !w.isRedirect && textsOf(shell!) !== null
  }
  // bash 3.2 forgets the quotes of the word after ">&" and looks for names with it
  const found = shell?.words.find(w => (w.isRedirect ? w.value : w.pattern).split('/').some(isDots) && !isNamed(w))
  if (found !== undefined) return found.raw
  if (shell !== null && !shell.words.some(w => RUNS_TEXT.test(nameOf(w.value)))) return null
  // a command inside a command: each piece of it that goes on with "/"
  return [...command.matchAll(/(?:^|[\s/'"=])(\.[^\s/'"]*)(?=\/)/g)].map(m => m[1]!).find(findsParent) ?? null
}

/** The words that name a place from the top, as the shell hands them over: "/etc/x", "~/x". */
export const placesNamed = (command: string): string[] => (readShell(command)?.words ?? []).map(w => w.value).filter(v => /^(?:\/|~(?:\/|$))/.test(v))

/** A command, or a wildcard with a bracket, of which nobody can say before it runs what it will be. null: none. */
export function unknownWord(command: string): string | null {
  const shell = readShell(command)
  if (shell === null) return null
  const isName = (w: Word) => ['[', '[[', '{', '}'].includes(w.value) || ASSIGNS.test(w.pattern) || w.pattern.includes('/')
  return shell.called ?? shell.words.find(w => w.isStart && !isName(w) && /[*?[]|\{.*(?:,|\.\.)/.test(w.pattern))?.raw ?? null
}

// ---------- the names in a command ----------

const EDGE = /[\s'"`=:,;|&<>()[\]{}@%+#!^$*?~\\]/
const MOST_EDGES = 6 // blanks and marks a name may hold beside being a whole word

// Every piece of a text that could be a name: from its start or a mark to a mark or its end. A whole word is one of
// them, whatever is in it: "My Docs/x", "--out=My Docs/x", "-CMy Docs".
function piecesOf(text: string, add: (name: string) => void) {
  const starts = [0]
  for (let i = 0; i < text.length; i++) if (EDGE.test(text[i]!)) starts.push(i + 1)
  starts.forEach((from, n) => {
    add(text.slice(from))
    for (let k = 1; k <= MOST_EDGES && n + k < starts.length; k++) add(text.slice(from, starts[n + k]! - 1))
  })
  // glued to a short option: -Clink, -xflink
  const letters = /^-([A-Za-z]+)/.exec(text)?.[1]?.length ?? 0
  for (let i = 2; i <= letters + 1 && i < text.length; i++) {
    add(text.slice(i))
    const end = text.slice(i).search(EDGE)
    if (end > 0) add(text.slice(i, i + end))
  }
}

/**
 * Every name the command could open, as the shell would hand it over, whatever quotes or backslashes it is written
 * with; also those in a text that another shell or a program reads.
 */
export function namesIn(command: string): Set<string> {
  const names = new Set<string>()
  const add = (name: string) => {
    if (name !== '') names.add(name)
  }
  const read = (text: string) => {
    piecesOf(text, add)
    // a second shell takes the quotes and backslashes away
    const plain = text.replace(/\\\n/g, '').replace(/\\(.)/g, '$1')
    for (const other of new Set([plain, plain.replace(/['"]/g, '')])) if (other !== text) piecesOf(other, add)
  }
  const shell = readShell(command)
  if (shell === null) read(command)
  else {
    for (const w of shell.words) for (const one of bracesOf(w)) read(one)
    for (const d of shell.docs) for (const line of command.slice(d.from, d.to).split('\n')) read(line)
  }
  return names
}

// What the shell makes of a word with "{a,b}" in it: each way, and the word as it stands.
function bracesOf(w: Word): string[] {
  if (!/\{[^{}]*,[^{}]*\}/.test(w.pattern)) return [w.value]
  let list = [{ value: w.value, pattern: w.pattern }]
  const out: string[] = [w.value]
  while (list.length > 0 && out.length < 200) {
    const next: typeof list = []
    for (const one of list) {
      const m = /\{([^{}]*,[^{}]*)\}/.exec(one.pattern)
      if (m === null) {
        out.push(one.value)
        continue
      }
      let at = m.index + 1
      for (const part of m[1]!.split(',')) {
        const cut = (s: string) => s.slice(0, m.index) + s.slice(at, at + part.length) + s.slice(m.index + m[0].length)
        next.push({ value: cut(one.value), pattern: cut(one.pattern) })
        at += part.length + 1
      }
    }
    list = next
  }
  return out
}

// ---------- words that are only text ----------

const PATTERN = String.raw`\/(?:\\.|[^\/\\\n])*\/`
const SED_LINES = new RegExp(String.raw`^(?:${PATTERN}|\d+)(?:,(?:${PATTERN}|\d+|\$))?!?[pd=]$`)
const SED_SWAP = /^s([^\w\s\\])(?:\\.|(?!\1)[^\\\n])*\1(?:\\.|(?!\1)[^\\\n])*\1[gpI\d]*$/
// the lines with a pattern in them, or some fields of each: '/x/', '{print $1, $2}'
const AWK_LINES = new RegExp(String.raw`^(?:${PATTERN}|(?:${PATTERN} *)?\{ *print(?: (?!.*getline)[\w$ ,":.-]*)?\})$`)

// The word that holds the pattern, the script or the filter, when every option before it is known to take no value.
function firstPlain(args: Word[], flags: RegExp, withValue: RegExp = /^$/): Word | undefined {
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!
    if (withValue.test(a.value)) i++
    else if (!a.value.startsWith('-')) return a
    else if (!flags.test(a.value)) return undefined
  }
  return undefined
}

const GREP_VALUES = /^-[ABCm]$/ // and a number after it
const RG_FLAGS = /^(?:-[acFHhIiLlNnoPSsUuvwx]+|--(?:glob|iglob|type|type-not|colou?r|sort|max-count|context)=.*|--(?:hidden|no-ignore|ignore-case|smart-case|case-sensitive|line-number|no-heading|heading|count|files-with-matches|fixed-strings|word-regexp|multiline|only-matching|json|vimgrep|no-messages))$/
const RG_VALUES = /^(?:-[ABCgmtT]|--(?:glob|iglob|type|type-not|max-count|context))$/
const GREP_FLAGS = /^(?:-[abchHiIlLnoqrRsvwxEFGP]+|--(?:include|exclude|exclude-dir|colou?r)=.*|--(?:ignore-case|line-number|recursive|count|files-with-matches|extended-regexp|fixed-strings|word-regexp))$/

// What a command only prints, compares or searches for. null: a program that could do more with its words or its
// input, such as open a name it is told.
function textOf(args: Word[], program: string): Word[] | null {
  if (args.some(a => /^(?:-f|--(?:files0|.*file).*)$/.test(a.value))) return null
  if (['echo', 'printf', 'expr', 'tr'].includes(program)) return args
  if (['cat', 'tee', 'mkdir', 'ls', 'head', 'tail', 'wc', 'uniq', 'true', 'pwd', 'cd'].includes(program)) return []
  if (program === 'sort') return args.some(a => a.value.startsWith('--')) ? null : []
  if (program === 'cut') return args.filter((a, i) => args[i - 1]?.value === '-d' && Array.from(a.value).length === 1)
  if (program === 'grep' || program === 'rg') {
    const pattern = program === 'rg' ? firstPlain(args, RG_FLAGS, RG_VALUES) : firstPlain(args, GREP_FLAGS, GREP_VALUES)
    return pattern === undefined ? null : [pattern]
  }
  if (program === 'sed') {
    // macOS's way to change a file in place: -i and an empty word
    const script = firstPlain(args.filter((a, i) => !(a.value === '-i' && args[i + 1]?.value === '') && !(a.value === '' && args[i - 1]?.value === '-i')), /^-[nEr]+$/)
    return script !== undefined && (SED_LINES.test(script.value) || SED_SWAP.test(script.value)) ? [script] : null
  }
  if (program === 'awk') {
    const script = firstPlain(args, /^-F.+$/, /^-F$/)
    return script !== undefined && AWK_LINES.test(script.value) ? [script] : null
  }
  if (program === 'jq') {
    const filter = firstPlain(args, /^-[rcensSMaj]+$/)
    if (filter === undefined || /import|include/.test(filter.value)) return null
    return /[/~]|\.\./.test(filter.value.replace(/ \/\/ /g, ' ')) ? [] : [filter] // "a // b" is "a, or else b"
  }
  return null
}

const GIT_TASKS = ['commit', 'tag', 'stash', 'add', 'status', 'push', 'pull', 'fetch', 'log', 'diff', 'show', 'branch', 'checkout', 'switch', 'restore', 'merge', 'rebase', 'rev-parse', 'ls-files', 'grep']
const GIT_MORE = /^(?:-[cCFOx]|--(?:upload-pack|file|template|pathspec-from-file|exec|receive-pack|output|open-files-in-pager|ext-diff|no-index|textconv)\b.*)/

// What is only text of a git command: a message, the words of a search, the form of a list. null: git may do more.
function gitTextOf(args: Word[]): Word[] | null {
  const task = args[0]?.value ?? ''
  if (!GIT_TASKS.includes(task)) return null
  // "-F -" is the message from a here-document
  if (args.some((a, i) => GIT_MORE.test(a.value) && !(a.value === '-F' && args[i + 1]?.value === '-') && !(task === 'grep' && /^-[cF]$/.test(a.value)))) return null
  if (['commit', 'tag', 'stash'].includes(task)) return args.filter((a, i) => /^(?:-[a-z]*m|--message)$/.test(args[i - 1]?.value ?? '') || a.value.startsWith('--message='))
  if (task === 'grep') return [firstPlain(args.slice(1), GREP_FLAGS, GREP_VALUES)].filter(w => w !== undefined)
  return args.filter(a => /^--(?:format|pretty|grep)=/.test(a.value))
}

// As it is written, the shell would change nothing in it and find no file with it.
const isFixed = (w: Word) => (!/[$`]/.test(w.raw) || /^'[^']*'$/.test(w.raw)) && !/[*?[{~=]/.test(w.pattern.replace(/^--(?:message|format|pretty|grep)=/, '')) && !w.isRedirect

const groupsOf = (shell: Shell) => [...new Set(shell.words.map(w => w.group))]

// The words of one simple command that are only text. null: it is none of the programs known to open nothing by them.
function textsIn(shell: Shell, group: number): { git: boolean; texts: Word[] } | null {
  const words = shell.words.filter(w => w.group === group && !w.isRedirect && !w.isChoice)
  const at = words.findIndex(w => w.isStart && !BEFORE.has(w.value) && !ASSIGNS.test(w.pattern) && !w.value.startsWith('-'))
  // a value set before a program can make it do anything
  if (words.slice(0, Math.max(at, 0)).some(w => ASSIGNS.test(w.pattern))) return null
  if (at < 0) return { git: false, texts: [] }
  const args = words.slice(at + 1)
  const git = words[at]!.value === 'git'
  const texts = git ? gitTextOf(args) : textOf(args, words[at]!.value)
  return texts === null ? null : { git, texts }
}

const LOOPS = /^(?:for|while|until|repeat|select|case|function|do|\{)$/
const pipes = (shell: Shell, from: number) => shell.ends.some((m, g) => g >= from && m === '|' && shell.ends[g + 1] !== '|' && (g === from || shell.ends[g - 1] !== '|'))

// The words of the whole command that are only text. null: a program in it could open what another one prints.
function textsOf(shell: Shell): Word[] | null {
  if (shell.isOdd || shell.words.some(w => RUNS_TEXT.test(nameOf(w.value)))) return null
  const found = groupsOf(shell).map(g => textsIn(shell, g))
  if (found.includes(null)) return null
  // what git says of a message or a search goes nowhere but to Claude
  if (found.some(f => f!.git && f!.texts.length > 0) && (shell.hasPipe || shell.docs.length > 0)) return null
  return found.flatMap(f => f!.texts)
}

// The messages of git commits, where other programs run before: those cannot read them yet. After the commit only git
// and programs that open nothing may follow, and nothing may lead back to what ran before.
function messagesOf(shell: Shell): Word[] {
  if (shell.isOdd || !shell.isBalanced || shell.words.some(w => RUNS_TEXT.test(nameOf(w.value)) || (w.isStart && LOOPS.test(w.value))) || shell.brackets.length > 0) return []
  const groups = groupsOf(shell)
  return groups.flatMap(g => {
    const own = shell.words.filter(w => w.group === g && !w.isRedirect)
    if (own[0]?.value !== 'git' || own[1]?.value !== 'commit' || pipes(shell, g) || groups.some(x => x >= g && textsIn(shell, x) === null)) return []
    return textsIn(shell, g)!.texts
  })
}

// ---------- git commit -m "$(cat <<'EOF' … EOF )" ----------

const MESSAGE = /"\$\(cat <<(['"])([A-Za-z_]\w*)\1\n([\s\S]*?)\n\2\n?[ \t]*\)"/

// macOS's bash reads the text between "$(" and ")" for brackets and quotes before it knows of the here-document: one
// ")" too many ends it there, and a quote after that has the rest of the message run. Every way that bash could read
// it, with "#" as a comment and backticks as quotes or without, must come to the same end. What is left open ("don't", or "(see #12)" with
// its "#") makes it give up with nothing run, as long as nothing after the message could close it.
function isReadAsText(body: string, rest: string): boolean {
  // a line carried on, and $'…', it rewrites as it reads
  if (/\\(?:\n|$)|\$['"]/.test(body)) return false
  return [[true, true], [true, false], [false, true], [false, false]].every(([hasComments, hasTicks]) => {
    let depth = 0
    let quote = ''
    for (let i = 0; i < body.length; i++) {
      const c = body[i]!
      if (quote === "'") {
        if (c === "'") quote = ''
      } else if (c === '\\') i++
      else if (quote === '`') {
        if (c === '`') quote = ''
      } else if (c === '`' && quote === '' && hasTicks) quote = c
      else if (quote === '"') {
        if (c === '"') quote = ''
        else if (c === '`' || (c === '$' && '({'.includes(body[i + 1] ?? ' '))) return false
      } else if (c === "'" || c === '"') quote = c
      else if (c === '(') depth++
      else if (c === ')' && --depth < 0) return false
      else if (c === '#' && hasComments && /^$|\s/.test(body[i - 1] ?? '')) while (i + 1 < body.length && body[i + 1] !== '\n') i++
    }
    return (quote === '' && depth === 0) || !/['"()`]/.test(rest)
  })
}

// Claude writes its commits this way. Each such message becomes one plain word; null when there is none, or one that
// is not surely read as text.
function withMessages(command: string): { text: string; marks: string[] } | null {
  const marks: string[] = []
  let text = command
  for (let m = MESSAGE.exec(text); m !== null; m = MESSAGE.exec(text)) {
    const mark = `'quickband message ${marks.length}'`
    const rest = text.slice(m.index + m[0].length)
    // a line that is the closing word itself ends the text there, and what follows would run
    const endsEarly = `\n${m[3]}\n`.includes(`\n${m[2]}\n`)
    if (command.includes(mark) || endsEarly || !isReadAsText(m[3]!, rest) || marks.length > 9) return null
    marks.push(mark)
    text = text.slice(0, m.index) + mark + rest
  }
  return marks.length === 0 ? null : { text, marks }
}

/**
 * The command with what is plainly only text taken out (a word becomes "."), so that "1 / 2" in it is not read as a
 * path. Where every program in it merely prints or searches, that is what they print and search for: else it could be
 * a name that the next program opens. The message of a commit is taken out wherever nothing after it could.
 */
export function withoutText(command: string): string {
  const written = withMessages(command)
  if (written !== null) {
    const shell = readShell(written.text)
    const messages = shell === null ? [] : messagesOf(shell)
    if (!written.marks.every(mark => messages.some(w => w.raw === mark))) return command
  }
  const text = written?.text ?? command
  const shell = readShell(text)
  if (shell === null || !shell.isBalanced || text.includes('((')) return command
  const all = textsOf(shell)
  const texts = new Set([...(all ?? []), ...messagesOf(shell)])
  const cuts = [
    ...[...texts].filter(isFixed).map(w => ({ from: w.from, to: w.to, by: '.' })),
    ...(all === null ? [] : shell.docs.filter(d => d.isQuoted).map(d => ({ from: d.from, to: d.to, by: '' }))),
  ]
  let out = text
  for (const cut of cuts.sort((a, b) => b.from - a.from)) out = out.slice(0, cut.from) + cut.by + out.slice(cut.to)
  return out
}
