import { expect, test } from 'claude-code/testing'
import { cells, cutStart, padCells } from './cards'
import { typedUrl } from './tabs/sites'

test('tabs: a path is cut at its start by the columns it takes, wide letters counted as two', () => {
  expect(cutStart('ab/cd', 5)).toBe('ab/cd')
  expect(cutStart('ab/cd/ef', 5)).toBe('…d/ef')
  for (const s of ['日本語ファイル名がとても長い.txt', 'emoji👩‍👩‍👧x.txt', 'çok uzun bir ad.md']) for (const n of [6, 11, 12]) expect([s, n, cells(cutStart(s, n)) <= n]).toEqual([s, n, true])
  expect([padCells('日本', 6), padCells('abc', 2)]).toEqual(['日本  ', 'abc'])
})

test('tabs: a web address as people type it', () => {
  for (const [said, url] of [
    ['example.com', 'https://example.com'], ['HTTPS://Example.com/A', 'https://Example.com/A'], ['http://intranet/wiki', 'http://intranet/wiki'], ['http://[::1]:3000/', 'http://[::1]:3000/'],
    ['localhost:3000', 'http://localhost:3000'], ['127.0.0.1:8080/x', 'http://127.0.0.1:8080/x'], ['nas:5000', 'http://nas:5000'], ['192.168.1.1', 'https://192.168.1.1'], ['example.com:8443', 'https://example.com:8443'],
    ['türkçe.com.tr', 'https://türkçe.com.tr'],
    ['wiki', null], ['x.com/a b', null], ['', null], ['javascript:alert(1)', null], ['ftp://x.com', null], ['https://', null], ['https://.com', null], ['https://a..b', null], ['file:///etc/passwd', null],
  ] as const) expect([said, typedUrl(said)]).toEqual([said, url])
})
