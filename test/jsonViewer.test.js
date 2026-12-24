import { kindOf, literal, entriesOf, summaryOf, pathText, isFolded, toggleFold, MAX_ITEMS } from '../src/jsonViewer/jsonViewer.js';

const results = []
const check = (name, cond) => { results.push([name, cond]); console.log((cond ? '  ok   ' : '  FAIL ') + name) }

console.log('\njsonViewer model')
check('kinds', ['object', 'array', 'string', 'number', 'boolean', 'null', 'null'].join() === [{}, [], 'a', 1, true, null, undefined].map(kindOf).join())
check('primitives as JSON writes them', literal('a"b') === '"a\\"b"' && literal(2.5) === '2.5' && literal(false) === 'false' && literal(null) === 'null')
check('a list: its items with their indexes', JSON.stringify(entriesOf(['x', 'y'])) === '{"entries":[[0,"x"],[1,"y"]],"more":0}')
check('an object: its keys in order', JSON.stringify(entriesOf({ b: 1, a: 2 }).entries) === '[["b",1],["a",2]]')
const big = Array.from({ length: MAX_ITEMS + 5 }, (_, i) => i)
check('a long list stops, and says how many more', entriesOf(big).entries.length === MAX_ITEMS && entriesOf(big).more === 5)
check('a primitive has no children', entriesOf(3).entries.length === 0)
check('folded, it says what it holds', summaryOf([1, 2]) === '[2 items]' && summaryOf([1]) === '[1 item]' && summaryOf({ a: 1 }) === '{1 key}' && summaryOf({}) === '{0 keys}' && summaryOf('x') === '"x"')
check('a path written the usual way', pathText(['steps', 'gate', 'rows', 0, 'active']) === 'steps.gate.rows[0].active' && pathText([]) === '')
check('shallow starts open, deep starts folded', !isFolded(['a'], {}) && isFolded(['a', 'b', 'c'], {}))
const t = toggleFold({}, ['a'])
check('folding by hand flips it, and again flips it back', isFolded(['a'], t) && !isFolded(['a'], toggleFold(t, ['a'])))
check('a deep one opened by hand', !isFolded(['a', 'b', 'c'], toggleFold({}, ['a', 'b', 'c'])))
check('the open depth can be set', isFolded(['a'], {}, 1) && !isFolded(['a', 'b'], {}, 5))

const failed = results.filter((r) => !r[1]).length
console.log('\n' + (results.length - failed) + '/' + results.length + ' passed')
process.exit(failed ? 1 : 0)
