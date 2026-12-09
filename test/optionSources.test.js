import { createOptionSources } from '../src/optionSources/optionSources.js'

const results = []
const check = (name, cond, extra) => { results.push([name, cond]); console.log((cond ? '  ok   ' : '  FAIL ') + name + (cond || extra === undefined ? '' : ' — ' + JSON.stringify(extra))) }

console.log('\noption sources')
const asked = []
const DATA = {
  '/connectioninfo': { dataArray: [{ id: 'c1', label: 'ERP', connectionType: 'database' }, { id: 'c2', label: 'Bank', connectionType: 'database' }, { id: 'a1', label: 'Bank API', connectionType: 'api' }, { id: 's1', label: 'Acme store', connectionType: 'shopify' }, { id: 'g1', label: 'Sales sheets', connectionType: 'google_sheets' }] },
  '/dbinfo': { dataArray: [{ id: 'd1', dbName: 'erp_main', connectionId: 'c1' }, { id: 'd2', dbName: 'bank', connectionId: 'c2' }] },
  '/warehouse/tables': { tables: [{ id: 't1', name: 'sales' }] },
  '/params': { params: [{ name: 'from' }, { name: 'to' }] },
  '/dsparams': { params: [{ name: 'region', type: 'string', defaultValue: 'North' }, { name: '' }, { type: 'date' }] },
  '/auth/api/admin/roles': [{ id: 'r1', name: 'Accounts' }, { id: 'r2', name: 'Sales' }]
}
const fetchJson = async (path) => { asked.push(path); return DATA[path.split('?')[0]] }
const src = createOptionSources({
  connections: { url: '/connectioninfo', value: 'id', label: 'label', where: { connectionType: 'database' } },
  apis: { url: '/connectioninfo', value: 'id', label: 'label', where: { connectionType: 'api' } },
  services: { url: '/connectioninfo', value: 'id', label: 'label', where: { connectionType: ['api', 'shopify', 'google_sheets'] } },
  databases: { url: '/dbinfo', value: 'id', label: 'dbName' },
  tables: { url: '/warehouse/tables', value: 'id', label: 'name', key: 'tables' },
  params: { url: '/params', value: 'name', key: 'params' },
  dsparams: { url: '/dsparams', value: 'name', key: 'params' },
  roles: { url: '/auth/api/admin/roles', value: 'name', label: 'name' }
}, fetchJson)

check('a kind the host listed is offered; one it did not is a text box', src.has('connections') && !src.has('folders') && !src.has(undefined))
const conns = await src.fetchOptions('connections')
check('labels to show, ids to store', JSON.stringify(conns) === '[{"value":"c1","label":"ERP"},{"value":"c2","label":"Bank"}]', conns)
const dbs = await src.fetchOptions('databases', { name: 'connectionId', value: 'c1', clientKey: 'connectionId' })
const apis = await src.fetchOptions('apis')
check('where: only the kind asked for, asked of the server too', JSON.stringify(apis) === '[{"value":"a1","label":"Bank API"}]' && asked.includes('/connectioninfo?limit=0&connectionType=api'), apis)
const services = await src.fetchOptions('services')
check('where with a list: any one of them, checked in the browser (not sent)', JSON.stringify(services.map((o) => o.value)) === '["a1","s1","g1"]' && asked.includes('/connectioninfo?limit=0'), services)
check('a dependent list is narrowed, on the server and in the browser', dbs.length === 1 && dbs[0].label === 'erp_main' && asked.includes('/dbinfo?limit=0&connectionId=c1'), dbs)
check('a hand-written endpoint answers under its own key', (await src.fetchOptions('tables'))[0].label === 'sales')
check('nothing configured: nothing asked', (await src.fetchOptions('folders')).length === 0 && !asked.some((p) => p.includes('folders')))
check('suggestions are values, asked with everything they need', JSON.stringify(await src.fetchSuggestions('params', { connectionId: 'c1', procedure: 'p' })) === '["from","to"]')
check('...and nothing while something they need is not chosen', (await src.fetchSuggestions('params', { connectionId: 'c1', procedure: '' })).length === 0)

const rows = await src.fetchSuggestionRows('dsparams', { datasetId: 'd1' })
check('suggestion rows keep every field the endpoint answers', JSON.stringify(rows) === '[{"name":"region","type":"string","defaultValue":"North"}]' && asked.includes('/dsparams?limit=0&datasetId=d1'), rows)
check('...a row with no name is dropped', rows.length === 1)
check('...and nothing is asked while something they need is not chosen', (await src.fetchSuggestionRows('dsparams', { datasetId: '' })).length === 0 && (await src.fetchSuggestionRows('nope', { a: 1 })).length === 0)

check('an answer that is itself the list is read as one', JSON.stringify(await src.fetchOptions('roles')) === '[{"value":"Accounts","label":"Accounts"},{"value":"Sales","label":"Sales"}]')

console.log('\nlocked options')
const lockedSrc = createOptionSources({
  runs: { url: '/runs', value: 'id', label: 'name', locked: 'locked', why: 'why' }
}, async () => ({ dataArray: [{ id: 'f1', name: 'Churn', locked: false, why: null }, { id: 'f2', name: 'Fraud', locked: true, why: 'Needs an AutoML seat' }] }))
const runs = await lockedSrc.fetchOptions('runs')
check('a row the host marks locked is still offered, saying why', JSON.stringify(runs) === '[{"value":"f1","label":"Churn"},{"value":"f2","label":"Fraud","locked":true,"why":"Needs an AutoML seat"}]', runs)

const failed = results.filter(([, c]) => !c).length
console.log(`\n${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
