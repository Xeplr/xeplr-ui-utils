import { kindOf, literal, entriesOf, summaryOf } from '../jsonViewer.js';
import './jsonViewer.css';

/**
 * JsonViewer — design. The value written as JSON, indented; ▸/▾ folds an
 * object or list; a key copies its path (title shows what it copies).
 * Props from useJsonViewerController: value, root, folded(path), toggle(path),
 * copy(path), copied, textOf(path).
 */
export default function JsonViewerSample(props) {
  return (
    <div className="xeplr-json" role="tree">
      <Node {...props} v={props.value} path={props.root || []} name={null} last />
    </div>
  );
}

function Node(props) {
  var v = props.v, path = props.path, name = props.name;
  var kind = kindOf(v);
  var comma = props.last ? '' : ',';
  var keyEl = name === null ? null : typeof name === 'number'
    ? <KeyButton {...props} label={String(name)} isIndex />
    : <KeyButton {...props} label={JSON.stringify(name)} />;
  if (kind !== 'object' && kind !== 'array') {
    return <div className="xeplr-json-line">{keyEl}{keyEl && <span className="xeplr-json-colon">: </span>}<span className={'xeplr-json-' + kind}>{literal(v)}</span>{comma}</div>;
  }
  var open = kind === 'array' ? '[' : '{';
  var close = kind === 'array' ? ']' : '}';
  var list = entriesOf(v);
  var empty = !list.entries.length;
  var folded = !empty && props.folded(path);
  var fold = empty ? <span className="xeplr-json-fold is-none" /> : (
    <button type="button" className="xeplr-json-fold" aria-expanded={!folded} aria-label={folded ? 'Open' : 'Fold'} onClick={function() { props.toggle(path); }}>{folded ? '▸' : '▾'}</button>
  );
  if (empty || folded) {
    return <div className="xeplr-json-line">{fold}{keyEl}{keyEl && <span className="xeplr-json-colon">: </span>}<span className="xeplr-json-punct">{empty ? open + close : ''}</span>{folded && <button type="button" className="xeplr-json-summary" onClick={function() { props.toggle(path); }}>{summaryOf(v)}</button>}{comma}</div>;
  }
  return (
    <div className="xeplr-json-node" role="treeitem" aria-expanded="true">
      <div className="xeplr-json-line">{fold}{keyEl}{keyEl && <span className="xeplr-json-colon">: </span>}<span className="xeplr-json-punct">{open}</span></div>
      <div className="xeplr-json-children">
        {list.entries.map(function(e, i) {
          return <Node key={String(e[0])} {...props} v={e[1]} path={path.concat([e[0]])} name={e[0]} last={i === list.entries.length - 1 && !list.more} />;
        })}
        {list.more > 0 && <div className="xeplr-json-line xeplr-json-more">… {list.more} more</div>}
      </div>
      <div className="xeplr-json-line"><span className="xeplr-json-fold is-none" /><span className="xeplr-json-punct">{close}</span>{comma}</div>
    </div>
  );
}

function KeyButton(props) {
  var text = props.textOf(props.path);
  var done = props.copied === text;
  return (
    <button type="button" className={'xeplr-json-key' + (props.isIndex ? ' is-index' : '') + (done ? ' is-copied' : '')} title={'Copy ' + text} onClick={function() { props.copy(props.path); }}>
      {props.label}
    </button>
  );
}
