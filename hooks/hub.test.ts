import { expect, test } from 'claude-code/testing'
import { CHART_ROWS, GROW_FRAMES, applyTask, chartRows, clock, detailOf, nowKey, nowRows, progress, stripOf } from './hub'
import type { NowCard, Task } from './hub'
import type { Run } from './look'

const text = (row: Run[]) => row.map(r => r.text).join('')
const width = (row: Run[]) => Array.from(text(row)).length
const card = (over: Partial<NowCard> = {}): NowCard => ({ state: 'work', think: false, title: 'Okuyor', detail: 'register.tsx', elapsed: 42, tasks: null, ...over })

test('hub: the task list follows TaskCreate, TaskUpdate and TodoWrite', async () => {
  let list: Task[] = []
  list = applyTask(list, 'TaskCreate', { subject: 'Plan yap', description: 'x' }, { task: { id: '1', subject: 'Plan yap' } })
  list = applyTask(list, 'TaskCreate', { subject: 'Kodla', activeForm: 'Kodluyor' }, { task: { id: '2', subject: 'Kodla' } })
  expect(progress(list)).toEqual({ done: 0, total: 2, current: 'Plan yap' })
  list = applyTask(list, 'TaskUpdate', { taskId: '2', status: 'in_progress' }, {})
  expect(progress(list)).toEqual({ done: 0, total: 2, current: 'Kodluyor' })
  list = applyTask(list, 'TaskUpdate', { taskId: '1', status: 'completed' }, {})
  list = applyTask(list, 'TaskUpdate', { taskId: '2', status: 'deleted' }, {})
  expect(progress(list)).toEqual({ done: 1, total: 1, current: '' })
  list = applyTask(list, 'TodoWrite', { todos: [{ content: 'a', status: 'completed', activeForm: 'A' }, { content: 'b', status: 'in_progress', activeForm: 'B yapıyor' }] }, {})
  expect(progress(list)).toEqual({ done: 1, total: 2, current: 'B yapıyor' })
})

test('hub: broken task input changes nothing', async () => {
  const list: Task[] = [{ id: '1', subject: 'a', active: '', status: 'pending' }]
  for (const [tool, input, result] of [
    ['TaskCreate', null, null], ['TaskCreate', { subject: 'x' }, {}], ['TaskUpdate', { taskId: '9', status: 'completed' }, {}],
    ['TaskUpdate', { taskId: '1', status: 'finished' }, {}], ['TodoWrite', { todos: 'no' }, {}], ['Read', {}, {}],
  ] as const) expect([tool, applyTask(list, tool, input, result)]).toEqual([tool, list])
  expect(progress([])).toBe(null)
})

test('hub: the clock', async () => {
  expect([0, 7, 65, 3600, 3725, -3, NaN].map(clock)).toEqual(['0:00', '0:07', '1:05', '1:00:00', '1:02:05', '0:00', '0:00'])
})

test('hub: the card is two rows of exactly its width, at any width and frame', async () => {
  for (const columns of [20, 28, 38, 80]) {
    for (const c of [card(), card({ state: 'idle' }), card({ state: 'wait' }), card({ tasks: { done: 2, total: 5, current: 'Testleri yazıyor olan çok uzun bir görev adı' } }), card({ title: 'x'.repeat(90), detail: 'y'.repeat(90) })]) {
      for (const frame of [0, 1, 5, 99]) expect(nowRows(c, frame, columns).map(width)).toEqual([columns, columns])
    }
  }
})

test('hub: while working the shape turns and a line runs; waiting and done stand still', async () => {
  const at = (c: NowCard, f: number) => JSON.stringify(nowRows(c, f, 38))
  expect(at(card(), 0)).not.toBe(at(card(), 1))
  for (const still of [card({ state: 'idle' }), card({ state: 'wait' })]) expect(at(still, 0)).toBe(at(still, 3))
  expect(text(nowRows(card(), 0, 38)[0]!)).toMatch(/^[◐◓◑◒] Okuyor register\.tsx +0:42$/)
  expect(text(nowRows(card({ think: true }), 0, 38)[0]!)).toMatch(/^[◇◈◆] /)
  expect(text(nowRows(card({ state: 'wait' }), 0, 38)[0]!)).toMatch(/^\? /)
  expect(text(nowRows(card({ state: 'idle' }), 0, 38)[0]!)).toMatch(/^✓ /)
  expect(text(nowRows(card({ state: 'idle', elapsed: 0 }), 0, 38)[0]!)).toMatch(/^○ Okuyor/)
})

