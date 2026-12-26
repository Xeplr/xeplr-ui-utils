// Many files, a table each, against the REAL @xeplr/imports router and real
// Postgres: readFiles and importRows (dataImport/manyFiles.js) driven through
// createImportsApi, the way useManyFilesController drives them through the
// screen's calls. Runs when PG_HOST… and XEPLR_IMPORTS_DIR are set (as
// importsApi.test.js); skipped otherwise.
//
//   - three files read one after another: a row each, rows counted
//   - two files of the same name go to two tables (_2)
//   - a table that exists: the check says so and the row turns to Append
//   - imported one after another: each table really has its rows, and each
//     is its own row in the history
//   - one that fails (New table over a table that exists) says why; the rest load
//   - stopped after the first: the next is not started, its table never made
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { createImportsApi, createRunWatcher, checkResult, runResults } from '../src/imports/importsApi.js';
import { configureUpload, uploadHeaders } from '../src/fileUpload/uploadFile.js';
import { readFiles, importRows, withResults, modeAfterCheck, runState, doneSummary } from '../src/dataImport/manyFiles.js';

const results = []
const check = (name, cond) => { results.push([name, cond]); console.log((cond ? '  ok   ' : '  FAIL ') + name) }

console.log('\nmany files — readFiles and importRows against the real @xeplr/imports routes')

const dir = process.env.XEPLR_IMPORTS_DIR
if (!process.env.PG_HOST || !dir || !fs.existsSync(path.join(dir, 'index.js'))) {
  console.log('  skipped — needs PG_HOST… and XEPLR_IMPORTS_DIR')
  process.exit(0)
}
const req = createRequire(path.join(dir, 'index.js'))
const PG = { host: process.env.PG_HOST, port: Number(process.env.PG_PORT || 5432), user: process.env.PG_USER,
  password: process.env.PG_PASSWORD, database: process.env.PG_DATABASE || 'postgres' }
const CONFIG_DB = 'xeplr_config_uiutils_many'
const S = Date.now().toString(36)
const T = { orders: 'many_orders_' + S, customers: 'many_customers_' + S, prices: 'many_prices_' + S, late: 'many_late_' + S }

const db = req('@xeplr/db')
db.registerApplication('xeplr-uiutils-test')
db.registerMTs({ l1: { name: 'company', header: 'x-company-id' }, l2: { name: 'workspace', header: 'x-workspace-id' } })
const server = { host: PG.host, port: PG.port, user: PG.user, password: PG.password }
const admin = req('knex')({ client: 'pg', connection: Object.assign({}, server, { database: 'postgres' }), pool: { min: 0, max: 1 } })
await admin.raw('DROP DATABASE IF EXISTS ' + CONFIG_DB)
const boot = await db.bootstrapConfigDb({ connection: server, database: CONFIG_DB, seed: false })
const config = {
  ready: async () => {}, SERVICE_NAME: 'xeplr-uiutils-test',
  metaStore: req('@xeplr/actions/lib/uploader/meta-store-knex')(boot.db, { service: 'xeplr-uiutils-test', applicationId: 'xeplr-uiutils-test' }),
  ImportMeta: req('@xeplr/actions/lib/uploader/attach').ImportMeta.bindKnex(boot.db)
}
const uploadDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'uiutils-many-')))
process.env.XEPLR_DATA_DIR = uploadDir
const pool = new (req('pg').Pool)(PG)
const express = req('express')
const app = express()
app.use(db.mtMiddleware())
app.use((r, res, next) => { r.user = { id: 'u1', name: 'Tester' }; next() })
app.use('/api/imports', req(dir).router({
  config,
  resolveTarget: async (c, d) => (c === 'pg' && d === 'main' ? { dbType: 'postgres', dbConnection: PG } : null),
  listTargets: async () => [{ connectionId: 'pg', label: 'Local', databases: [{ id: 'main', label: 'Main' }] }]
}))
const srv = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)) })
const origin = 'http://127.0.0.1:' + srv.address().port
configureUpload({ getHeaders: () => ({ 'x-company-id': 'c1', 'x-workspace-id': 'w1' }) })
const api = createImportsApi(origin + '/api/imports/')
const watcher = createRunWatcher({ api, pollMs: 50 })

// The screen's calls, as useImportsController makes them (the upload by fetch: XHR is the browser's).
const deps = {
  upload: async (file) => {
    const form = new FormData()
    form.append('file', new Blob([file.text], { type: 'text/csv' }), file.name)
    return (await (await fetch(origin + '/api/imports/files', { method: 'POST', headers: uploadHeaders(), body: form })).json())
  },
  inspect: async (filePath) => checkResult(await watcher.wait((await api.inspect(filePath)).runId)),
  commit: async (filePath, mappings, meta) => {
    const started = await api.commit({ filePath, connectionId: 'pg', dbInfoId: 'main', originalFileName: meta.originalName,
      mappings: mappings.map((m) => ({ sheet: m.part, targetTable: m.target, mode: m.mode })) })
    return { results: runResults(await watcher.wait(started.runId)) }
  }
}
const file = (name, text) => ({ name, text, size: text.length })
const count = async (t) => Number((await pool.query('SELECT COUNT(*) AS n FROM "' + t + '"')).rows[0].n)
const exists = async (t) => (await pool.query('SELECT 1 FROM information_schema.tables WHERE table_name = $1', [t])).rows.length > 0

