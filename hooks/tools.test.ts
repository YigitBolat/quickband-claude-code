import { expect, test } from 'claude-code/testing'
import { groupLine, toolLine, type Call } from './tools'

const call = (tool: string, input: unknown, output?: unknown, over: Partial<Call> = {}): Call => ({
  tool,
  input,
  output,
  isRunning: false,
  isErrored: false,
  isInterrupted: false,
  ...over,
})
const fail = (tool: string, input: unknown, output: unknown) => call(tool, input, output, { isErrored: true })

test('tools: Bash uses the description, else the first command line, and counts output lines', async () => {
  const out = { stdout: 'a\nb\nc\n', stderr: '', interrupted: false }
  expect(toolLine(call('Bash', { command: 'ls', description: 'Dosyaları listele' }, out), 'tr')).toEqual({
    icon: '✓', verb: 'Komut', what: 'Dosyaları listele', note: '3 satır',
  })
  expect(toolLine(call('Bash', { command: '\nnpm test\necho done' }, { stdout: '', stderr: '' }), 'tr')).toEqual({
    icon: '✓', verb: 'Komut', what: 'npm test', note: '',
  })
  expect(toolLine(call('Bash', { command: 'npm run dev' }, { backgroundTaskId: 'b1', stdout: '' }), 'tr')?.note).toBe('arka planda')
})

test('tools: Read shows the base name and the size, or görsel / PDF', async () => {
  const text = { type: 'text', file: { filePath: '/a/b/notlar.md', content: 'x\n'.repeat(12), numLines: 13, totalLines: 12 } }
  expect(toolLine(call('Read', { file_path: '/a/b/notlar.md' }, text), 'tr')).toEqual({
    icon: '✓', verb: 'Okundu', what: 'notlar.md', note: '12 satır',
  })
  expect(toolLine(call('Read', { file_path: '/a/foto.png' }, { type: 'image', file: {} }), 'tr')?.note).toBe('görsel')
  expect(toolLine(call('Read', { file_path: '/a/rapor.pdf' }, { type: 'pdf', file: {} }), 'tr')?.note).toBe('PDF')
  expect(toolLine(call('Read', { file_path: '/a/rapor.pdf' }, { type: 'parts', file: {} }), 'tr')?.note).toBe('PDF')
})

test('tools: Write tells a new file from an updated one', async () => {
  const input = { file_path: '/a/yeni.ts', content: 'bir\niki\nüç\n' }
  expect(toolLine(call('Write', input, { type: 'create', content: input.content, structuredPatch: [] }), 'tr')).toEqual({
    icon: '✓', verb: 'Oluşturuldu', what: 'yeni.ts', note: '+3 satır',
  })
  const patch = [{ oldStart: 1, oldLines: 2, newStart: 1, newLines: 3, lines: [' a', '-b', '+c', '+d'] }]
  expect(toolLine(call('Write', input, { type: 'update', content: input.content, structuredPatch: patch }), 'tr')).toEqual({
    icon: '✓', verb: 'Güncellendi', what: 'yeni.ts', note: '+2 −1',
  })
  expect(toolLine(call('Write', input, undefined), 'tr')?.verb).toBe('Yazıldı')
})

test('tools: Edit counts + and − from the patch, else from old and new strings', async () => {
  const patch = [{ oldStart: 1, oldLines: 3, newStart: 1, newLines: 4, lines: [' x', '-a', '+b', '+c', '+d'] }]
  expect(toolLine(call('Edit', { file_path: '/a/app.ts', old_string: 'a', new_string: 'b' }, { structuredPatch: patch }), 'tr')).toEqual({
    icon: '✓', verb: 'Değiştirildi', what: 'app.ts', note: '+3 −1',
  })
  expect(toolLine(call('Edit', { file_path: '/a/app.ts', old_string: 'a\nb', new_string: 'c' }, {}), 'tr')?.note).toBe('+1 −2')
  const multi = { file_path: '/a/m.ts', edits: [{ old_string: 'a', new_string: 'b\nc' }, { old_string: 'd', new_string: 'e' }] }
  expect(toolLine(call('MultiEdit', multi, {}), 'tr')?.note).toBe('+3 −2')
})

