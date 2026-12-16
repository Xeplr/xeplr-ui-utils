// A FILE STRAIGHT TO AN S3 BUCKET FROM THE BROWSER — the server only signs.
//
// Against @xeplr/connections' routes for a saved S3 connection
// (`<base>/<id>/s3/start|links|finish|cancel`, 0.7+):
//   start  { name, bytes, contentType } → a ticket and the first links
//   PUT    each part (one for a small file) to its signed link, 4 at a time
//   links  fresh links when they run out or are about to expire
//   finish { ticket, parts: [{ partNumber, etag }] } → { bucket, key, bytes, … }
//   cancel { ticket } when it fails or is stopped (a big file's parts dropped)
// The bucket's login never reaches the browser; where the file goes and how
// big it may be are the server's.
//
// The JSON calls go through signedFetch (the app's sign-in, renewed on a 401);
// the PUTs go to S3 with no app headers. The bucket's CORS must allow PUT
// from this origin and expose ETag (README → uploadToS3).
import { signedFetch } from './uploadFile.js';

var RENEW_BEFORE_MS = 60 * 1000;   // a link this close to expiring is renewed first
var LINKS_PER_CALL = 100;

/** The routes' base for a saved connection, or null when it is not an S3 bucket. */
export function s3UploadUrl(connectionsBase, connection) {
  if (!connection || connection.connectionType !== 's3' || !connection.id) return null;
  return String(connectionsBase || '').replace(/\/+$/, '') + '/' + encodeURIComponent(connection.id) + '/s3';
}

/** Bytes [from, to) of part n (1-based) of a file of `bytes` in parts of `partSize`. */
export function partRange(bytes, partSize, n) {
  var from = (n - 1) * partSize;
  return { from: from, to: Math.min(bytes, from + partSize) };
}

/**
 * The parts to ask links for when part `n` has none: `n` first, then the
 * next parts still to send that have no link, up to 100.
 */
export function nextBatch(parts, n, isDone, hasLink) {
  var out = [n];
  for (var i = 1; i <= parts && out.length < LINKS_PER_CALL; i++) {
    if (i !== n && !isDone(i) && !hasLink(i)) out.push(i);
  }
  return out;
}

/** The whole upload's percent from what each part has sent. */
export function percentOf(sentByPart, total) {
  if (!total) return 100;
  var sent = 0;
  Object.keys(sentByPart).forEach(function(k) { sent += sentByPart[k]; });
  return Math.min(100, Math.round((sent / total) * 100));
}

function failure(message, code, status) {
  var err = new Error(message);
  err.code = code;
  if (status) err.status = status;
  return err;
}

async function postJson(url, body, signal) {
  var res = await signedFetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: signal });
  var json = await res.json().catch(function() { return null; });
  if (!res.ok) throw failure((json && (json.message || json.error)) || ('Upload failed (' + res.status + ')'), json && json.code, res.status);
  return json;
}

/** One PUT, with progress where the browser gives it (XHR); fetch elsewhere. → { status, etag } */
export function putPart(link, body, onSent, signal) {
  if (typeof XMLHttpRequest === 'undefined') {
    return fetch(link.url, { method: 'PUT', headers: link.headers || {}, body: body, signal: signal }).then(function(res) {
      if (res.ok && onSent) onSent(body.size != null ? body.size : body.length);
      return { status: res.status, etag: res.headers.get('etag') };
    });
  }
  return new Promise(function(resolve, reject) {
    var xhr = new XMLHttpRequest();
    xhr.open('PUT', link.url);
    var headers = link.headers || {};
    Object.keys(headers).forEach(function(k) { xhr.setRequestHeader(k, headers[k]); });
    if (onSent) xhr.upload.onprogress = function(e) { onSent(e.loaded); };
    xhr.onload = function() { resolve({ status: xhr.status, etag: xhr.getResponseHeader('ETag') }); };
    xhr.onerror = function() { resolve({ status: 0, etag: null }); };
    xhr.onabort = function() { reject(failure('The upload was stopped.', 'STOPPED')); };
    if (signal) {
      if (signal.aborted) return xhr.abort();
      signal.addEventListener('abort', function() { xhr.abort(); }, { once: true });
    }
    xhr.send(body);
  });
}

function wait(ms, signal) {
  return new Promise(function(resolve) {
    var t = setTimeout(resolve, ms);
    if (signal) signal.addEventListener('abort', function() { clearTimeout(t); resolve(); }, { once: true });
  });
}

