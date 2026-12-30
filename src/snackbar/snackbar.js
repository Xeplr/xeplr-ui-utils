var _container = null;
// The toasts on screen now: { key, el, count }. A message already showing is
// not shown again (repeatOf): it counts up (×3) and stays for the full time
// again — a request failing in a loop once stacked a column of identical toasts.
var _showing = [];

// var(--xeplr-*, fallback) — picks up @xeplr/ui-account's theme tokens
// (light/dark) when that stylesheet is loaded, falls back to these original
// colors otherwise.
var DESIGNS = {
  success: { bg: 'var(--xeplr-success, #059669)', color: 'var(--xeplr-accent-text, #fff)' },
  error: { bg: 'var(--xeplr-danger, #dc2626)', color: 'var(--xeplr-accent-text, #fff)' },
  default: { bg: 'var(--xeplr-accent, #2563eb)', color: 'var(--xeplr-accent-text, #fff)' }
};

var DEFAULT_DURATION = 3000;

function _ensureContainer() {
  if (_container) return _container;

  _container = document.createElement('div');
  _container.id = 'xeplr-snackbar-container';
  _container.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:99999;display:flex;flex-direction:column-reverse;gap:8px;pointer-events:none;';
  document.body.appendChild(_container);
  return _container;
}

/** The key two toasts are "the same" by: same look, same words. */
export function toastKey(message, design) {
  return (design || 'default') + '\n' + String(message);
}

/** The toast on screen with this key, or null. Dismissed ones do not count. */
export function repeatOf(showing, key) {
  for (var i = 0; i < showing.length; i++) {
    if (showing[i].key === key && !showing[i].dismissed) return showing[i];
  }
  return null;
}

/** What a toast reads: the message, then ×N once it has come again. */
export function toastText(message, count) {
  return count > 1 ? String(message) + ' \u00d7' + count : String(message);
}

function _createEl(message, design, duration) {
  var colors = DESIGNS[design] || DESIGNS.default;

  var el = document.createElement('div');
  el.style.cssText = 'padding:12px 20px;border-radius:6px;font:14px/1.4 system-ui,sans-serif;max-width:380px;word-break:break-word;pointer-events:auto;opacity:0;transform:translateY(8px);transition:opacity 0.2s,transform 0.2s;cursor:pointer;'
    + 'background:' + colors.bg + ';color:' + colors.color + ';';
  el.textContent = message;

  el.onclick = function() { _dismiss(el); };

  // Animate in
  requestAnimationFrame(function() {
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
  });

  // Auto dismiss
  el._timeout = setTimeout(function() { _dismiss(el); }, duration);

  return el;
}

function _dismiss(el) {
  if (el._dismissed) return;
  el._dismissed = true;
  _showing = _showing.filter(function(t) { if (t.el === el) t.dismissed = true; return t.el !== el; });
  clearTimeout(el._timeout);
  el.style.opacity = '0';
  el.style.transform = 'translateY(8px)';
  setTimeout(function() {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 200);
}

/**
 * Show a snackbar notification.
 *
 * @param {string} message - Text to display
 * @param {object} [options]
 * @param {string} [options.design='default'] - 'success' | 'error' | 'default'
 * @param {number} [options.duration=3000] - Auto-dismiss in ms
 */
export function raiseSnackbar(message, options) {
  options = options || {};
  var design = options.design || 'default';
  var duration = options.duration || DEFAULT_DURATION;

  var key = toastKey(message, design);
  var same = repeatOf(_showing, key);
  if (same) {
    same.count += 1;
    same.el.textContent = toastText(message, same.count);
    clearTimeout(same.el._timeout);
    same.el._timeout = setTimeout(function() { _dismiss(same.el); }, duration);
    return;
  }

  var container = _ensureContainer();
  var el = _createEl(message, design, duration);
  _showing.push({ key: key, el: el, count: 1 });
  container.appendChild(el);
}