test('tools: NotebookEdit, Glob, Grep', async () => {
  expect(toolLine(call('NotebookEdit', { notebook_path: '/a/n.ipynb', edit_mode: 'insert' }, {}), 'tr')).toEqual({
    icon: '✓', verb: 'Değiştirildi', what: 'n.ipynb', note: 'hücre eklendi',
  })
  expect(toolLine(call('Glob', { pattern: '**/*.ts' }, { filenames: ['a', 'b'], numFiles: 2 }), 'tr')).toEqual({
    icon: '✓', verb: 'Arandı', what: '**/*.ts', note: '2 dosya',
  })
  expect(toolLine(call('Grep', { pattern: 'foo' }, { mode: 'files_with_matches', numFiles: 4, filenames: [] }), 'tr')?.note).toBe('4 dosya')
  expect(toolLine(call('Grep', { pattern: 'foo', output_mode: 'count' }, { mode: 'count', numMatches: 9, numFiles: 3 }), 'tr')?.note).toBe('9 eşleşme')
  expect(toolLine(call('Grep', { pattern: 'foo' }, 'a.ts\nb.ts\nc.ts'), 'tr')?.note).toBe('3 dosya')
  expect(toolLine(call('Grep', { pattern: 'foo' }, 'No files found'), 'tr')?.note).toBe('0 dosya')
})

test('tools: WebFetch, WebSearch, Skill, ToolSearch', async () => {
  expect(toolLine(call('WebFetch', { url: 'https://Docs.Example.com:8080/a/b?q=1', prompt: 'x' }, { code: 200, result: '' }), 'tr')).toEqual({
    icon: '✓', verb: 'Sayfa okundu', what: 'docs.example.com', note: '',
  })
  expect(toolLine(call('WebFetch', { url: 'https://a.com' }, { code: 404 }), 'tr')?.note).toBe('HTTP 404')
  const found = { query: 'q', results: [{ tool_use_id: 't', content: [{ title: 'a', url: 'u' }, { title: 'b', url: 'v' }] }, 'metin'] }
  expect(toolLine(call('WebSearch', { query: 'hava durumu' }, found), 'tr')).toEqual({
    icon: '✓', verb: "Web'de arandı", what: 'hava durumu', note: '2 sonuç',
  })
  expect(toolLine(call('Skill', { skill: 'pdf' }, { success: true, commandName: 'pdf' }), 'tr')).toEqual({
    icon: '✓', verb: 'Beceri', what: 'pdf', note: '',
  })
  expect(toolLine(call('ToolSearch', { query: 'select:Read' }, { matches: ['Read'], query: 'x' }), 'tr')).toEqual({
    icon: '✓', verb: 'Araç arandı', what: 'select:Read', note: '1 araç',
  })
})

test('tools: MCP tools read as "server · tool"', async () => {
  expect(toolLine(call('mcp__plugin_context7_context7__query-docs', {}, {}), 'tr')).toEqual({
    icon: '✓', verb: 'Araç', what: 'context7 context7 · query-docs', note: '',
  })
  expect(toolLine(call('mcp__claude_ai_Google_Sheets__get_values', {}, {}), 'tr')?.what).toBe('Google Sheets · get values')
  expect(toolLine(call('mcp__easel__chart', {}, {}), 'tr')?.what).toBe('easel · chart')
  expect(toolLine(call('mcp__broken', {}, {}), 'tr')).toBeNull()
})

test('tools: tools that Claude Code draws itself, and running calls, give null', async () => {
  for (const t of ['Agent', 'TaskCreate', 'TaskUpdate', 'AskUserQuestion', 'ExitPlanMode', 'TodoWrite', 'SendUserFile', 'Monitor', 'Nonsense', '']) {
    expect(toolLine(call(t, {}, {}), 'tr')).toBeNull()
  }
  expect(toolLine(call('Bash', { command: 'ls' }, undefined, { isRunning: true }), 'tr')).toBeNull()
  expect(toolLine(fail('Agent', {}, 'boom'), 'tr')).toBeNull()
})

