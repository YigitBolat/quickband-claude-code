import { expect, test } from 'claude-code/testing'
import { PAGE, fitTab, listRows, packRows } from './fit'

test('fit: with room everything stands, up to a page of files', () => {
  expect(fitTab({ rows: 60, fixed: 20, chart: 8, files: 9 })).toEqual({ files: 9, hasChart: true })
  expect(fitTab({ rows: 90, fixed: 20, chart: 8, files: 25 })).toEqual({ files: PAGE, hasChart: true })
  expect(fitTab({ rows: 60, fixed: 20, chart: 8, files: 0 })).toEqual({ files: 0, hasChart: true })
})

test('fit: the list shrinks first, then the chart goes, and never all of the files', () => {
  // 9 files take 11 rows; 8 leave one to count, which takes the row it saves
  expect(fitTab({ rows: 39, fixed: 20, chart: 8, files: 9 })).toEqual({ files: 9, hasChart: true })
  expect(fitTab({ rows: 38, fixed: 20, chart: 8, files: 9 })).toEqual({ files: 7, hasChart: true })
  expect(fitTab({ rows: 34, fixed: 20, chart: 8, files: 9 })).toEqual({ files: 3, hasChart: true })
  expect(fitTab({ rows: 33, fixed: 20, chart: 8, files: 9 })).toEqual({ files: 9, hasChart: false })
  expect(fitTab({ rows: 25, fixed: 20, chart: 8, files: 9 })).toEqual({ files: 2, hasChart: false })
  expect(fitTab({ rows: 5, fixed: 20, chart: 8, files: 9 })).toEqual({ files: 1, hasChart: false })
  expect(fitTab({ rows: 27, fixed: 20, chart: 8, files: 0 })).toEqual({ files: 0, hasChart: false })
})

test('fit: what it keeps is never more than the room, while one file fits', () => {
  for (let rows = 24; rows < 70; rows++) {
    for (let files = 0; files < 30; files++) {
      const f = fitTab({ rows, fixed: 20, chart: 8, files })
      const used = 20 + (f.hasChart ? 8 : 0) + listRows(f.files, files)
      expect([rows, files, used <= rows]).toEqual([rows, files, true])
    }
  }
})

test('fit: chips in rows', () => {
  expect(packRows([], 1, 20)).toBe(0)
  expect(packRows([10, 9], 1, 20)).toBe(1)
  expect(packRows([10, 10], 1, 20)).toBe(2)
  expect(packRows([30, 5], 1, 20)).toBe(2)
})
