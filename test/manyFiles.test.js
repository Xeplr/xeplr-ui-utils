// Many files, a table each (dataImport/manyFiles.js): the rows a read file
// gives, distinct table names, Append for a table that exists, readiness,
// what the Import button says, how a row stands while and after importing,
// and the done summary. The runs against the real router: manyFilesImport.test.js.
import {
  rowsOfFile, unreadRow, distinctTargets, modeAfterCheck, problemsOf, rowReadiness, rowBlocks, importLabel,
  pickedText, pickedBytes, runState, doneSummary, withResults, importRows
} from '../src/dataImport/manyFiles.js'
import { MANY_FILES_RULES } from '../src/dataImport/validateDesign.js'

const results = []
const check = (name, cond) => { results.push([name, cond]); console.log((cond ? '  ok   ' : '  FAIL ') + name) }

console.log('\nmany files — rows')
const csv = { name: 'Orders 2026.csv', size: 1200 }
const book = { name: 'products.xlsx', size: 5000 }
const one = rowsOfFile('f1', csv, { filePath: '/u/a.csv', rows: { '': { rows: 12 } }, checks: { '': [{ key: 'pastedRows', message: 'm', fixLabel: 'Fix' }] } })
check('a CSV is one row, named from the file', one.length === 1 && one[0].part === null && one[0].target === 'orders_2026' && one[0].filePath === '/u/a.csv')
check('…its row count, its checks, a fix on by default, New table', one[0].counted.rows === 12 && one[0].checks.length === 1 && one[0].fixes.pastedRows === true && one[0].mode === 'new' && one[0].include)
const sheets = rowsOfFile('f2', book, { filePath: '/u/b.xlsx', parts: ['Products', 'Prices'], rows: { Products: { rows: 812 } } })
check('an Excel file: a row per sheet, named from the sheet', sheets.map((r) => r.target).join() === 'products,prices' && sheets[0].key !== sheets[1].key && sheets[1].counted === null)
const bad = unreadRow('f3', { name: 'x.csv', size: 1 }, 'Too big')
check('a file that could not be read: shown, never imported', !bad.include && bad.error === 'Too big')
const renamed = distinctTargets(one, rowsOfFile('f4', { name: 'orders_2026.csv', size: 1 }, { filePath: '/u/c.csv' }).concat(rowsOfFile('f5', { name: 'orders 2026.json', size: 1 }, { filePath: '/u/d.json' })))
check('the same table name twice: _2, _3', renamed.map((r) => r.target).join() === 'orders_2026_2,orders_2026_3')

console.log('\nchecks and readiness')
check('the table exists, mode untouched: Append', modeAfterCheck(one[0], { exists: true }) === 'append')
check('…not when the person chose', modeAfterCheck(Object.assign({}, one[0], { modeChosen: true }), { exists: true }) === 'new')
check('…not when it does not exist', modeAfterCheck(one[0], { exists: false }) === 'new')
const extra = { result: { exists: true, matched: ['a'], extra: ['brand'], missing: [] } }
const appending = Object.assign({}, one[0], { mode: 'append' })
const p = problemsOf(appending, extra)
check('a column the table lacks: refused, so it needs a look', p.some((x) => x.level === 'error' && /brand/.test(x.message)) && rowReadiness(appending, p, false).label === 'Needs a look' && rowBlocks(appending, p))
check('a check that failed: a warning, never a block', problemsOf(appending, { error: 'down' })[0].level === 'warning' && !rowBlocks(appending, problemsOf(appending, { error: 'down' })))
check('left out: no problems, not a block', problemsOf(Object.assign({}, appending, { include: false }), extra).length === 0 && !rowBlocks(Object.assign({}, appending, { include: false }), p))
check('readiness words', rowReadiness(bad, [], false).label === 'Could not read it' && rowReadiness(Object.assign({}, one[0], { target: ' ' }), [], false).label === 'Name the table' &&
  rowReadiness(one[0], [], true).label === 'Checking…' && rowReadiness(one[0], [], false).label === 'Ready')