test('tools: an error is never a success and shows its first meaningful line', async () => {
  const l = toolLine(fail('Edit', { file_path: '/a/x.ts' }, '<tool_use_error>String to replace not found in file.\nString: foo</tool_use_error>'), 'tr')
  expect(l).toEqual({ icon: '✕', verb: 'Değiştirildi', what: 'x.ts', note: 'String to replace not found in file.' })
  expect(toolLine(fail('Read', { file_path: '/a/y' }, 'Error: File does not exist.'), 'tr')?.note).toBe('File does not exist.')
  // a command's first line is only what it happened to print first: the code says that it failed
  expect(toolLine(fail('Bash', { command: 'make' }, 'Exit code 2\nmake: *** No rule to make target'), 'tr')?.note).toBe('çıkış kodu 2')
  expect(toolLine(fail('Edit', { file_path: '/a' }, 'Exit code 2\nneden'), 'tr')?.note).toBe('neden')
  expect(toolLine(fail('Bash', { command: 'false' }, 'Exit code 1'), 'tr')?.note).toBe('çıkış kodu 1')
  expect(toolLine(fail('Bash', { command: 'false' }, 'Exit code 1'), 'en')?.note).toBe('exit code 1')
  // no text at all: still not silent
  for (const out of [undefined, null, '', '   \n', {}, 42, '<tool_use_error></tool_use_error>']) {
    expect(toolLine(fail('Bash', { command: 'x' }, out), 'tr')).toEqual({ icon: '✕', verb: 'Komut', what: 'x', note: 'hata' })
  }
  expect(toolLine(fail('Grep', { pattern: 'p' }, { stderr: 'Error: bad regex' }), 'tr')?.note).toBe('bad regex')
})

test('tools: an interrupted call shows ■ and durduruldu', async () => {
  expect(toolLine(call('Bash', { command: 'sleep 99' }, undefined, { isInterrupted: true }), 'tr')).toEqual({
    icon: '■', verb: 'Komut', what: 'sleep 99', note: 'durduruldu',
  })
  expect(toolLine(call('Read', { file_path: '/a/b' }, 'x', { isInterrupted: true, isErrored: true }), 'en')?.icon).toBe('■')
})

test('tools: whitespace is collapsed and long text is capped', async () => {
  const l = toolLine(call('Bash', { command: 'x', description: 'a\n\n  b\t c' }, { stdout: '' }), 'tr')
  expect(l?.what).toBe('a b c')
  const long = toolLine(fail('Bash', { command: 'y'.repeat(500) }, 'z\n'.repeat(300)), 'tr')
  expect(long?.what.length).toBeLessThanOrEqual(200)
  const err = toolLine(fail('Bash', { command: 'x' }, 'q'.repeat(500)), 'tr')
  expect(err?.note.length).toBeLessThanOrEqual(120)
  expect(err?.note.endsWith('…')).toBe(true)
  expect(toolLine(fail('Bash', { command: 'x' }, 'a\r\nb'), 'tr')?.note).toBe('a')
})