test('hub: with a task list the second row is its progress', async () => {
  const row = nowRows(card({ tasks: { done: 2, total: 4, current: 'Test' } }), 0, 38)[1]!
  expect(text(row)).toMatch(/^━+─+ 2\/4 Test +$/)
  const filled = text(row).split('─')[0]!.length
  const rest = text(row).split(' ')[0]!.length
  expect(filled).toBe(rest / 2)
  expect(text(nowRows(card({ tasks: { done: 4, total: 4, current: '' } }), 0, 38)[1]!)).toMatch(/^━+ 4\/4 +$/)
})

test('hub: the chart has one column a day, taller for more, and grows from nothing', async () => {
  const values = [0, 1, 2, 4, 8, 16, 32]
  const labels = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz']
  const full = chartRows(values, labels, 38, GROW_FRAMES)
  expect(full).toHaveLength(CHART_ROWS + 2)
  expect(full.map(width)).toEqual(Array.from({ length: CHART_ROWS + 2 }, () => 38))
  const painted = (rows: Run[][], day: number) => {
    let n = 0
    for (const row of rows.slice(0, CHART_ROWS)) {
      let x = 0
      for (const r of row) {
        for (const ch of r.text) {
          if (x === day * 5 && (r.backgroundColor !== undefined || ch === '▄')) n++
          x++
        }
      }
    }
    return n
  }
  expect(painted(full, 0)).toBe(0)
  expect(painted(full, 6)).toBe(CHART_ROWS)
  expect(painted(full, 1)).toBeGreaterThan(0) // a day with little work still shows
  expect(painted(full, 5)).toBeGreaterThan(painted(full, 2))
  expect(painted(chartRows(values, labels, 38, 0), 6)).toBe(0)
  expect(text(full[CHART_ROWS]!)).toContain('32')
  expect(text(full[CHART_ROWS + 1]!)).toContain('Pz')
  expect(chartRows([0, 0, 0, 0, 0, 0, 0], labels, 38, GROW_FRAMES).map(width)).toEqual(Array.from({ length: CHART_ROWS + 2 }, () => 38))
})

test('hub: what a tool is working on, in a few words', async () => {
  expect(detailOf('Read', { file_path: '/a/b/register.tsx' })).toBe('register.tsx')
  expect(detailOf('NotebookEdit', { notebook_path: '/a/n.ipynb' })).toBe('n.ipynb')
  expect(detailOf('Bash', { command: 'rm -rf x', description: 'Testleri çalıştır' })).toBe('Testleri çalıştır')
  expect(detailOf('Bash', { command: 'export TOKEN=abc' })).toBe('') // never the command itself: it can hold a secret
  expect(detailOf('WebSearch', { query: 'hava durumu' })).toBe('hava durumu')
  expect(detailOf('WebFetch', { url: 'https://user:pw@example.com/a?k=1' })).toBe('example.com')
  expect(detailOf('Grep', { pattern: 'foo\nbar' })).toBe('foo bar')
  expect(detailOf('Agent', { description: 'Dosyaları say' })).toBe('Dosyaları say')
  expect(detailOf('mcp__claude_ai_Firecrawl__firecrawl_search', {})).toBe('Firecrawl')
  expect(detailOf('Read', null)).toBe('')
})

test('hub: the words for what is happening', async () => {
  const table: [string | null, string, string][] = [
    ['Read', '', 'now_read'], ['Grep', '', 'now_search'], ['Glob', '', 'now_search'], ['Write', '', 'now_write'],
    ['Edit', '', 'now_edit'], ['MultiEdit', '', 'now_edit'], ['NotebookEdit', '', 'now_edit'], ['Bash', '', 'now_bash'],
    ['WebSearch', '', 'now_web'], ['WebFetch', '', 'now_web'], ['Agent', '', 'now_agent'], ['Task', '', 'now_agent'],
    ['mcp__x__y', '', 'now_tool'], [null, 'thinking', 'now_think'], [null, 'responding', 'now_answer'],
    [null, 'tool-input', 'now_prepare'], [null, 'requesting', 'now_work'], [null, '', 'now_work'], ['constructor', '', 'now_work'],
  ]
  for (const [tool, mood, key] of table) expect([tool, mood, nowKey(tool, mood)]).toEqual([tool, mood, key])
})

