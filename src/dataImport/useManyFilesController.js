import { useEffect, useRef, useState } from 'react';
import {
  readFiles, importRows, withResults, distinctTargets, modeAfterCheck, problemsOf, rowReadiness, rowBlocks,
  importLabel, pickedText, pickedBytes, runState, doneSummary
} from './manyFiles.js';
import { IMPORT_MODES } from './dataImport.js';

/**
 * MANY FILES, A TABLE EACH — controller. Several files picked at once, each
 * (or each sheet) into its own table, imported one file after another. It
 * takes the same four calls as one file's import (useImportsController's
 * importProps) plus the screen's stop; the logic is manyFiles.js. No design
 * ships: the app draws it (BI's Upload page).
 *
 * @param {object} options
 * @param {(file, onPercent) => Promise<{filePath}>} options.onUpload
 * @param {(filePath, file) => Promise<object>} options.onInspect
 * @param {(filePath, {part, target}) => Promise<object>} [options.onCheckTarget]
 * @param {(filePath, mappings, meta) => Promise<{results}>} options.onCommit
 * @param {() => void} [options.onStop] - stops the import running now (the screen's stop)
 *
 * phase: 'empty' → 'reading' → 'ready' → 'importing' → 'done'
 */
export function useManyFilesController(options = {}) {
  var [rows, setRows] = useState([]);
  var [phase, setPhase] = useState('empty');
  // The file being read now: { name, index, total, percent }.
  var [reading, setReading] = useState(null);
  // The row whose checks are shown in full (Review).
  var [open, setOpen] = useState(null);
  var [times, setTimes] = useState({ startedAt: null, endedAt: null });
  var files = useRef({});
  // The rows as they are now, for a run already going (a row left out while it waits).
  var current = useRef([]);
  current.current = rows;
  var counter = useRef(0);
  var stopped = useRef(false);
  var mounted = useRef(true);
  useEffect(function() { mounted.current = true; return function() { mounted.current = false; }; }, []);

  // The table checks, by row + table name, kept with the onCheckTarget that answered (as one file's are).
  var onCheckTarget = options.onCheckTarget;
  var [checkStore, setCheckStore] = useState({ by: null, map: {} });
  var checks = checkStore.by === onCheckTarget ? checkStore.map : {};
  function setChecks(update) {
    setCheckStore(function(prev) { return { by: onCheckTarget, map: update(prev.by === onCheckTarget ? prev.map : {}) }; });
  }

  function patchRow(key, patch) {
    setRows(function(prev) { return prev.map(function(r) { return r.key === key ? Object.assign({}, r, patch) : r; }); });
  }

  /** Add picked files: read one after another, each file's rows listed as it is read. */
  async function pick(fileList) {
    var picked = Array.prototype.slice.call(fileList || []).map(function(file) {
      counter.current += 1;
      var key = 'f' + counter.current;
      files.current[key] = file;
      return { key: key, file: file };
    });
    if (!picked.length) return;
    setPhase('reading');
    var done = 0;
    await readFiles(picked, { upload: options.onUpload, inspect: options.onInspect }, {
      file: function(key, file, info) {
        if (mounted.current) setReading({ name: file.name, index: done + 1, total: picked.length, percent: info.percent });
      },
      rows: function(key, added) {
        done += 1;
        if (mounted.current) setRows(function(prev) { return prev.concat(distinctTargets(prev, added)); });
      }
    });
    if (!mounted.current) return;
    setReading(null);
    setPhase('ready');
  }

  // ASKED AS THE PERSON TYPES, once they pause: each included row's table.
  var checkKey = rows.map(function(r) { return r.include && !r.error ? keyOf(r) : ''; }).join('\u0001');
  useEffect(function() {
    if (!onCheckTarget || phase !== 'ready') return undefined;
    var wanted = rows.filter(function(r) { return r.include && !r.error && String(r.target || '').trim() && !checks[keyOf(r)]; });
    if (!wanted.length) return undefined;
    var timer = setTimeout(function() {
      wanted.forEach(function(r) {
        var key = keyOf(r);
        setChecks(function(prev) { return Object.assign({}, prev, { [key]: { loading: true } }); });
        Promise.resolve(onCheckTarget(r.filePath, { part: r.part, target: String(r.target).trim() })).then(function(result) {
          setChecks(function(prev) { return Object.assign({}, prev, { [key]: { result: result || null } }); });
          // The table exists and nobody chose a mode yet: Append (modeAfterCheck).
          setRows(function(prev) {
            return prev.map(function(x) { return x.key === r.key && keyOf(x) === key ? Object.assign({}, x, { mode: modeAfterCheck(x, result) }) : x; });
          });
        }, function(err) {
          setChecks(function(prev) { return Object.assign({}, prev, { [key]: { error: err.message || 'Could not check the table' } }); });
        });
      });
    }, 400);
    return function() { clearTimeout(timer); };
  }, [checkKey, phase, onCheckTarget]); // eslint-disable-line react-hooks/exhaustive-deps

  var problems = {};
  var checking = false;
  rows.forEach(function(r) {
    var entry = checks[keyOf(r)];
    problems[r.key] = problemsOf(r, entry);
    if (r.include && !r.error && entry && entry.loading) checking = true;
  });
  var included = rows.filter(function(r) { return r.include && !r.error; });
  var needLook = rows.filter(function(r) { return rowBlocks(r, problems[r.key]); }).length;

  async function run(list) {
    stopped.current = false;
    setPhase('importing');
    setTimes({ startedAt: Date.now(), endedAt: null });
    setRows(function(prev) { return prev.map(function(r) { return list.indexOf(r.key) !== -1 ? Object.assign({}, r, { run: null }) : r; }); });
    var chosen = rows.filter(function(r) { return list.indexOf(r.key) !== -1; });
    await importRows(chosen, { commit: options.onCommit }, {
      still: function(row) { var now = current.current.filter(function(r) { return r.key === row.key; })[0]; return Boolean(now && now.include); },
      loading: function(fileKey) {
        if (mounted.current) setRows(function(prev) { return prev.map(function(r) { return r.fileKey === fileKey && list.indexOf(r.key) !== -1 ? Object.assign({}, r, { run: 'loading' }) : r; }); });
      },
      ended: function(fileKey, results, error) {
        if (!mounted.current) return;
        setRows(function(prev) {
          var mine = prev.filter(function(r) { return list.indexOf(r.key) !== -1; });
          var updated = withResults(mine, fileKey, results, error);
          return prev.map(function(r) { return updated.filter(function(u) { return u.key === r.key; })[0] || r; });
        });
      }
    }, function() { return stopped.current; });
    if (!mounted.current) return;
    setTimes(function(t) { return { startedAt: t.startedAt, endedAt: Date.now() }; });
    setPhase('done');
  }

  /** Import every included row, one file after another. */
  function importAll() {
    if (phase !== 'ready' || !included.length || needLook || checking) return Promise.resolve();
    return run(included.map(function(r) { return r.key; }));
  }

  /** The rows that failed, sent again: each file uploaded again (the server removes it after an import), then imported. */
  async function retryFailed() {
    var failed = rows.filter(function(r) { return r.run && typeof r.run === 'object' && !r.run.success; });
    if (!failed.length) return;
    var fileKeys = failed.map(function(r) { return r.fileKey; }).filter(function(k, i, a) { return a.indexOf(k) === i; });
    for (var i = 0; i < fileKeys.length; i++) {
      var sent = await options.onUpload(files.current[fileKeys[i]], function() {});
      setRows(function(prev) { return prev.map(function(r) { return r.fileKey === fileKeys[i] ? Object.assign({}, r, { filePath: sent.filePath }) : r; }); });
      failed = failed.map(function(r) { return r.fileKey === fileKeys[i] ? Object.assign({}, r, { filePath: sent.filePath }) : r; });
    }
    stopped.current = false;
    setPhase('importing');
    setTimes({ startedAt: Date.now(), endedAt: null });
    var keys = failed.map(function(r) { return r.key; });
    setRows(function(prev) { return prev.map(function(r) { return keys.indexOf(r.key) !== -1 ? Object.assign({}, r, { run: null }) : r; }); });
    await importRows(failed, { commit: options.onCommit }, {
      still: function(row) { var now = current.current.filter(function(r) { return r.key === row.key; })[0]; return Boolean(now && now.include); },
      loading: function(fileKey) { setRows(function(prev) { return prev.map(function(r) { return r.fileKey === fileKey && keys.indexOf(r.key) !== -1 ? Object.assign({}, r, { run: 'loading' }) : r; }); }); },
      ended: function(fileKey, results, error) {
        setRows(function(prev) {
          var updated = withResults(prev.filter(function(r) { return keys.indexOf(r.key) !== -1; }), fileKey, results, error);
          return prev.map(function(r) { return updated.filter(function(u) { return u.key === r.key; })[0] || r; });
        });
      }
    }, function() { return stopped.current; });
    if (!mounted.current) return;
    setTimes(function(t) { return { startedAt: t.startedAt, endedAt: Date.now() }; });
    setPhase('done');
  }

  /** Stop the import running now, and start no more. */
  function stopRest() {
    stopped.current = true;
    if (options.onStop) options.onStop();
  }

  /** Stop only the one loading (the rest carry on). */
  function stopCurrent() {
    if (options.onStop) options.onStop();
  }

  function reset() {
    files.current = {};
    stopped.current = false;
    setRows([]);
    setOpen(null);
    setReading(null);
    setCheckStore({ by: null, map: {} });
    setTimes({ startedAt: null, endedAt: null });
    setPhase('empty');
  }

  var shown = rows.map(function(r) {
    return Object.assign({}, r, {
      problems: problems[r.key],
      readiness: rowReadiness(r, problems[r.key], r.include && checks[keyOf(r)] && checks[keyOf(r)].loading),
      state: runState(r),
      open: open === r.key
    });
  });

  return {
    active: phase !== 'empty',
    phase: phase,
    rows: shown,
    reading: reading,
    modes: IMPORT_MODES,
    checking: checking,
    needLook: needLook,
    included: included.length,
    picked: pickedText(rows),
    bytes: pickedBytes(rows),
    importLabel: importLabel(included.length),
    canImport: phase === 'ready' && included.length > 0 && !needLook && !checking,
    summary: phase === 'done' ? doneSummary(rows, times.endedAt - times.startedAt) : null,
    hasFailed: rows.some(function(r) { return r.run && typeof r.run === 'object' && !r.run.success; }),
    pick: pick,
    setTarget: function(key, target) { patchRow(key, { target: target }); },
    setMode: function(key, mode) { patchRow(key, { mode: mode, modeChosen: true }); },
    setFix: function(key, fixKey, on) {
      setRows(function(prev) { return prev.map(function(r) { return r.key === key ? Object.assign({}, r, { fixes: Object.assign({}, r.fixes, { [fixKey]: on }) }) : r; }); });
    },
    leaveOut: function(key) { patchRow(key, { include: false }); },
    putBack: function(key) { patchRow(key, { include: true }); },
    review: function(key) { setOpen(function(cur) { return cur === key ? null : key; }); },
    importAll: importAll,
    stopRest: stopRest,
    stopCurrent: stopCurrent,
    retryFailed: retryFailed,
    reset: reset
  };
}

function keyOf(r) { return r.key + '\u0001' + String(r.target || '').trim(); }
