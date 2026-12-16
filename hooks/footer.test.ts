import { expect, test } from 'claude-code/testing'
import { fitFoot, hintOf, pillColumns, widthOf } from './footer'
import type { FootIn } from './footer'

const IN: FootIn = { columns: 140, model: 'Haiku 5.5', effort: 'Orta', mode: 'Düzenlemeleri kabul et', modeShort: 'Düzenle', modes: '', remote: '○ Remote', isRemoteOn: false, files: [], agents: 0, agentsLabel: '2 ajan', hint: '', isWorking: false, panel: 'Panel' }

test('footer: with room everything is written out', () => {
  const f = fitFoot({ ...IN, files: ['a.md', 'b.md'], agents: 2, hint: 'ipucu', isWorking: true })
  expect(f).toEqual({ panel: 'Panel', model: 'Haiku 5.5', effort: 'Orta', mode: 'Düzenlemeleri kabul et', remote: '○ Remote', files: ['a.md', 'b.md'], more: 0, agents: '2 ajan', hint: 'ipucu' })
})

test('footer: it never asks for more than the row has, down to a narrow window', () => {
  const full: FootIn = { ...IN, files: ['TOPLANTI_NOTLARI_VE_EKLERI_2026.md', 'b.md', 'c.md'], agents: 3, hint: 'uzun bir ipucu', isWorking: true }
  for (const on of [full, { ...full, remote: '● Remote', isRemoteOn: true }]) {
    for (let columns = 46; columns <= 200; columns++) expect([columns, widthOf(fitFoot({ ...on, columns }), on) <= columns]).toEqual([columns, true])
  }
})

test('footer: the hint goes first, then the long mode name, then the files; the buttons stay', () => {
  const full: FootIn = { ...IN, files: ['bir.md', 'iki.md'], hint: 'uzun bir ipucu burada' }
  const at = (columns: number) => fitFoot({ ...full, columns })
  const widest = widthOf(at(200), full)
  expect(at(widest - 1).hint).toBe('')
  expect(at(widest - 1).files.length).toBe(2)
  const tight = at(45)
  expect(tight.files.length + tight.more).toBe(2) // counted, never just gone
  expect([tight.model !== '', tight.effort !== '', tight.mode !== '', tight.remote !== '']).toEqual([true, true, true, true])
})

test('footer: a long file name keeps its ending', () => {
  expect(fitFoot({ ...IN, files: ['TOPLANTI_NOTLARI_VE_EKLERI_2026.md'] }).files[0]).toMatch(/^TOPLANTI.*….*\.md$/)
})

test('footer: what Claude Code repeats in its hint is left out, the rest stays', () => {
  expect(hintOf('(shift+tab to cycle) · esc to interrupt', true)).toBe('')
  expect(hintOf('(shift+tab to cycle) · esc to interrupt', false)).toBe('esc to interrupt') // no button to stop it: say how
  expect(hintOf('? for shortcuts', true)).toBe('')
  expect(hintOf('⏵⏵ accept edits on (shift+tab to cycle) · ← for agents', true)).toBe('')
  expect(hintOf('Press Ctrl-C again to exit', true)).toBe('Press Ctrl-C again to exit')
  expect(hintOf('! for shell mode · ctrl+g to edit', true)).toBe('! for shell mode · ctrl+g to edit')
})

test('footer: the mode Claude Code writes at the left takes its part of the row', () => {
  expect(pillColumns('bilinmeyen')).toBe(0)
  expect(pillColumns('acceptEdits')).toBe('⏵⏵ accept edits on · '.length)
  expect(pillColumns('default') > 0 && pillColumns('plan') > 0 && pillColumns('auto') > 0 && pillColumns('bypassPermissions') > 0).toBe(true)
})

test('footer: the model and the effort are the last to be shortened, and are never gone', () => {
  const full: FootIn = { ...IN, files: ['bir.md', 'iki.md'], agents: 3, hint: 'uzun bir ipucu', isWorking: true }
  let isWhole = true
  for (let columns = 200; columns >= 10; columns--) {
    const f = fitFoot({ ...full, columns })
    expect([columns, f.model.startsWith('Haiku'), f.effort]).toEqual([columns, true, 'Orta'])
    if (isWhole && f.model !== 'Haiku 5.5') {
      isWhole = false
      expect([f.hint, f.files.length, f.agents, f.remote, f.mode]).toEqual(['', 0, '3', '○', 'Düzenle'])
    }
  }
})

test('footer: the panel’s button has its word while there is room, and gives it up before anything is shortened', () => {
  const widest = widthOf(fitFoot(IN), IN)
  expect([fitFoot(IN).panel, widest - widthOf({ ...fitFoot(IN), panel: '' }, IN)]).toEqual(['Panel', 6])
  expect(fitFoot({ ...IN, columns: widest }).panel).toBe('Panel')
  expect(fitFoot({ ...IN, columns: widest - 1 })).toMatchObject({ panel: '', mode: IN.mode, model: IN.model, effort: IN.effort })
})

// ---------- 1.0 ----------

test('footer: of a hint the advice goes first; what still runs stays longer than the files', () => {
  const full: FootIn = { ...IN, files: ['bir.md', 'iki.md'], agents: 1, agentsLabel: '1 ajan', hint: '1 shell · /tasks to see subagents · ↓ to manage' }
  const hints = new Set<string>()
  for (let columns = 200; columns >= 40; columns--) {
    const f = fitFoot({ ...full, columns })
    hints.add(f.hint)
    if (f.files.length > 0 || f.model === 'Haiku 5.5') expect([columns, f.hint.startsWith('1 shell')]).toEqual([columns, true])
  }
  expect([...hints]).toEqual(['1 shell · /tasks to see subagents · ↓ to manage', '1 shell · /tasks to see subagents', '1 shell', ''])
})

test('footer: a status line over the left half takes room from the right one, not from the left', () => {
  const full: FootIn = { ...IN, columns: 80, remote: '', agents: 1, agentsLabel: '1 ajan', hint: '1 shell' }
  expect(fitFoot(full)).toMatchObject({ hint: '1 shell', mode: 'Düzenlemeleri kabul et' })
  expect(fitFoot({ ...full, status: 50 })).toMatchObject({ hint: '1 shell', agents: '1 ajan', mode: 'Düzenle' })
  // no room beside it at all: it goes under it, and is not shortened for nothing
  expect(fitFoot({ ...full, status: 79 })).toMatchObject({ hint: '1 shell', mode: 'Düzenlemeleri kabul et', isUnder: true })
})