test('hub: in a narrow panel the chart keeps today and loses the oldest days', async () => {
  const labels = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
  for (const columns of [28, 30, 33, 34, 38]) {
    const rows = chartRows([1, 2, 3, 4, 5, 6, 77], labels, columns, GROW_FRAMES)
    expect(rows.map(width)).toEqual(Array.from({ length: CHART_ROWS + 2 }, () => columns))
    expect([columns, text(rows[CHART_ROWS]!).includes('77'), text(rows[CHART_ROWS + 1]!).includes('Paz')]).toEqual([columns, true, true])
  }
  const tiny = chartRows([1, 2, 3, 4, 5, 6, 77], labels, 12, GROW_FRAMES)
  expect(text(tiny[CHART_ROWS + 1]!)).toContain('Paz')
  expect(text(tiny[CHART_ROWS + 1]!)).not.toContain('Pzt')
})

test('hub: a turn that did not end well says so without a check, and background work shows no clock', async () => {
  const first = (c: NowCard) => text(nowRows(c, 0, 38)[0]!)
  expect(first(card({ state: 'idle', title: 'Durduruldu', detail: '', stopped: true }))).toMatch(/^■ Durduruldu +0:42$/)
  expect(first(card({ title: 'Arka planda çalışıyor', detail: '', timed: false }))).toMatch(/^[◐◓◑◒] Arka planda çalışıyor +$/)
})

test('hub: a connection problem has its own mark and line, and the words stay whole before the clock', async () => {
  const offline = card({ state: 'idle', title: 'İnternet bağlantısı yok', detail: '', trouble: 'offline', timed: false })
  const rows = nowRows(offline, 0, 38)
  expect(rows.map(width)).toEqual([38, 38])
  expect(text(rows[0]!)).toMatch(/^✕ İnternet bağlantısı yok +$/)
  expect(rows[0]![0]!.color).toBe('error')
  expect(text(rows[1]!)).toContain('╌')
  expect(rows[1]![0]!.color).toBe('error')
  const retry = card({ title: 'Yanıt alınamıyor, yeniden deniyor', detail: '', trouble: 'retry' })
  expect(text(nowRows(retry, 0, 46)[0]!)).toMatch(/^↻ Yanıt alınamıyor, yeniden deniyor +0:42$/)
  // too narrow for both: the clock goes, the words stay
  expect(text(nowRows(retry, 0, 36)[0]!)).toMatch(/^↻ Yanıt alınamıyor, yeniden deniyor *$/)
  expect(nowRows(retry, 0, 36)[0]![0]!.color).toBe('warning')
  // the line under it runs while it is tried again, also next to a task list
  expect(text(nowRows(retry, 0, 38)[1]!)).not.toBe(text(nowRows(retry, 4, 38)[1]!))
  expect(text(nowRows({ ...retry, tasks: { done: 1, total: 3, current: 'Kodluyor' } }, 0, 38)[1]!)).toContain('1/3')
})

const CARD = { state: 'work', think: false, title: 'Okuyor', detail: 'a.ts', elapsed: 7, tasks: null } as const

test('hub: the strip is whole where no other line says what Claude is at', () => {
  expect(stripOf(CARD, false)).toEqual({ card: CARD, row: 0 })
  expect(stripOf({ ...CARD, tasks: { done: 1, total: 3, current: 'x' } }, false)?.row).toBe(0)
})

test('hub: beside the working line the strip says only what that line does not', () => {
  const tasks = { done: 1, total: 3, current: 'Testleri yaz' }
  expect(stripOf(CARD, true)).toBe(null)
  expect(stripOf({ ...CARD, tasks: { done: 0, total: 0, current: '' } }, true)).toBe(null)
  expect(stripOf({ ...CARD, tasks }, true)?.row).toBe(1)
  // waiting for you and trouble come before the tasks, and the time is the working line's to say
  for (const c of [{ ...CARD, state: 'wait', tasks }, { ...CARD, trouble: 'offline', detail: '', tasks }, { ...CARD, trouble: 'retry', detail: '' }] as const) {
    const s = stripOf(c, true)
    expect(s?.row).toBe(0)
    expect(nowRows(s!.card, 0, 60)[0]!.map(r => r.text).join('').trimEnd()).toMatch(/^\S Okuyor( a\.ts)?$/)
  }
})