/**
 * Upload one file straight to the bucket.
 * @param {File|Blob} file   (needs .size, .slice(); .name and .type used when given)
 * @param {object} options
 * @param {string} options.url            `<connections base>/<id>/s3` (s3UploadUrl)
 * @param {string} [options.name]         default file.name
 * @param {string} [options.contentType]  default file.type, else application/octet-stream
 * @param {function} [options.onProgress] (percent, loaded, total)
 * @param {AbortSignal} [options.signal]  stops the PUTs and cancels the upload
 * @param {number} [options.concurrency=4] parts in flight
 * @param {number} [options.retries=3]    tries again per part (network, 5xx, an expired link)
 * @param {function} [options.put]        (link, blob, onSent, signal) → { status, etag }; default putPart
 * @returns {Promise<{ bucket, key, bytes, contentType, etag, versionId }>}
 */
export async function uploadToS3(file, options) {
  var o = options || {};
  if (!o.url) throw failure('uploadToS3: give the connection\'s upload address (s3UploadUrl).', 'NO_URL');
  var signal = o.signal;
  var put = o.put || putPart;
  var retries = o.retries == null ? 3 : o.retries;
  var total = file.size;
  var started = await postJson(o.url + '/start', {
    name: o.name || file.name || 'file',
    bytes: total,
    contentType: o.contentType || file.type || 'application/octet-stream'
  }, signal);

  var links = {};
  var expires = Date.parse(started.linksExpireAt) || Infinity;
  function keep(list, until) { (list || []).forEach(function(l) { links[l.partNumber] = { link: l, until: until }; }); }
  keep(started.links, expires);
  var etags = {};
  var sent = {};
  function report() { if (o.onProgress) { var loaded = 0; Object.keys(sent).forEach(function(k) { loaded += sent[k]; }); o.onProgress(percentOf(sent, total), loaded, total); } }

  async function linkFor(n) {
    var have = links[n];
    if (have && have.until - Date.now() > RENEW_BEFORE_MS) return have.link;
    var batch = nextBatch(started.parts, n, function(i) { return Boolean(etags[i]); }, function(i) {
      var l = links[i];
      return Boolean(l && l.until - Date.now() > RENEW_BEFORE_MS);
    });
    var fresh = await postJson(o.url + '/links', { ticket: started.ticket, parts: batch }, signal);
    keep(fresh.links, Date.parse(fresh.linksExpireAt) || Infinity);
    return links[n].link;
  }

  async function send(n) {
    var range = partRange(total, started.multipart ? started.partSize : total, n);
    for (var attempt = 0; ; attempt++) {
      if (signal && signal.aborted) throw failure('The upload was stopped.', 'STOPPED');
      var link = await linkFor(n);
      var res;
      try {
        res = await put(link, file.slice(range.from, range.to), function(loaded) { sent[n] = loaded; report(); }, signal);
      } catch (err) {
        if (err && err.code === 'STOPPED') throw err;
        if (signal && signal.aborted) throw failure('The upload was stopped.', 'STOPPED');
        res = { status: 0, etag: null };
      }
      if (res.status >= 200 && res.status < 300) {
        if (!res.etag) throw failure('The bucket answered without an ETag: its CORS must expose ETag.', 'NO_ETAG');
        etags[n] = res.etag;
        sent[n] = range.to - range.from;
        report();
        return;
      }
      sent[n] = 0;
      if (res.status === 403) delete links[n];   // expired or refused: a fresh link once more
      var again = res.status === 0 || res.status === 403 || res.status >= 500 || res.status === 408 || res.status === 429;
      if (!again || attempt >= retries) {
        throw failure(res.status === 403
          ? 'The bucket refused the file (403). Check the bucket\'s CORS and the connection\'s key.'
          : 'The bucket did not take part ' + n + ' (' + (res.status || 'network error') + ').', 'PART_FAILED', res.status);
      }
      await wait(500 * Math.pow(2, attempt), signal);
    }
  }

  try {
    var queue = [];
    for (var i = 1; i <= started.parts; i++) queue.push(i);
    var workers = [];
    var failed = null;
    var width = Math.max(1, Math.min(o.concurrency || 4, queue.length));
    for (var w = 0; w < width; w++) {
      // The first part that fails stops the rest: no more parts are taken.
      workers.push((async function() {
        try { while (queue.length && !failed) await send(queue.shift()); }
        catch (err) { if (!failed) failed = err; queue.length = 0; }
      })());
    }
    await Promise.all(workers);
    if (failed) throw failed;
    var parts = Object.keys(etags).map(function(k) { return { partNumber: Number(k), etag: etags[k] }; });
    return await postJson(o.url + '/finish', { ticket: started.ticket, parts: started.multipart ? parts : [] }, signal);
  } catch (err) {
    if (started.multipart) await postJson(o.url + '/cancel', { ticket: started.ticket }).catch(function() {});
    throw err;
  }
}
