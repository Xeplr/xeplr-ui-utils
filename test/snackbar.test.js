import { JSDOM } from 'jsdom'

// A real DOM (jsdom) for raiseSnackbar, which makes its own nodes.
const dom = new JSDOM('<!doctype html><body></body>')
globalThis.document = dom.window.document
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0)

const { toastKey, repeatOf, toastText, raiseSnackbar } = await import('../src/snackbar/snackbar.js')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const onScreen = () => Array.from(document.querySelectorAll('#xeplr-snackbar-container > div')).map((e) => e.textContent)

const results = []
const check = (name, cond) => { results.push([name, cond]); console.log((cond ? '  ok   ' : '  FAIL ') + name) }

console.log('\nsnackbar repeats')

const a = { key: toastKey('Failed to fetch', 'error'), count: 1 }
const showing = [a, { key: toastKey('Saved', 'success'), count: 1 }]
check('the same words and look find the toast on screen', repeatOf(showing, toastKey('Failed to fetch', 'error')) === a)
check('the same words in another look are a different toast', repeatOf(showing, toastKey('Failed to fetch', 'default')) === null)
check('other words are a different toast', repeatOf(showing, toastKey('Failed to save', 'error')) === null)
check('no look given is the default look', toastKey('Hi') === toastKey('Hi', 'default'))
check('a toast going away is not reused', repeatOf([{ key: a.key, count: 1, dismissed: true }], a.key) === null)
check('nothing on screen finds nothing', repeatOf([], a.key) === null)
check('shown once reads as the message', toastText('Failed to fetch', 1) === 'Failed to fetch')
check('shown again counts', toastText('Failed to fetch', 3) === 'Failed to fetch ×3')

console.log('\nraiseSnackbar on a page')
// Saved: shown 300 ms, gone from the page at 500 (a 200 ms fade).
for (let i = 0; i < 20; i++) raiseSnackbar('Failed to fetch', { design: 'error', duration: 300 })
raiseSnackbar('Saved', { design: 'success', duration: 300 })
check('twenty of the same error are one toast that counts them', JSON.stringify(onScreen()) === JSON.stringify(['Failed to fetch \u00d720', 'Saved']))
// The error again at 200 ms: shown until 500, gone at 700.
await wait(200)
raiseSnackbar('Failed to fetch', { design: 'error', duration: 300 })
await wait(400)
check('a repeat keeps it up for its full time again', onScreen().includes('Failed to fetch \u00d721') && !onScreen().includes('Saved'))
await wait(300)
check('then it goes', onScreen().length === 0)
raiseSnackbar('Failed to fetch', { design: 'error', duration: 120 })
check('once gone, the same message is a new toast again', JSON.stringify(onScreen()) === JSON.stringify(['Failed to fetch']))
document.querySelector('#xeplr-snackbar-container > div').onclick()
await wait(250)
check('a click dismisses it', onScreen().length === 0)

const failed = results.filter((r) => !r[1])
if (failed.length) { console.log('\n' + failed.length + ' failed'); process.exit(1) }
console.log('\nall ok')
