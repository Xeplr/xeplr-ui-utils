// MANY FILES, A TABLE EACH — model. Pure functions and two React-free runs
// (readFiles, importRows); useManyFilesController.js holds the state.
//
// Several files picked at once: each file — or each sheet of an Excel file —
// is a ROW with its own table name, mode, checks and row count, exactly what
// one file's import has per part (dataImport.js). They are read one after
// another, then imported one file after another through the same calls one
// file uses (onUpload, onInspect, onCheckTarget, onCommit): no route of its
// own, and every table is its own import in the history.
//
// A row: { key, fileKey, fileName, size, filePath, part, target, mode,
//          modeChosen, include, fixes, counted, checks, error, run }
//   run: null (not started) | 'loading' | { success, rows, error, dropped, jobId, note } | 'stopped' | 'not started'

import { sanitizeTargetName, targetProblems, blocksImport, checksFor, initialFixes, DEFAULT_MODE } from './dataImport.js';

/** The rows a read file gives: one per sheet, or one for the whole file. */
export function rowsOfFile(fileKey, file, inspected) {
  var counts = (inspected && inspected.rows) || {};
  var parts = inspected && inspected.parts && inspected.parts.length ? inspected.parts : [null];
  return parts.map(function(part) {
    return {
      key: fileKey + '\u0000' + (part == null ? '' : part),
      fileKey: fileKey, fileName: file.name, size: file.size, filePath: inspected.filePath,
      part: part, target: sanitizeTargetName(part == null ? file.name : part),
      mode: DEFAULT_MODE, modeChosen: false, include: true,
      fixes: initialFixes(inspected, part),
      counted: counts[part == null ? '' : part] || null,
      checks: checksFor(inspected, part),
      error: '', run: null
    };
  });
}

/** A file that could not be uploaded or read: shown, never imported. */
export function unreadRow(fileKey, file, message) {
  return {
    key: fileKey + '\u0000', fileKey: fileKey, fileName: file.name, size: file.size, filePath: null,
    part: null, target: sanitizeTargetName(file.name), mode: DEFAULT_MODE, modeChosen: false, include: false,
    fixes: {}, counted: null, checks: [], error: message || 'Could not read this file', run: null
  };
}

/**
 * New rows' table names made different from each other and from the rows
 * already listed: two files called data.csv go to data and data_2.
 */
export function distinctTargets(existing, added) {
  var taken = {};
  (existing || []).forEach(function(r) { taken[String(r.target)] = true; });
  return (added || []).map(function(r) {
    var name = r.target, n = 2;
    while (taken[name]) name = r.target + '_' + (n++);
    taken[name] = true;
    return name === r.target ? r : Object.assign({}, r, { target: name });
  });
}

/**
 * The check came back saying the table exists, and the mode is still the
 * default New table nobody chose: Append — add to it, the choice that can be
 * rolled back. Replace is never picked for anyone.
 */
export function modeAfterCheck(row, check) {
  if (row.modeChosen || row.mode !== DEFAULT_MODE || !check || !check.exists) return row.mode;
  return 'append';
}

/** What the row's table will do: targetProblems, or the check's own failure. */
export function problemsOf(row, entry) {
  if (!row.include || !entry) return [];
  if (entry.error) return [{ level: 'warning', message: 'Could not check the table: ' + entry.error }];
  return entry.result ? targetProblems(String(row.target).trim(), row.mode, entry.result) : [];
}

/** How a row stands before importing: { label, tone }. */
export function rowReadiness(row, problems, checking) {
  if (row.error) return { label: 'Could not read it', tone: 'bad' };
  if (!row.include) return { label: 'Left out', tone: 'neutral' };
  if (!String(row.target || '').trim()) return { label: 'Name the table', tone: 'warn' };
  if (blocksImport(problems)) return { label: 'Needs a look', tone: 'warn' };
  if (checking) return { label: 'Checking…', tone: 'info' };
  return { label: 'Ready', tone: 'good' };
}

/** Whether a row stops the Import button: included and named, with no blocking problem. */
export function rowBlocks(row, problems) {
  return row.include && !row.error && (!String(row.target || '').trim() || blocksImport(problems));
}

/** "Import 5 tables", "Import 1 table". */
export function importLabel(count) {
  return 'Import ' + count + (count === 1 ? ' table' : ' tables');
}

/** "4 files picked · 5 tables". */
export function pickedText(rows) {
  var files = {};
  (rows || []).forEach(function(r) { files[r.fileKey] = true; });
  var f = Object.keys(files).length, t = (rows || []).filter(function(r) { return !r.error; }).length;
  return f + (f === 1 ? ' file' : ' files') + ' picked · ' + t + (t === 1 ? ' table' : ' tables');
}

/** The sum of the picked files' sizes, in bytes (each file once). */
export function pickedBytes(rows) {
  var seen = {}, n = 0;
  (rows || []).forEach(function(r) { if (!seen[r.fileKey]) { seen[r.fileKey] = true; n += Number(r.size) || 0; } });
  return n;
}

/**
 * How a row stands while and after importing: { label, tone, detail }.
 *   waiting / loading / loaded / failed / stopped / not started / left out
 */