test('tools: malformed input and output never throw', async () => {
  const junk: unknown[] = [undefined, null, 0, 'text', [], [1, 2], { x: 1 }, { file_path: 5, command: {}, url: [], pattern: null, edits: 'no' }]
  const tools = ['Bash', 'Read', 'Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'Glob', 'Grep', 'WebFetch', 'WebSearch', 'Skill', 'ToolSearch', 'mcp__a__b']
  for (const t of tools) {
    for (const input of junk) {
      for (const output of junk) {
        for (const isErrored of [false, true]) {
          const l = toolLine(call(t, input, output, { isErrored }), 'tr')
          expect(l === null || typeof l.what === 'string').toBe(true)
          if (isErrored) expect(l?.icon).toBe('✕')
        }
      }
    }
  }
  expect(toolLine(null as unknown as Call, 'tr')).toBeNull()
  expect(toolLine({ tool: 7 } as unknown as Call, 'tr')).toBeNull()
  expect(groupLine(null as unknown as Call[], 'tr')).toBeNull()
  expect(groupLine([null as unknown as Call], 'tr')).toBeNull()
})

test('tools: English wording', async () => {
  expect(toolLine(call('Bash', { command: 'ls' }, { stdout: 'a\nb' }), 'en')).toEqual({ icon: '✓', verb: 'Command', what: 'ls', note: '2 lines' })
  expect(toolLine(call('Bash', { command: 'ls' }, { stdout: 'a' }), 'en')?.note).toBe('1 line')
  expect(toolLine(call('Write', { file_path: '/a/n.ts', content: 'a\nb' }, { type: 'create' }), 'en')).toEqual({
    icon: '✓', verb: 'Created', what: 'n.ts', note: '+2 lines',
  })
  expect(toolLine(call('Read', { file_path: '/a/i.png' }, { type: 'image' }), 'en')?.note).toBe('image')
  expect(toolLine(call('Glob', { pattern: '*' }, { numFiles: 1 }), 'en')?.note).toBe('1 file')
  expect(toolLine(call('Bash', { command: 'ls' }, undefined, { isInterrupted: true }), 'en')?.note).toBe('stopped')
  expect(toolLine(fail('Bash', { command: 'ls' }, ''), 'en')?.note).toBe('error')
})

test('tools: a group of one reads like its line', async () => {
  const c = call('Read', { file_path: '/a/b.md' }, { type: 'text', file: { numLines: 5 } })
  expect(groupLine([c], 'tr')).toEqual({ icon: '✓', text: 'Okundu: b.md', note: '5 satır' })
  expect(groupLine([fail('Bash', { command: 'x' }, 'Error: nope')], 'tr')).toEqual({ icon: '✕', text: 'Komut: x', note: 'nope' })
})

test('tools: a group counts by kind in order of first appearance', async () => {
  const calls = [
    call('Bash', { command: 'a' }, {}),
    call('Read', { file_path: '/a/1' }, {}),
    call('Bash', { command: 'b' }, {}),
    call('Read', { file_path: '/a/2' }, {}),
    call('Read', { file_path: '/a/3' }, {}),
    call('Grep', { pattern: 'p' }, {}),
  ]
  expect(groupLine(calls, 'tr')).toEqual({ icon: '✓', text: '2 komut · 3 dosya okundu · 1 arama', note: '' })
  expect(groupLine(calls, 'en')?.text).toBe('2 commands · 3 files read · 1 search')
  // Glob and Grep are one kind
  expect(groupLine([call('Glob', { pattern: 'a' }, {}), call('Grep', { pattern: 'b' }, {})], 'tr')?.text).toBe('2 arama')
})

test('tools: a group reports errors and interruptions', async () => {
  const calls = [call('Bash', { command: 'a' }, {}), fail('Bash', { command: 'b' }, 'Exit code 1\nboom'), call('Read', { file_path: '/a/1' }, {})]
  expect(groupLine(calls, 'tr')).toEqual({ icon: '✕', text: '2 komut · 1 dosya okundu', note: '1 hata · çıkış kodu 1' })
  expect(groupLine(calls, 'en')?.note).toBe('1 error · exit code 1')
  const two = [fail('Bash', { command: 'a' }, ''), fail('Read', { file_path: '/a' }, 'Error: gone')]
  expect(groupLine(two, 'tr')?.note).toBe('2 hata')
  expect(groupLine(two, 'en')?.note).toBe('2 errors')
  const stopped = [call('Bash', { command: 'a' }, {}), call('Bash', { command: 'b' }, undefined, { isInterrupted: true })]
  expect(groupLine(stopped, 'tr')).toEqual({ icon: '■', text: '2 komut', note: 'durduruldu' })
  // an error outranks an interruption, and hides it not
  expect(groupLine([...stopped, fail('Bash', { command: 'c' }, 'x')], 'tr')).toMatchObject({ icon: '✕', note: '1 hata · durduruldu · x' })
})

test('tools: a group is null while running, when empty, or with a call Claude Code draws itself', async () => {
  const ok = call('Bash', { command: 'a' }, {})
  expect(groupLine([], 'tr')).toBeNull()
  expect(groupLine([ok, call('Bash', { command: 'b' }, undefined, { isRunning: true })], 'tr')).toBeNull()
  expect(groupLine([ok, call('Agent', {}, {})], 'tr')).toBeNull()
  expect(groupLine([call('TodoWrite', {}, {})], 'tr')).toBeNull()
})

// ---------- 1.0 ----------

test('tools: what you refused is told as that, alone and in a run', () => {
  const no = call('Bash', { command: 'a' }, 'User rejected tool use', { isErrored: true, isInterrupted: true })
  expect(toolLine(no, 'tr')).toEqual({ icon: '⊘', verb: 'Komut', what: 'a', note: 'reddettin, çalışmadı' })
  expect(groupLine([call('Bash', { command: 'b' }, {}), no], 'tr')).toEqual({ icon: '⊘', text: '2 komut', note: '1 reddettin' })
  expect(groupLine([fail('Bash', { command: 'b' }, 'Exit code 1'), no], 'en')).toMatchObject({ icon: '✕', note: '1 error · you refused 1 · exit code 1' })
})

test('tools: a file written anew tells what it lost, and an empty one that it is empty', () => {
  const patch = [{ oldStart: 1, newStart: 1, lines: [...Array.from({ length: 40 }, () => '-x'), '+y'] }]
  expect(toolLine(call('Write', { file_path: '/a/b', content: 'y' }, { type: 'update', structuredPatch: patch }), 'tr')?.note).toBe('+1 −40')
  expect(toolLine(call('Write', { file_path: '/a/b', content: '' }, { type: 'create', structuredPatch: [] }), 'en')?.note).toBe('empty')
})
