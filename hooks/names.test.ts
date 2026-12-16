import { expect, test } from 'claude-code/testing'
import { isOldFile, nameIn, readNames, valueName, writeEntry } from './names'

test('names: a file says the same in English and in the names it had before', () => {
  const old = { githubKullaniciAdi: 'octo', driveAdresi: 'd', siteler: [{ ad: 'A', url: 'u', yedek: 'y' }], klasorler: ['/a'], istemler: [{ ad: 'P', metin: 'M' }], calismaYazilari: ['w'], animasyon: false, logo: ['x'] }
  const now = { githubUser: 'octo', driveUrl: 'd', sites: [{ name: 'A', url: 'u', fallback: 'y' }], folders: ['/a'], prompts: [{ name: 'P', text: 'M' }], workingLines: ['w'], animation: false, logo: ['x'] }
  expect(readNames(old)).toEqual(old)
  expect(readNames(now)).toMatchObject({ githubKullaniciAdi: 'octo', klasorler: ['/a'], calismaYazilari: ['w'], animasyon: false, logo: ['x'], siteler: [{ ad: 'A', url: 'u', yedek: 'y' }], istemler: [{ ad: 'P', metin: 'M' }] })
  for (const odd of [null, 3, 'x', ['a']]) expect(readNames(odd)).toEqual({})
  expect(readNames({ sites: 'no list', prompts: [4, null] })).toMatchObject({ siteler: 'no list', istemler: [4, null] })
})

test('names: what the mod writes has the names the file has', () => {
  expect([nameIn({ siteler: [] }, 'siteler'), nameIn({ siteler: [] }, 'klasorler'), nameIn({ sites: [] }, 'klasorler'), nameIn({}, 'siteler')]).toEqual(['siteler', 'klasorler', 'folders', 'sites'])
  // both are there: the English one is the one that is read, so it is the one that is written
  expect([nameIn({ siteler: [], sites: [] }, 'siteler'), nameIn({ klasorler: [], sites: [] }, 'klasorler')]).toEqual(['sites', 'klasorler'])
  expect([isOldFile({ siteler: [] }), isOldFile({ sites: [] }), isOldFile({}), isOldFile({ logo: [] })]).toEqual([true, false, false, false])
  expect(writeEntry({ siteler: [] }, { ad: 'A', url: 'u' })).toEqual({ ad: 'A', url: 'u' })
  expect(writeEntry({}, { ad: 'A', url: 'u' })).toEqual({ name: 'A', url: 'u' })
  expect([valueName('githubUser'), valueName('githubKullaniciAdi'), valueName('else')]).toEqual(['githubKullaniciAdi', 'githubKullaniciAdi', 'else'])
})