check('Import 5 tables / 1 table', importLabel(5) === 'Import 5 tables' && importLabel(1) === 'Import 1 table')
check('4 files picked · 5 tables', pickedText(one.concat(sheets, [bad], rowsOfFile('f6', { name: 'r.json', size: 3 }, { filePath: '/u/r' }))) === '4 files picked · 4 tables')
check('each file counted once in the size', pickedBytes(one.concat(sheets)) === 6200)

console.log('\nimporting and done')
check('waiting, loading, stopped, not started, left out', runState(one[0]).label === 'Waiting' && runState(Object.assign({}, one[0], { run: 'loading' })).label === 'Loading' &&
  runState(Object.assign({}, one[0], { run: 'stopped' })).label === 'Stopped' && runState(Object.assign({}, one[0], { run: 'not started' })).label === 'Not started' && runState(bad).label === 'Left out')
const ended = withResults(sheets, 'f2', [{ part: 'Products', success: true, rows: 812 }, { part: 'Prices', success: false, error: 'permission denied' }], null)
check('a file\'s results land on its sheets', runState(ended[0]).label === 'Loaded' && runState(ended[1]).label === 'Failed' && runState(ended[1]).detail === 'permission denied')
check('a run that failed: every row of the file says why', withResults(one, 'f1', null, 'boom')[0].run.error === 'boom')
check('a sheet the run did not mention: failed, said so', /said nothing/.test(withResults(sheets, 'f2', [], null)[0].run.error))
const loadedCsv = withResults(one, 'f1', [{ part: null, success: true, rows: 12 }], null)
const s = doneSummary(loadedCsv.concat(ended, [bad]), 41000)
check('3 tables tried, 2 loaded: the title, rows and time, one failed', s.title === '2 of 3 tables loaded' && s.sub === '824 rows in 41 s. One failed, and says why below.' && s.failed === 1)
check('all loaded', doneSummary(loadedCsv, 2000).title === 'The table is loaded')

console.log('\nimportRows — order, stop, left out')
{
  const calls = []
  const rows = one.concat(sheets)
  await importRows(rows, { commit: async (fp, maps) => { calls.push(fp + ':' + maps.map((m) => m.target).join('+')); return { results: [] } } }, {})
  check('one import per file, its sheets together, in order', calls.join(' ') === '/u/a.csv:orders_2026 /u/b.xlsx:products+prices')
  const ends = []
  let stop = false
  await importRows(rows, { commit: async () => { stop = true; return { results: [] } } }, { ended: (k, r, e) => ends.push(k + ':' + (e || 'ok')) }, () => stop)
  check('stopped after the first: the rest not started', ends.join(' ') === 'f1:ok f2:not started')
  const went = []
  await importRows(rows, { commit: async (fp) => { went.push(fp); return { results: [] } } }, { still: (r) => r.fileKey !== 'f1' })
  check('a row left out while it waited is not imported', went.join() === '/u/b.xlsx')
  const failedEnds = []
  await importRows(one, { commit: async () => { throw new Error('The import was stopped.') } }, { ended: (k, r, e) => failedEnds.push(e) })
  check('a stopped run is "stopped"', failedEnds[0] === 'stopped')
}

console.log('\nthe design rules')
check('Import button while ready, Stop while importing', MANY_FILES_RULES[0].when({ many: { phase: 'ready' } }) && !MANY_FILES_RULES[0].when({ many: { phase: 'importing' } }) &&
  MANY_FILES_RULES[1].when({ many: { phase: 'importing' } }) && !MANY_FILES_RULES[1].when({}))

const failed = results.filter(r => !r[1])
console.log(`\n${results.length - failed.length}/${results.length} passed`)
process.exit(failed.length ? 1 : 0)
