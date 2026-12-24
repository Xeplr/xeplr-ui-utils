// JSON VIEWER — model (pure, no React).
//
// A value shown the way JSON is written — braces, brackets, quoted text,
// indented — not as a table. Objects and lists fold open and shut; a key is
// clickable to copy the path to it, so a value can be pasted where it is wanted
// without typing it from memory.

/** How many items of one list, or keys of one object, are shown before "… N more". */
export var MAX_ITEMS = 100;
/** Folded from this depth down, unless opened. */
export var OPEN_DEPTH = 3;

/** 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null' */
export function kindOf(v) {
  if (v === null || v === undefined) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v === 'object' ? 'object' : typeof v === 'string' ? 'string' : typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'string';
}

/** A primitive as JSON writes it: "text", 12, true, null. */
export function literal(v) {
  var k = kindOf(v);
  if (k === 'null') return 'null';
  if (k === 'string') return JSON.stringify(String(v));
  return String(v);
}

/** The children of an object or list: { entries: [[key, value]], more }. */
export function entriesOf(v, max) {
  var limit = max || MAX_ITEMS;
  var k = kindOf(v);
  if (k !== 'object' && k !== 'array') return { entries: [], more: 0 };
  var all = k === 'array' ? v.map(function(x, i) { return [i, x]; }) : Object.keys(v).map(function(key) { return [key, v[key]]; });
  return { entries: all.slice(0, limit), more: Math.max(0, all.length - limit) };
}

/** What a folded object or list says: {3 keys} / [12 items]. */
export function summaryOf(v) {
  var k = kindOf(v);
  if (k === 'array') return '[' + v.length + (v.length === 1 ? ' item]' : ' items]');
  if (k === 'object') { var n = Object.keys(v).length; return '{' + n + (n === 1 ? ' key}' : ' keys}'); }
  return literal(v);
}

/** A path as one key, for remembering what is folded. */
export function pathKey(path) { return JSON.stringify(path || []); }

/** The path written the usual way: a.b[0].c */
export function pathText(path) {
  return (path || []).reduce(function(s, p) {
    return typeof p === 'number' ? s + '[' + p + ']' : (s ? s + '.' : '') + p;
  }, '');
}

/** Folded unless opened (`opened`) or shut (`shut`) by hand: deep ones start folded. */
export function isFolded(path, toggled, openDepth) {
  var key = pathKey(path);
  var deep = (path || []).length >= (openDepth === undefined ? OPEN_DEPTH : openDepth);
  var flipped = Boolean(toggled && toggled[key]);
  return deep ? !flipped : flipped;
}

/** Fold or unfold one: returns a new record of what was flipped by hand. */
export function toggleFold(toggled, path) {
  var key = pathKey(path);
  var next = Object.assign({}, toggled || {});
  if (next[key]) delete next[key]; else next[key] = true;
  return next;
}
