import { expect, test } from 'claude-code/testing'

import { runsThere } from './modscope'
import type { Scoped } from './modscope'

const ID = 'quickband@quickband'
const on = { enabledPlugins: { [ID]: true } }
const off = { enabledPlugins: { [ID]: false } }
const records = (...list: object[]) => ({ version: 2, plugins: { [ID]: list } })
const USER = records({ scope: 'user' })
const ask = (more: { scope?: string; user?: object | null; project?: object | null; local?: object | null; flag?: object; policy?: object; installed?: unknown }) =>
  runsThere({
    scope: 'scope' in more ? more.scope : 'user',
    layers: [more.user ?? {}, more.project === undefined ? {} : more.project, more.local === undefined ? {} : more.local, more.flag ?? {}, more.policy ?? {}] as Scoped['layers'],
    installed: 'installed' in more ? more.installed : USER,
  })

test('modscope: installed for you it runs everywhere, unless that folder says otherwise', () => {
  expect(ask({ user: on })).toBe('yes')
  expect(ask({ user: on, project: off })).toBe('off')
  expect(ask({ user: on, local: off })).toBe('off')
  expect(ask({ user: on, project: off, local: on })).toBe('yes') // the later one counts
  expect(ask({ user: off, project: on })).toBe('yes')
  expect(ask({ user: on, policy: off })).toBe('off')
  expect(ask({ user: on, flag: off })).toBe('off')
})

test('modscope: installed for one folder it runs only where it is switched on', () => {
  for (const scope of ['project', 'local']) {
    expect([scope, ask({ scope, installed: records({ scope, projectPath: '/a' }) })]).toEqual([scope, 'absent'])
    expect([scope, ask({ scope, project: on, installed: records({ scope, projectPath: '/a' }, { scope, projectPath: '/b' }) })]).toEqual([scope, 'yes'])
    expect([scope, ask({ scope, project: on, installed: records({ scope, projectPath: '/a' }) })]).toEqual([scope, 'yes']) // switched on there, fetched for /a: it runs
    expect([scope, ask({ scope, project: on, installed: records() })]).toEqual([scope, 'absent'])
  }
  expect(ask({ policy: on, installed: {} })).toBe('yes') // the organization's
})

test('modscope: "disableAllHooks" stops it however it came', () => {
  const none = { disableAllHooks: true }
  for (const scope of ['user', 'session']) {
    expect([scope, ask({ scope, user: on, project: none })]).toEqual([scope, 'hooks'])
    expect([scope, ask({ scope, user: on, local: none })]).toEqual([scope, 'hooks'])
    expect([scope, ask({ scope, user: on, project: none, local: { disableAllHooks: false } })]).toEqual([scope, 'yes'])
  }
})

test('modscope: a folder given with --plugin-dir needs no switch', () => {
  expect(ask({ scope: 'session' })).toBe('yes')
  expect(ask({ scope: 'session', project: off })).toBe('yes') // that is another copy, the installed one
})

test('modscope: what cannot be read is not taken for a yes', () => {
  expect(ask({ user: on, project: null })).toBe('unsure')
  expect(ask({ user: on, installed: null })).toBe('unsure')
  expect(ask({ scope: undefined, user: on })).toBe('unsure')
  expect(ask({ user: { enabledPlugins: 'x' } })).toBe('absent')
  expect(ask({ user: on, installed: [] })).toBe('absent')
})
