import { useState } from 'react';
import { isFolded, toggleFold, pathText, OPEN_DEPTH } from './jsonViewer.js';

/**
 * JsonViewer — controller. What is folded, and what was last copied. No JSX.
 *
 * @param {object}   props
 * @param {*}        props.value         - what to show
 * @param {Array}    [props.root]        - the path of `value` itself (default [])
 * @param {Function} [props.copyText]    - (path) => the text a key copies; default `a.b[0].c`
 * @param {Function} [props.onCopy]      - (text, path) => void, after copying
 * @param {number}   [props.openDepth]   - default OPEN_DEPTH: deeper starts folded
 */
export function useJsonViewerController(props) {
  var [toggled, setToggled] = useState({});
  var [copied, setCopied] = useState(null);
  var root = props.root || [];
  var depth = props.openDepth === undefined ? OPEN_DEPTH : props.openDepth;
  var copyText = props.copyText || pathText;

  function copy(path) {
    var text = copyText(path);
    var done = function() { setCopied(text); if (props.onCopy) props.onCopy(text, path); };
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else done();
  }

  return {
    value: props.value,
    root: root,
    copied: copied,
    textOf: copyText,
    folded: function(path) { return isFolded(path.slice(root.length), toggled, depth); },
    toggle: function(path) { setToggled(function(t) { return toggleFold(t, path.slice(root.length)); }); },
    copy: copy
  };
}
