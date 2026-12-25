import { useCallback, useEffect, useMemo, useState } from 'react';
import { createImportsApi, keepFolderProblem, keptSummary } from './importsApi.js';

/**
 * KEEP THE FILES — controller (no JSX). Files kept as they are in a folder of
 * the company's own area, loaded into nothing (@xeplr/imports POST /keep):
 * the folders there are, the one chosen (or a new name), a comment, the
 * files picked, the upload's progress, and what was kept.
 *
 * @param {object} props  { basePath ('/imports'), onKept(result) }
 * @returns {{ folders, folder, setFolder, comment, setComment, files, pickFiles, clearFiles,
 *             problem, sending, percent, result, summary, error, send, reset, reloadFolders }}
 */
export function useKeepFilesController(props = {}) {
  var api = useMemo(function() { return createImportsApi(props.basePath); }, [props.basePath]);
  var onKept = props.onKept;
  var [folders, setFolders] = useState([]);
  var [folder, setFolder] = useState('');
  var [comment, setComment] = useState('');
  var [files, setFiles] = useState([]);
  var [sending, setSending] = useState(false);
  var [percent, setPercent] = useState(0);
  var [result, setResult] = useState(null);
  var [error, setError] = useState('');

  var reloadFolders = useCallback(function() {
    return api.folders().then(function(list) {
      setFolders(list);
      return list;
    }, function(err) { setError(err.message); return []; });
  }, [api]);
  useEffect(function() { reloadFolders(); }, [reloadFolders]);

  var pickFiles = useCallback(function(list) {
    setFiles(Array.from(list || []));
    setResult(null);
    setError('');
  }, []);
  var clearFiles = useCallback(function() { setFiles([]); }, []);

  var problem = keepFolderProblem(folder) || (files.length ? null : 'Choose the files to keep.');

  var send = useCallback(function() {
    if (problem || sending) return Promise.resolve(null);
    setSending(true);
    setPercent(0);
    setError('');
    return api.keep(files, { folder: folder, comment: comment }, function(p) { setPercent(p); }).then(function(out) {
      setResult(out);
      setFiles([]);
      reloadFolders();
      if (onKept) onKept(out);
      return out;
    }, function(err) {
      setError(err.message);
      return null;
    }).finally(function() { setSending(false); });
  }, [api, files, folder, comment, problem, sending, reloadFolders, onKept]);

  var reset = useCallback(function() { setResult(null); setFiles([]); setError(''); setPercent(0); }, []);

  return {
    folders: folders, folder: folder, setFolder: setFolder, comment: comment, setComment: setComment,
    files: files, pickFiles: pickFiles, clearFiles: clearFiles,
    problem: problem, sending: sending, percent: percent, result: result, summary: keptSummary(result), error: error,
    send: send, reset: reset, reloadFolders: reloadFolders
  };
}