try {
  await pool.query('CREATE TABLE "' + T.customers + '" (name text, city text)')
  await pool.query('INSERT INTO "' + T.customers + '" VALUES (\'Asha\', \'Pune\')')
  await pool.query('CREATE TABLE "' + T.prices + '" (sku text, price numeric)')

  const picked = [
    { key: 'f1', file: file(T.orders + '.csv', 'sku,qty\nA1,3\nB2,5\nC3,7\n') },
    { key: 'f2', file: file(T.customers + '.csv', 'name,city\nRavi,Delhi\nMeera,Goa\n') },
    { key: 'f3', file: file(T.prices + '.csv', 'sku,price\nA1,9.5\n') }
  ]
  const told = []
  let rows = await readFiles(picked, deps, { rows: (k) => told.push(k) })
  check('read one after another: a row each, told as each is read', rows.length === 3 && told.join() === 'f1,f2,f3' && rows.every((r) => r.filePath && !r.error))
  check('rows counted by the check', rows[0].counted && rows[0].counted.rows === 3 && rows[1].counted.rows === 2)
  check('table names from the files', rows.map((r) => r.target).join() === [T.orders, T.customers, T.prices].join())

  const checked = await api.checkTarget({ filePath: rows[1].filePath, connectionId: 'pg', dbInfoId: 'main', targetTable: rows[1].target })
  rows[1] = Object.assign({}, rows[1], { mode: modeAfterCheck(rows[1], checked) })
  check('the customers table exists: the row turns to Append', checked.exists === true && rows[1].mode === 'append')
  // prices stays New table over a table that exists: the server refuses it.

  const order = []
  await importRows(rows, deps, { loading: (k) => order.push(k), ended: (k, res, err) => { rows = withResults(rows, k, res, err) } })
  check('imported one file after another, in order', order.join() === 'f1,f2,f3')
  check('orders: a new table with its 3 rows', runState(rows[0]).label === 'Loaded' && await count(T.orders) === 3)
  check('customers: 2 appended to the 1 there', runState(rows[1]).label === 'Loaded' && await count(T.customers) === 3)
  check('prices: failed, saying why; nothing added', runState(rows[2]).label === 'Failed' && runState(rows[2]).detail.length > 0 && await count(T.prices) === 0)
  const s = doneSummary(rows, 5000)
  check('done: 2 of 3 tables loaded, 5 rows', s.title === '2 of 3 tables loaded' && s.rows === 5 && s.failed === 1)
  const history = await api.history()
  check('each table its own row in the history', history.some((j) => j.targetTable === T.orders && j.status === 'completed') && history.some((j) => j.targetTable === T.customers && j.mode === 'append'))

  // Two files of the same name, and a stop after the first.
  const again = [{ key: 'g1', file: file('same.csv', 'a\n1\n') }, { key: 'g2', file: file('same.csv', 'a\n2\n') }]
  let twins = await readFiles(again, deps, {})
  const { distinctTargets } = await import('../src/dataImport/manyFiles.js')
  twins = distinctTargets([], twins).map((r, i) => Object.assign({}, r, { target: T.late + (i ? '_b' : '') }))
  check('the same name twice: two tables', distinctTargets([], await readFiles([{ key: 'h1', file: file('dup.csv', 'a\n1\n') }, { key: 'h2', file: file('dup.csv', 'a\n1\n') }], deps, {})).map((r) => r.target).join() === 'dup,dup_2')
  let stop = false
  await importRows(twins, deps, { ended: (k, res, err) => { twins = withResults(twins, k, res, err); stop = true } }, () => stop)
  check('stopped after the first: it loaded, the next never started', runState(twins[0]).label === 'Loaded' && runState(twins[1]).label === 'Not started' &&
    await count(T.late) === 1 && !(await exists(T.late + '_b')))
} catch (err) {
  check('no error: ' + err.message, false)
} finally {
  srv.closeAllConnections()
  await new Promise((r) => srv.close(r))
  for (const t of Object.values(T).concat([T.late + '_b'])) {
    for (const x of [t + '_import_errors', t]) await pool.query('DROP TABLE IF EXISTS "' + x + '"').catch(() => {})
  }
  await pool.end()
  await boot.db.destroy()
  await admin.raw('DROP DATABASE IF EXISTS ' + CONFIG_DB)
  await admin.destroy()
  fs.rmSync(uploadDir, { recursive: true, force: true })
}

const failed = results.filter(r => !r[1])
console.log(`\n${results.length - failed.length}/${results.length} passed`)
process.exit(failed.length ? 1 : 0)
