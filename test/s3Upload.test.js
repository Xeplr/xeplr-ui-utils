// uploadToS3 against a real HTTP server playing both halves: the connection's
// four routes (@xeplr/connections /:id/s3/*, the sign-in checked) and the
// bucket the signed links point at. Parts in parallel, a link that expires,
// a part that fails and is sent again, the ETag CORS must expose, stopping,
// and a refused part that cancels the whole upload. (The real signing and its
// refusals are tested in @xeplr/actions and @xeplr/connections.)
import http from 'http';
import { configureUpload } from '../src/fileUpload/uploadFile.js';
import { uploadToS3, s3UploadUrl, partRange, nextBatch, percentOf } from '../src/fileUpload/s3Upload.js';

const results = []
const check = (name, cond) => { results.push([name, cond]); console.log((cond ? '  ok   ' : '  FAIL ') + name) }
console.log('\nuploadToS3 — a file straight to the bucket, the server only signs')

const MB = 1024 * 1024
let plan = {}                 // what the next start answers
let failPut = {}              // partNumber → statuses to answer before 200
let noEtag = false
let linkLife = 900
const calls = []
const stored = {}
let inFlight = 0, mostInFlight = 0

function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
function linksFor(numbers) {
  return numbers.map((n) => ({ partNumber: n, method: 'PUT', url: base + '/bucket/part/' + n + '?v=' + (calls.length), headers: plan.multipart ? {} : { 'content-type': plan.contentType }, bytes: null }))
}
const server = http.createServer((req, res) => {
  const chunks = []
  req.on('data', (c) => chunks.push(c))
  req.on('end', async () => {
    const body = Buffer.concat(chunks)
    const u = new URL(req.url, 'http://x')
    if (u.pathname.startsWith('/bucket/part/')) {
      const n = Number(u.pathname.split('/').pop())
      calls.push({ put: n, bytes: body.length, type: req.headers['content-type'] })
      inFlight++; mostInFlight = Math.max(mostInFlight, inFlight)
      await new Promise((r) => setTimeout(r, 15))
      inFlight--
      const queued = failPut[n] && failPut[n].shift()
      if (queued) { res.writeHead(queued); return res.end() }
      stored[n] = body
      res.writeHead(200, noEtag ? {} : { ETag: '"e' + n + '"' }); return res.end()
    }
    if (req.headers.authorization !== 'Bearer t') return json(res, 401, { message: 'Sign in' })
    const ask = body.length ? JSON.parse(body) : {}
    const step = u.pathname.split('/').pop()
    calls.push({ route: step, body: ask })
    const soon = new Date(Date.now() + linkLife * 1000).toISOString()
    if (step === 'start') {
      if (ask.bytes > 50 * MB) return json(res, 413, { message: 'This file is too big.', code: 'TOO_BIG' })
      plan = Object.assign({ contentType: ask.contentType }, ask.bytes > 10 * MB
        ? { multipart: true, partSize: 5 * MB, parts: Math.ceil(ask.bytes / (5 * MB)) }
        : { multipart: false, partSize: ask.bytes, parts: 1 })
      const first = []
      for (let i = 1; i <= Math.min(plan.parts, 2); i++) first.push(i)   // only two links: the rest asked for
      return json(res, 200, Object.assign({ ticket: 'T', key: 'uploads/u/' + ask.name, bytes: ask.bytes, links: linksFor(first), linksExpireAt: soon }, plan))
    }
    if (step === 'links') return json(res, 200, { links: linksFor(ask.parts), linksExpireAt: soon })
    if (step === 'finish') return json(res, 200, { bucket: 'b', key: 'uploads/u/x', bytes: plan.parts, parts: ask.parts })
    if (step === 'cancel') return json(res, 200, { cancelled: true })
    json(res, 404, {})
  })
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const base = 'http://127.0.0.1:' + server.address().port
configureUpload({ getHeaders: () => ({ Authorization: 'Bearer t' }) })
const url = s3UploadUrl(base + '/api/connections/', { id: 'c1', connectionType: 's3' })

function blob(bytes, name, type) { return new File([Buffer.alloc(bytes, 7)], name, { type: type }) }
function routes() { return calls.filter((c) => c.route).map((c) => c.route) }

// -- the pure parts
check('s3UploadUrl: only an S3 connection', url === base + '/api/connections/c1/s3'
  && s3UploadUrl('/api/connections', { id: 'c2', connectionType: 'database' }) === null && s3UploadUrl('/x', null) === null)
check('partRange: the last part is the rest', JSON.stringify(partRange(12, 5, 3)) === '{"from":10,"to":12}')
check('nextBatch: the part asked first, then those still without a link, 100 at most',
  JSON.stringify(nextBatch(5, 3, (i) => i === 1, (i) => i === 2)) === '[3,4,5]' && nextBatch(500, 1, () => false, () => false).length === 100)
check('percentOf: what was sent of the whole', percentOf({ 1: 5, 2: 5 }, 20) === 50 && percentOf({}, 0) === 100)

// -- a small file: one PUT with its type, then finish
calls.length = 0
let progress = []
let done = await uploadToS3(blob(3 * MB, 'prices.csv', 'text/csv'), { url, onProgress: (p) => progress.push(p) })
check('small: start → one PUT → finish', JSON.stringify(routes()) === '["start","finish"]' && calls.filter((c) => c.put).length === 1)
check('small: the PUT carries the whole file and its type', calls[1].bytes === 3 * MB && calls[1].type === 'text/csv')
check('small: finish sends no parts; its answer comes back', done.key === 'uploads/u/x' && calls[2].body.parts.length === 0 && calls[2].body.ticket === 'T')
check('small: progress reaches 100', progress[progress.length - 1] === 100)

// -- a big file: 5 parts, 2 links given, the rest asked for; one part fails twice
calls.length = 0; mostInFlight = 0
failPut = { 4: [500, 503] }
done = await uploadToS3(blob(23 * MB, 'export.bin'), { url, concurrency: 3 })
const puts = calls.filter((c) => c.put)
check('big: every part sent, part 4 twice more after a 500 and a 503', puts.filter((c) => c.put === 4).length === 3 && new Set(puts.map((c) => c.put)).size === 5)
check('big: the last part is the rest', puts.find((c) => c.put === 5).bytes === 3 * MB)
// At most three at a time, and more than one: on a slow machine a part can
// finish before the third starts, so exactly 3 is not something to require.
check('big: parts in parallel, never more than three at a time', mostInFlight >= 2 && mostInFlight <= 3)
check('big: the missing links asked for in one batch', JSON.stringify(calls.filter((c) => c.route === 'links').map((c) => c.body.parts)) === '[[3,4,5]]')
check('big: finish with every part and its ETag',
  JSON.stringify(done.parts.slice().sort((a, b) => a.partNumber - b.partNumber)) === JSON.stringify([1, 2, 3, 4, 5].map((n) => ({ partNumber: n, etag: '"e' + n + '"' }))))

// -- links about to expire are renewed before use; a 403 (expired) gets a fresh one
calls.length = 0; linkLife = 30
failPut = { 1: [403] }
await uploadToS3(blob(1000, 'a.txt'), { url })
check('a link close to expiring is renewed first, and again after a 403', routes().filter((r) => r === 'links').length === 2 && JSON.stringify(routes()) === '["start","links","links","finish"]')
linkLife = 900

// -- a part refused for good: the upload is cancelled, the error says why
calls.length = 0
failPut = { 2: [400] }
let err = await uploadToS3(blob(12 * MB, 'b.bin'), { url, retries: 1 }).catch((e) => e)
check('a refused part: the error names it, the upload is cancelled', err.code === 'PART_FAILED' && /part 2 \(400\)/.test(err.message) && routes().includes('cancel') && !routes().includes('finish'))

calls.length = 0
failPut = { 1: [403, 403, 403] }
err = await uploadToS3(blob(12 * MB, 'b.bin'), { url, retries: 2 }).catch((e) => e)
check('403 every time: says to check CORS and the key', /CORS and the connection's key/.test(err.message) && routes().includes('cancel'))

// -- no ETag: CORS does not expose it
calls.length = 0; failPut = {}; noEtag = true
err = await uploadToS3(blob(12 * MB, 'c.bin'), { url }).catch((e) => e)
check('no ETag in the answer: says CORS must expose it', err.code === 'NO_ETAG' && routes().includes('cancel'))
noEtag = false

// -- the server refuses the start: its words, nothing sent
calls.length = 0
err = await uploadToS3(blob(51 * MB, 'huge.bin'), { url }).catch((e) => e)
check('start refused: the server\'s message and code, nothing PUT', err.code === 'TOO_BIG' && err.status === 413 && /too big/.test(err.message) && !calls.some((c) => c.put))

// -- stopped by the person
calls.length = 0
const stop = new AbortController()
const p = uploadToS3(blob(23 * MB, 'd.bin'), { url, signal: stop.signal, concurrency: 1, put: (link, body, onSent, signal) => {
  stop.abort()
  return Promise.reject(Object.assign(new Error('stopped'), { code: 'STOPPED' }))
} })
err = await p.catch((e) => e)
check('stopped: STOPPED, the big upload cancelled', err.code === 'STOPPED' && routes().includes('cancel') && !routes().includes('finish'))

err = await uploadToS3(blob(1, 'x'), {}).catch((e) => e)
check('no address: says so', err.code === 'NO_URL')

server.close()
const failed = results.filter((r) => !r[1])
console.log(failed.length ? '\n' + failed.length + ' FAILED' : '\nall ' + results.length + ' passed')
if (failed.length) process.exit(1)