export function runState(row) {
  if (!row.include || row.error) return { label: 'Left out', tone: 'neutral', detail: '' };
  var run = row.run;
  if (run === 'loading') return { label: 'Loading', tone: 'info', detail: '' };
  if (run === 'stopped') return { label: 'Stopped', tone: 'warn', detail: '' };
  if (run === 'not started') return { label: 'Not started', tone: 'neutral', detail: '' };
  if (run && typeof run === 'object') {
    if (run.success) return { label: 'Loaded', tone: 'good', detail: run.note || '' };
    return { label: 'Failed', tone: 'bad', detail: run.error || '' };
  }
  return { label: 'Waiting', tone: 'neutral', detail: '' };
}

/** The included rows' totals once the import has ended. */
export function doneSummary(rows, ms) {
  var tried = (rows || []).filter(function(r) { return r.include && !r.error; });
  var loaded = tried.filter(function(r) { return r.run && typeof r.run === 'object' && r.run.success; });
  var failed = tried.filter(function(r) { return r.run && typeof r.run === 'object' && !r.run.success; });
  var stopped = tried.filter(function(r) { return r.run === 'stopped' || r.run === 'not started'; });
  var total = loaded.reduce(function(n, r) { return n + (Number(r.run.rows) || 0); }, 0);
  var title = loaded.length === tried.length
    ? (tried.length === 1 ? 'The table is loaded' : 'All ' + tried.length + ' tables loaded')
    : loaded.length + ' of ' + tried.length + ' tables loaded';
  var said = [total.toLocaleString('en-US') + (total === 1 ? ' row' : ' rows') + (ms != null ? ' in ' + secondsText(ms) : '') + '.'];
  if (failed.length) said.push(failed.length === 1 ? 'One failed, and says why below.' : failed.length + ' failed, and say why below.');
  if (stopped.length) said.push(stopped.length === 1 ? 'One was stopped.' : stopped.length + ' were stopped.');
  return { title: title, sub: said.join(' '), loaded: loaded.length, failed: failed.length, stopped: stopped.length, rows: total };
}

function secondsText(ms) {
  var s = Math.max(1, Math.round(ms / 1000));
  return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0') + ' s';
}

/**
 * READ the picked files one after another: upload each, then inspect it.
 * React-free. `deps`: { upload(file, onPercent) → { filePath }, inspect(filePath, file) → inspected }.
 * `on`: { file(fileKey, file, { percent? }), rows(fileKey, rows) } — told as each file goes.
 * Resolves to every row; a file that failed is an unreadRow, the rest carry on.
 */
export async function readFiles(picked, deps, on) {
  var out = [];
  for (var i = 0; i < picked.length; i++) {
    var item = picked[i];
    var rows;
    try {
      if (on && on.file) on.file(item.key, item.file, { percent: 0 });
      var sent = await deps.upload(item.file, function(p) { if (on && on.file) on.file(item.key, item.file, { percent: p }); });
      var inspected = await deps.inspect(sent.filePath, item.file);
      rows = rowsOfFile(item.key, item.file, Object.assign({ filePath: sent.filePath, originalName: item.file.name }, inspected));
    } catch (err) {
      rows = [unreadRow(item.key, item.file, err && err.message)];
    }
    if (on && on.rows) on.rows(item.key, rows);
    out = out.concat(rows);
  }
  return out;
}

/**
 * IMPORT the included rows, one FILE after another (a file's sheets go in its
 * one import, as one file's do). React-free.
 * `deps.commit(filePath, mappings, { originalName })` → { results } (the
 * screen's onCommit; it throws when the run fails or is stopped).
 * `on`: { loading(fileKey), ended(fileKey, results | null, error | null), still(row) → false when it was left out meanwhile };
 * `stopped()` → true once the person stopped the rest: what has not started is left.
 */
export async function importRows(rows, deps, on, stopped) {
  var order = [];
  var byFile = {};
  rows.forEach(function(r) {
    if (!r.include || r.error) return;
    if (!byFile[r.fileKey]) { byFile[r.fileKey] = []; order.push(r.fileKey); }
    byFile[r.fileKey].push(r);
  });
  for (var i = 0; i < order.length; i++) {
    var fileKey = order[i];
    if (stopped && stopped()) { if (on && on.ended) on.ended(fileKey, null, 'not started'); continue; }
    // Left out while it waited (✕ on a waiting row): those rows are not imported.
    var mine = byFile[fileKey].filter(function(r) { return !(on && on.still) || on.still(r); });
    if (!mine.length) continue;
    if (on && on.loading) on.loading(fileKey);
    try {
      var payload = mine.map(function(r) { return { part: r.part, target: String(r.target).trim(), mode: r.mode, fixes: r.fixes || {} }; });
      var res = await deps.commit(mine[0].filePath, payload, { originalName: mine[0].fileName });
      if (on && on.ended) on.ended(fileKey, (res && res.results) || res || [], null);
    } catch (err) {
      var message = (err && err.message) || 'The import failed';
      if (on && on.ended) on.ended(fileKey, null, /stopped/i.test(message) ? 'stopped' : message);
    }
  }
}

/**
 * A file's import ended: each of its rows takes its own result, matched by
 * sheet (null for a whole file). `error`: 'stopped', 'not started' or the
 * failure's words, for every row of the file.
 */
export function withResults(rows, fileKey, results, error) {
  return rows.map(function(r) {
    if (r.fileKey !== fileKey || !r.include || r.error) return r;
    if (error === 'stopped' || error === 'not started') return Object.assign({}, r, { run: error });
    if (error) return Object.assign({}, r, { run: { success: false, error: error } });
    var mine = (results || []).filter(function(x) { return (x.part == null ? null : x.part) === r.part; })[0];
    return Object.assign({}, r, { run: mine || { success: false, error: 'The import said nothing about this table' } });
  });
}
