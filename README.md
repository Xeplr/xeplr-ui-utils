# @xeplr/ui-utils

**The small shared UI pieces the xeplr apps and packages use.** It has form controls (dropdown, text, number, date, date range, from/to range), file upload and data import, import history, a searchable tile grid, and a progress notifier driven by server events. It also has imperative helpers that need no mount point (`raiseSnackbar`, `raiseConfirm`, `raiseChoice`), the default design theme that `@xeplr/ui-charts` and `@xeplr/ui-table` resolve against, and static country and state lists. Every control is split into a pure **model**, a **controller** hook and a replaceable **design**. A ready-made `*Page` component joins the three together.

(The package name on npm is `@xeplr/ui-utils`. The GitHub repo and folder are named `xeplr-ui-utils`.)

## Install

```sh
npm i @xeplr/ui-utils @xeplr/ui-table @tanstack/react-table
```

Peer dependencies: `react ^18 || ^19` and [`@xeplr/ui-table`](https://www.npmjs.com/package/@xeplr/ui-table), whose own peer is `@tanstack/react-table ^8`. `ImportHistoryPage` draws its table with `XeplrTable`. `src/index.js` imports that design statically, so importing anything from `@xeplr/ui-utils` requires `@xeplr/ui-table` to be installed.

The package ships its source (`main: src/index.js`), so your bundler must handle:

- **JSX** from `node_modules`;
- **CSS imports**, because each design imports its own stylesheet (for example `dropdown.css`), so you never import CSS yourself;
- **JSON imports** (`countries.json`, `states.json`, `default.theme.json`).

Vite does all three.

## Quick start

From `xeplr-bi`'s company picker:

```jsx
import { useState } from 'react'
import { DropdownPage, raiseSnackbar } from '@xeplr/ui-utils'

export default function SelectCompany() {
  const [company, setCompany] = useState(null)
  return (
    <DropdownPage
      fetchData={listCompanies}                     // () => Promise<[{ id, name }]>
      onCreate={createCompany}                      // (name) => Promise<created item or its id>
      keys={['id', 'name']}
      value={company ? company.id : null}
      onChange={(id, items) => {
        setCompany(items[0] || null)
        if (items[0]) raiseSnackbar('Switched to ' + items[0].name, { design: 'success' })
      }}
      placeholder="Select company"
      createLabel="Add company"
    />
  )
}
```

## Three ways to use it

1. **Ready-made.** `DropdownPage`, `DateRangePage`, `RangeFieldPage`, `DateFieldPage`, `NumberFieldPage`, `TextFieldPage`, `FileUploadPage`, `DataImportPage`, `ImportHistoryPage`, `GridDisplayerPage`, and also `ProgressNotifier`. Each page is `controller(props)` → `<Sample {...controller} />`, wrapped in a `<div>` that checks the design against its rules.
2. **Your own design.** Call `use*Controller(props)` and draw the returned state and handlers however you like. To keep the development-time check, put `useDesignValidator(name, *_RULES)`'s ref on your wrapper (see [Design rules](#design-rules)).

   ```jsx
   import { useDropdownController, useDesignValidator, DROPDOWN_RULES } from '@xeplr/ui-utils'

   function CompanyPicker(props) {
     const c = useDropdownController(props)
     const ref = useDesignValidator('CompanyPicker', DROPDOWN_RULES)
     return (
       <div ref={ref}>
         <div ref={c.rootRef} className="xeplr-dropdown">
           <button role="combobox" onClick={c.toggle}>{c.selectedItems[0]?.name || c.placeholder}</button>
           {/* always mounted: the rules are checked once, at mount, while the panel is closed */}
           <ul role="listbox" hidden={!c.isOpen}>
             {c.filteredItems.map((it) => (
               <li key={it.id} onClick={() => c.selectItem(it.id)}>{it.name}</li>
             ))}
           </ul>
         </div>
       </div>
     )
   }
   ```

3. **Model only.** The model files import neither React nor the DOM: `dateRange.js`, `rangeField.js`, `textField.js`, `numberField.js`, `dateField.js`, `dropdown.js`, `gridDisplayer.js`, `dataImport.js` (with `IMPORT_MODES`, `DEFAULT_MODE`, `targetProblems`, `blocksImport`, `canRollback`, `rollbackWarning`, `rollbackDoneText`, `modeLabel`), `droppedRows.js`, `imports/importsApi.js` (fetch only), and `theme/index.js`. They are exported from the root (for a bundler). In plain Node, import the file directly, because the root index pulls in JSX, CSS and JSON. The tests do this:

   ```js
   import { resolveDateValue } from '@xeplr/ui-utils/src/dateRange/dateRange.js'
   resolveDateValue({ kind: 'quick', preset: 'last_month' }, new Date(2026, 6, 29))
   // → { from: '2026-06-01', to: '2026-06-30' }
   ```

   `theme/index.js` imports its JSON with `with { type: 'json' }`, which needs a Node version that supports import attributes. CI uses Node 24.

## Exports

### Pages and components

| export | props | what it is |
|---|---|---|
| `DropdownPage` | [see below](#dropdownpage) | Single or multi select over static or fetched items, with search and optional create |
| `DateRangePage` | [see below](#daterangepage) | Quick preset / Range / Single tabs, all resolving to `{ from, to }` |
| `RangeFieldPage` | [see below](#rangefieldpage) | A From and a To date input drawn as one field, each bounded by the other |
| `DateFieldPage` | [see below](#datefieldpage) | Date, datetime, or date of birth with the age computed |
| `NumberFieldPage` | [see below](#numberfieldpage) | Float, currency or units input with an affix picker |
| `TextFieldPage` | [see below](#textfieldpage) | Text, multiline, search or password input, themed by `--xeplr-input-text-*` |
| `FileUploadPage` | [see below](#fileuploadpage) | Drag-and-drop upload with type and size checks and a progress bar |
| `ImportsPage` | [see below](#importspage) | The whole import screen against `@xeplr/imports`: database picker, import, progress, history |
| `DataImportPage` | [see below](#dataimportpage) | Upload a file, map its parts to targets, commit |
| `ImportHistoryPage` | [see below](#importhistorypage) | Past imports in a `XeplrTable`, with Rollback and Delete |
| `DroppedRowsPage` | [see below](#dropped-rows) | The rows an import's database refused, in a dialog: row, reason, Copy, Download. Built into the two pages above |
| `GridDisplayerPage` | [see below](#griddisplayerpage) | Searchable, sortable grid of tiles you render |
| `ColorPickerPage` | [see below](#colorpickerpage) | Swatches, no colour, a custom colour, opacity and a live preview, as one CSS colour |
| `JsonViewerPage` | [see below](#jsonviewerpage) | A value written as JSON, folding, a key copies its path |
| `ExpandersPage` | [see below](#panel-panelsection-panelfield-expanderspage) | Titled parts of a panel, one open at a time |
| `SettingsTreePage` | [see below](#panel-panelsection-panelfield-expanderspage) | Nested groups of settings: cards, branches on a rail, one open per level |
| `PanelSection`, `PanelField` | [see below](#panel-panelsection-panelfield-expanderspage) | A section card with an icon; a row with the label left and help under the control |
| `ProgressNotifier` | [see below](#progressnotifier) | Indeterminate bar and a line of text for one event key |
| `FileUploadSample`, `ImportsSample`, `DataImportSample`, `ImportHistorySample`, `DroppedRowsSample`, `NumberFieldSample`, `DateFieldSample`, `DateRangeSample`, `RangeFieldSample`, `DropdownSample`, `GridDisplayerSample`, `TextFieldSample`, `ColorPickerSample`, `JsonViewerSample`, `ExpandersSample`, `SettingsTreeSample` | the matching controller's return value | The default designs, usable on their own |

### Controllers (hooks)

| hook | takes | returns |
|---|---|---|
| `useDropdownController(props)` | DropdownPage props | `mode, source, keys {id,name,extras}, searchable, canCreate, createLabel, creating, createError, createItem(name?), placeholder, disabled, items, filteredItems, selectedItems, selection, loading, error, query, isOpen, rootRef, isSelected(id), open, close, toggle, selectItem(id), removeSelection(id), clearSelection, handleSearch(e), refresh` |
| `useDateRangeController(props)` | DateRangePage props | `tab, setTab, presets, value, label, range, single, setSingle, singleParsed, suggestions, applySuggestion(text), selectPreset(key), setRangeFrom, setRangeTo (edit the draft), applyRange(), rangeProblem, rangeDirty, commitSingle(close), clear, allowClear, inheritedLabel` |
| `useRangeFieldController(props)` | RangeFieldPage props | `fromLabel, toLabel, from, to`. `from` and `to` are each a `useDateFieldController` result. |
| `useDateFieldController(props)` | DateFieldPage props | `type, inputType, raw, age, error, placeholder, disabled, min, max, handleChange` |
| `useNumberFieldController(props)` | NumberFieldPage props | `type, raw, numeric, error, placeholder, disabled, decimals, formatDisplay, affix {list, selected, position, labelKey, valueKey} \| null, handleNumberChange, handleAffixChange, handleBlur` |
| `useTextFieldController(props)` | TextFieldPage props | `type, raw, error, remaining, placeholder, disabled, required, maxLength, rows, label, help, handleChange, handleBlur, handleKeyDown, handleClear` |
| `useFileUploadController(options)` | FileUploadPage props | `files, uploading, progress, error, result, dragOver, inputRef, handleChange, handleDragOver, handleDragLeave, handleDrop, handleUpload, openFilePicker, removeFile(i), clear, allowedTypes, maxSize, maxFiles` |
| `useKeepFilesController(props)` | `{ basePath, onKept }` | Keep the files: `folders, folder, setFolder, comment, setComment, files, pickFiles, problem, send, sending, percent, result, summary, error, reset` ([see below](#keep-the-files-usekeepfilescontroller)) |
| `useImportsController(props)` | ImportsPage props | `targets, targetsError, connectionId, dbInfoId, databases, chooseConnection, chooseDatabase, importing` (`{ runId, kind: 'check' \| 'import', startedAt, progress }`), `progressText, stop, historyVersion, importProps, historyProps` |
| `useDataImportController(options)` | DataImportPage props | `file, inspecting, uploadPercent, inspected, mappings, committing, results, error, handleFileChange, updateMapping(i, patch), setFix(i, key, on), checksOf(part), modes, setMode(i, mode), problems (per mapping), checking, blocked, handleCommit, reset, accept, targetLabel` |
| `useImportHistoryController(options)` | ImportHistoryPage props | `jobs, loading, error, rollingBackId, deletingId, reload, handleRollback(job), handleDelete(job)` |
| `useDroppedRowsController(options)` | `onLoadDropped`, `onDownloadDropped` | `job, data, table {columns, rows}, summary {heading, note}, loading, error, copied, downloading, canCopy, canDownload, canView(job), open(job), close, copy, download` |
| `useGridDisplayerController(props)` | GridDisplayerPage props | `query, setQuery, sortFields, sortValue, setSortValue, displayRows, tileFormatComponent, onSelect, onAddNew` |
| `useColorPickerController(props)` | ColorPickerPage props | `label, value, hex, opacity, swatches [{color, selected}], custom, allowNone, allowOpacity, previewText, pick(hex), setOpacity(0–100), clear` |
| `useJsonViewerController(props)` | JsonViewerPage props | `value, root, folded(path), toggle(path), copy(path), copied, textOf(path)` |
| `useExpandersController(props)` | ExpandersPage props | `items` (each with `open`), `toggle(key)` |
| `useSettingsTreeController(props)` | SettingsTreePage props | `nodes` (each with `open`, `depth`, `parentKey`, `children`), `toggle(parentKey, key)` |
| `useDesignValidator(name, rules)` | page name, rule list | a ref for the design's container (reports, lets it load) |
| `useDesignCheck(rules, state)` | rule list (with `when`), the state `when` reads | `{ ref, missing }`: render an error instead of the design while `missing` is not empty |

### Model functions (no React)

| export | signature | what it does |
|---|---|---|
| `QUICK_PRESETS` | `[{ key, label }]` | 17 presets: `today`, `yesterday`, `dby`, `last_7_days`, `last_30_days`, `current_month`, `current_mtd`, `last_month`, `current_quarter`, `current_qtd`, `last_quarter`, `current_calendar_year`, `current_ytd`, `last_calendar_year`, `current_financial_year`, `current_fytd`, `last_financial_year` |
| `resolveQuickPreset` | `(preset, now, { fiscalStartMonth = 4 }?) → { from, to } \| null` | Resolves a preset against `now`. Unknown presets give `null`. |
| `parseSingleDate` | `(text) → { from, to } \| null` | Accepts `2022`, `2022-05`, `2022-05-17`, `May 2022` / `may 2022` / `Feb 2022`, and `17/5/2022` (day first) |
| `resolveDateValue` | `(selection, now?, options?) → { from, to } \| null` | Resolves a `quick` / `range` / `single` selection. `null` means no constraint. |
| `dateValueLabel` | `(selection) → string \| null` | "Last month", "2022-01-01 → 2022-03-31", "From …", "Until …" |
| `dateValueIsSet` | `(selection, now?) → boolean` | True only if the selection resolves to a range |
| `rangeProblem` | `({ from, to }) → string \| null` | Why a typed range cannot be applied yet ("Choose a From or a To date", "From is after To"), or `null` |
| `RANGE_TYPES`, `emptyRange`, `normalizeRange`, `rangeIsSet` | `['date','datetime']`, `() → {from:'',to:''}`, `(r) → {from,to}`, `(r) → boolean` | From/to helpers. A range with one side set counts as set. |
| `DATE_TYPES`, `isValidISODate`, `calculateAge`, `inputTypeFor`, `toInputValue`, `validateBounds` | `['date','datetime','age']`, `(s)`, `(dob, now?)`, `(type)`, `(value, type)`, `(value, min, max) → { valid, error? }` | Date field helpers |
| `NUMBER_TYPES`, `sanitizeNumberInput`, `toNumeric`, `formatDisplay`, `validateRange`, `resolveAffixState` | `['float','currency','units']`, `(raw)`, `(raw) → number \| null`, `(value, decimals?)`, `(value, min, max) → { valid, error? }`, `(type, options)` | Number field helpers. `sanitizeNumberInput` keeps digits, the first `.`, and a leading `-`. |
| `TEXT_TYPES`, `toValue`, `normalise`, `validate`, `remaining` | `['text','multiline','search','password']`, `(raw) → string`, `(raw, { trim, maxLength })`, `(raw, { required, requiredMessage, minLength, maxLength, pattern, patternMessage }) → string \| null`, `(raw, maxLength) → number \| null` | Text field helpers |
| `DROPDOWN_MODES`, `normalizeKeys`, `sortByKey`, `filterByQuery`, `pickSelected` | `['single','multi']`, `(keys) → { id, name, extras }`, `(items, key)`, `(items, query, searchKeys)`, `(items, ids, idKey)` | Dropdown helpers |
| `DEFAULT_SWATCHES`, `parseColor`, `formatColor`, `sameHue` | `[hex]`, `(css) → { hex, opacity } \| null`, `(hex, opacity) → css \| null`, `(a, b) → boolean` | Colour helpers. Opacity 100 writes `#RRGGBB`; anything less writes `#RRGGBBAA`. |
| `toggleOpen`, `initialOpen` | `(open, key, multiple?) → keys`, `(items, initial?, multiple?) → keys` | Which expanders are open |
| `toggleBranch`, `decorateTree` | `(open, parentKey, key) → open`, `(nodes, open) → nodes` | Which branch of a settings tree is open at each level; `open` is `{ [parentKey]: key }`, the root's parent `''` |
| `filterGridRows`, `sortGridRows` | `(rows, query, fields)`, `(rows, field, 'asc'\|'desc')` | Grid search and sort. An array field matches if any entry matches. |
| `sanitizeTargetName`, `buildInitialMappings`, `checksFor` | `(name) → string`, `({ parts?, originalName?, checks? }) → [{ part, target, include, fixes }]`, `(inspectResult, part) → checks[]` | Data import mapping |
| `configureUpload`, `uploadFile` | `({ url, headers, getHeaders, renew })`, `(files, { url, fieldName, extraData, onProgress }) → Promise` | Multipart upload over XHR. **Give `renew`** (`async () => boolean`, e.g. `@xeplr/ui-account`'s `renewSession`): on a 401 the upload renews the sign-in once and sends the file again. Without it, a token that ran out while the person sat on the page failed the upload with "token expired" while every other request renewed. |
| `signedFetch`, `renewSignIn` | `(url, init) → Response`, `() → boolean` | `fetch` with the upload headers and the same one renewal on a 401 — what the Imports page's JSON calls use |
| `attachProgressSource`, `progressSourceAttached`, `subscribeToProgress`, `describeProgress`, `describeComplete` | `(subscribe)`, `() → boolean`, `(key, handler) → unsubscribe`, `(data, noun?)`, `(data, noun?)` | The progress event source and its sentences |

### Imperative helpers, theme, data

| export | signature | what it does |
|---|---|---|
| `raiseSnackbar` | `(message, { design: 'success'\|'error'\|'default', duration = 3000 }?)` | Toast in the bottom-right corner. Click to dismiss. The same message in the same design while it is still showing is not stacked again: it counts up (`Failed to fetch ×3`) and stays for the full `duration` again. |
| `raiseConfirm` | `(message, { title, confirmLabel, cancelLabel, danger }?) → Promise<boolean>` | Yes/no modal dialog |
| `raiseChoice` | `(message, { title, choices: [{ value, label, style?, isDefault? }], dismissValue = null }) → Promise<value>` | Modal dialog with any number of answers |
| `DEFAULT_THEME` | object | `default.theme.json`: `{ name, default: 'light', font, themes: { light, dark } }`. Each variant has `chart`, `table` and `input: { text, select, number, date }`. |
| `resolveTheme` | `(overrides?) → theme` | `deepMerge(DEFAULT_THEME, overrides)` |
| `getThemeVariant` | `(name, overrides?) → { chart, table, input }` | One variant. An unknown name falls back to `default`. |
| `getChartOptions` | `(variantName, overrides?) → ChartOptions` | The variant's `chart` section plus `fontFamily` |
| `inputStyleVars` | `(control, overrides?, variantName?) → { '--xeplr-input-<control>-…': value }` | Theme values as CSS custom properties for one control |
| `deepMerge` | `(base, override)` | Immutable merge. Arrays are replaced, and `undefined` never overwrites a value. |
| `COUNTRIES` | `[{ code, name }]` | 196 countries |
| `STATES`, `STATES_IN` | `{ IN: [{ code, name }] }`, `[{ code, name }]` | 36 Indian states and union territories |
| `FILE_UPLOAD_RULES`, `IMPORTS_RULES`, `DATA_IMPORT_RULES`, `IMPORT_HISTORY_RULES`, `DROPPED_ROWS_RULES`, `NUMBER_FIELD_RULES`, `DATE_FIELD_RULES`, `DATE_RANGE_RULES`, `RANGE_FIELD_RULES`, `DROPDOWN_RULES`, `GRID_DISPLAYER_RULES`, `TEXT_FIELD_RULES`, `COLOR_PICKER_RULES`, `EXPANDERS_RULES`, `SETTINGS_TREE_RULES` | rule arrays | What each page requires of a design |

## Where you are lives in the URL: `useUrlParams`, `useUrlState`

The suite's rule: every screen state a person navigates to (an open editor or drawer, the selected record, the active tab or step, a dialog that is a place) is read from and written to the URL's query, so a refresh or a shared link lands on exactly the same screen. Transient things (hover, a half-typed form, a toast) are not.

```js
import { useUrlParams, useUrlState } from '@xeplr/ui-utils/src/url/useUrlState.js'

const [tab, setTab] = useUrlState('tab', { default: 'canvas', replace: true })   // switching: no history entry
const [drawer, setDrawer] = useUrlState('drawer')                                // opening/closing: Back closes it
const url = useUrlParams({ tab: 'canvas' })
url.set({ widget: id, drawer: null })                                              // several at once
```

- **Opening or closing** something adds a history entry; **switching** a tab or step, or typing, replaces it (`replace: true`).
- `null`, `''`, `false` and a value equal to its default are removed from the URL; `true` is written as `1`.
- **Writes start from the live address** (with `BrowserRouter`), so a write from a handler that ran after an `await`, or a second write in the same click, never puts back what an earlier write removed. Under a router that doesn't mirror the address (e.g. `MemoryRouter`), writes in one render are chained instead.
- **In memory, same rules:** with no router above, or `useUrlParams(defaults, { inUrl: false })` / `useUrlState(key, { inUrl: false })`, state lives in the component, e.g. for an editor embedded in a page whose URL and keys belong to that page.
- Imported from `src/url/useUrlState.js`, not the package root, because it needs `react-router-dom` (an optional peer) and a consumer without a router shouldn't have to install one. The pure rule is `src/url/urlState.js` (`patchSearch`, `readSearch`), tested in `test/urlState.test.js`.

## DropdownPage

| prop | type | default | meaning |
|---|---|---|---|
| `mode` | `'single' \| 'multi'` | `'single'` | Any other value throws |
| `options` | `Array` | — | Static items. Used when `fetchData` is absent. |
| `fetchData` | `() => Promise<Array>` | — | Loads items **once, on mount** (see `refresh` on the controller) |
| `keys` | `string[]` | `['id', 'name']` | `[idKey, nameKey, ...extraKeys]`. Extras are shown under the name and are searchable. |
| `value` | `id \| id[] \| null` | — | Controlled selection |
| `defaultValue` | `id \| id[]` | — | Uncontrolled initial selection |
| `onChange` | `(value, items) => void` | — | Single mode gets `id \| null`, multi mode gets `id[]`. `items` are the selected item objects. |
| `placeholder` | `string` | `'Select…'` | |
| `searchable` | `boolean` | `true` | Search box in the panel |
| `disabled` | `boolean` | `false` | |
| `onCreate` | `(name) => Promise<item \| id>` | — | Enables an "Add “typed text”" row |
| `allowCreate` | `boolean` | `true` | Set `false` to hide the create row even when `onCreate` is given |
| `createLabel` | `string` | `'Add'` | Prefix of the create row, for example `'Add company'` |

- Items are sorted by the name key, ignoring case. Search matches the name and extra keys as a substring, also ignoring case.
- The create row appears only when there is typed text and no item's name matches it exactly. After `onCreate`, fetched items are loaded again so the new row has its real server id. The new item is then selected, found by the returned object's id, a returned scalar, or failing both a name match.
- Clicking outside closes the panel. Picking in single mode closes it too. Multi mode shows chips with × buttons.
- In single mode an id of `0` is sent as `null`, because the code uses `selection[0] || null`.

## DateRangePage

```jsx
<DateRangePage value={value} onChange={setValue} onClose={close} allowClear={false} inheritedLabel="Last month" />
```

| prop | type | default | meaning |
|---|---|---|---|
| `value` | `{ kind: 'quick', preset } \| { kind: 'range', from, to } \| { kind: 'single', value } \| null` | `null` | The selection |
| `onChange` | `(selection \| null) => void` | no-op | |
| `onClose` | `() => void` | — | Called after a choice that ends the interaction: a preset, a suggestion, Apply (or Enter) in Range or Single, or Clear |
| `presets` | `[{ key, label }]` | `QUICK_PRESETS` | The Quick list. Only keys that `resolveQuickPreset` knows will resolve. |
| `allowClear` | `boolean` | `true` | `false` removes the Clear button, and `clear()` refuses too |
| `withTime` | `boolean` | `false` | The Range tab's From and To take a time too (`datetime-local`, `"2026-11-12T09:30"`), for what is read by the minute, such as a log. The label reads `2026-11-12 09:30 → …`; From after To is caught to the minute. Presets and Single still name whole days |
| `inheritedLabel` | `string` | — | Shows "Using …" when `value` is empty |

**Every selection resolves to `{ from, to }`, including a single date.** "May 2022" becomes 1–31 May and "2022" becomes the whole year, so a consumer never has to ask which comparison was meant. **The Range tab is applied, not taken as you type.** A browser date input holds a complete date while a year is half typed (`2` is `0002-01-01`), so committing each edit ran the host's query for the year 2. The inputs edit a draft, and `onChange` fires once, on **Apply** or Enter. Apply is disabled until the draft is valid (`rangeProblem`: something chosen, From not after To) and differs from what is applied. One open side is allowed. The Single tab commits only once the text parses ("Not a date yet" otherwise), on blur, Enter or Apply. While you type, it suggests months and years, putting the committed year first. The financial-year presets use `fiscalStartMonth` (default April). The page itself does not pass that option, so change it by calling `resolveDateValue(value, now, { fiscalStartMonth })` where you consume the value.

## RangeFieldPage

| prop | type | default | meaning |
|---|---|---|---|
| `type` | `'date' \| 'datetime'` | `'date'` | |
| `value` | `{ from, to }` | `{ from: '', to: '' }` | **Controlled only.** Each side shows `value`, so update it in `onChange`. |
| `onChange` | `({ from, to }) => void` | — | A cleared side is `''` |
| `min`, `max` | `Date \| string` | — | Floor for From, ceiling for To |
| `disabled` | `boolean` | — | |
| `fromLabel`, `toLabel` | `string` | `'From'`, `'To'` | |
| `fromPlaceholder`, `toPlaceholder` | `string` | — | For example `toPlaceholder="Now"` for an open end |

From's `max` is `to` (or `max`) and To's `min` is `from` (or `min`), so neither side can cross the other. This is not `DateRangePage`: it has no presets and no popover. Use it for a form section that just needs the two inputs.

## DateFieldPage

| prop | type | default | meaning |
|---|---|---|---|
| `type` | `'date' \| 'datetime' \| 'age'` | `'date'` | Any other value throws. `age` is a date of birth input with "Age N yrs" shown beside it. |
| `value` / `defaultValue` | `Date \| string \| null` | — | Controlled / uncontrolled |
| `onChange` | `(value \| null, meta) => void` | — | `value` is the input's string (`YYYY-MM-DD`, or `YYYY-MM-DDTHH:mm` for datetime). For `age`, `meta.age` holds the age. |
| `min`, `max` | `Date \| string` | — | Passed to the input. Out of range shows "Date is before minimum" / "Date is after maximum". |
| `placeholder`, `disabled` | | | |

## NumberFieldPage

| prop | type | default | meaning |
|---|---|---|---|
| `type` | `'float' \| 'currency' \| 'units'` | `'float'` | Any other value throws |
| `value` / `defaultValue` | `number \| null` | — | Controlled / uncontrolled |
| `onChange` | `(number \| null, { affix }) => void` | — | Empty, or a lone `-`, gives `null` |
| `currencies` | `[{ code, symbol }]` | — | **Required** for `currency` (throws otherwise) |
| `defaultCurrency`, `currencyPosition` | `string`, `'before' \| 'after'` | first, `'before'` | |
| `units` | `[{ value, label }]` | — | **Required** for `units` (throws otherwise) |
| `defaultUnit`, `unitPosition` | `string`, `'before' \| 'after'` | first, `'after'` | |
| `min`, `max` | `number` | — | Out of range shows "Value must be at least / at most …". The value is still sent. |
| `decimals` | `number` | — | On blur, an uncontrolled field is rewritten to this many decimals |
| `placeholder`, `disabled` | | | |

The input is `type="text" inputMode="decimal"`. Typing is sanitised. An affix list with one entry is shown as static text, and a longer one as a select.

## TextFieldPage

| prop | type | default | meaning |
|---|---|---|---|
| `type` | `'text' \| 'multiline' \| 'search' \| 'password'` | `'text'` | `'password'` is masked. Any other value throws |
| `value` / `defaultValue` | `string` | — | Controlled / uncontrolled. `null` and `undefined` become `''`. |
| `onChange` | `(value) => void` | — | Every keystroke |
| `onCommit` | `(value) => void` | — | On blur, or Enter in a single-line field, after `trim` / `maxLength` are applied |
| `onCancel` | `() => void` | — | Escape in a single-line field |
| `required`, `requiredMessage` | `boolean`, `string` | —, `'This is required'` | |
| `minLength`, `maxLength` | `number` | — | `maxLength` caps the text as you type |
| `pattern`, `patternMessage` | `RegExp \| string`, `string` | —, `'That is not a valid value'` | |
| `trim` | `boolean` | `false` | Trim when committing |
| `label`, `help` | `string` | — | An error replaces the help text |
| `rows` | `number` | `4` | Multiline only |
| `placeholder`, `disabled` | | | |

The search type shows a ✕ only when there is text, and clearing calls `onChange('')` and `onCommit('')`. The "N left" counter appears only near the limit, at `max(10, 10% of maxLength)` characters or fewer. Without `onCommit`, a commit that changes the text (by trimming) calls `onChange` instead.

## FileUploadPage

```jsx
import { configureUpload, FileUploadPage } from '@xeplr/ui-utils'

configureUpload({ url: '/uploads', getHeaders: () => ({ Authorization: 'Bearer ' + getToken() }), renew: renewSession })

<FileUploadPage allowedTypes={['image/*', 'application/pdf']} maxSize={10 * 1024 * 1024} maxFiles={3}
  onSuccess={(res) => raiseSnackbar('Uploaded', { design: 'success' })} />
```

| prop | type | default | meaning |
|---|---|---|---|
| `allowedTypes` | `string[]` | `['*']` | Exact MIME types, or `type/*` |
| `maxSize` | `number` (bytes) | 5 MB | Per file |
| `maxFiles` | `number` | `1` | |
| `url` | `string` | the `configureUpload` URL | Per-page override |
| `fieldName` | `string` | `'file'` | Form field each file is appended under |
| `extraData` | `object` | — | Extra form fields |
| `onSuccess` / `onError` | `(response)` / `(error)` | — | |
| `connection` | `{ id, connectionType }` | — | A saved connection to upload to. An **S3** one sends each file straight to its bucket ([below](#straight-to-an-s3-bucket-uploadtos3)); any other type uses the app's upload. |
| `connectionsBase` | `string` | `'/api/connections'` | Where `@xeplr/connections`' routes are mounted |
| `s3Url` | `string` | — | Instead of `connection`: the `<base>/<id>/s3` address |

`uploadFile` POSTs `multipart/form-data` with `XMLHttpRequest`, so it can report upload progress. The default URL is `/internal/upload`. `getHeaders()`, if set, is called on **every** upload, so headers such as an auth token are always current. Otherwise the static `headers` are used. The response must be JSON. A non-2xx response rejects with the response's `error` or "Upload failed". If any picked file breaks a rule, the whole selection is rejected with a message naming that file.

### Straight to an S3 bucket: `uploadToS3`

Given an S3 connection, `FileUploadPage` (and `useFileUploadController`) sends the file from the browser straight to the bucket, and the server only signs. The page then shows **Stop** while it uploads (`cancelUpload`), its size limit is 5 GB unless `maxSize` says otherwise (the server's `maxBytes` decides in the end), and `onSuccess` gets `{ bucket, key, bytes, contentType, etag, versionId }` (a list for several files).

```jsx
<FileUploadPage connection={{ id: savedId, connectionType: 's3' }} onSuccess={(res) => save(res.key)} />

// or on its own
import { uploadToS3, s3UploadUrl } from '@xeplr/ui-utils'
var url = s3UploadUrl('/api/connections', connection)        // null unless connectionType is 's3'
var res = await uploadToS3(file, { url, onProgress: (pct) => setPct(pct), signal: stop.signal })
```

- **Against `@xeplr/connections` 0.7+** `POST <base>/<id>/s3/start|links|finish|cancel`. Those JSON calls go through `signedFetch` (the app's sign-in, renewed on a 401). The PUTs go to S3 with no app headers, and the bucket's login never reaches the browser.
- **Small files go in one PUT** (up to 64 MB, the server decides). **Big files go in parts**, 4 at a time (`concurrency`).
  - Links run out after minutes. One within a minute of expiring is renewed first, in batches of up to 100.
  - A part that fails (network error, 5xx, 408, 429, or a 403 from an expired link) is tried again up to `retries` (3) times, with a growing pause.
  - The first part that fails for good stops the rest, and the upload is cancelled, so its parts are dropped.
- **Stop:** `signal` aborts the PUTs, and a big upload is cancelled (`STOPPED`).
- **Errors keep the server's `message` and `code`** (`TOO_BIG`, `NOT_S3`, …) and `status`. They are `PART_FAILED` when the bucket refused a part (a 403 says to check the bucket's CORS and the connection's key) and `NO_ETAG` when the bucket's CORS does not expose `ETag`.
- **The bucket's CORS** must allow this origin to `PUT` with `content-type`, and expose `ETag`.

## ImportsPage

The whole import feature, against [`@xeplr/imports`](https://www.npmjs.com/package/@xeplr/imports)' routes. An app that mounts that router adds one route here and nothing else:

```jsx
configureUpload({ url: API_BASE + '/imports/files', getHeaders, renew: renewSession })   // once, at startup — the headers every call carries, and how an expired sign-in renews
<Route path="/upload" element={<ImportsPage basePath={API_BASE + '/imports'} />} />
```

| prop | type | meaning |
|---|---|---|
| `basePath` | `string` | Where the app mounted the router, as the browser sees it (default `'/imports'`) |
| `events` | `{ subscribe(handler) → unsubscribe, isLive?() → boolean }` | Optional, recommended: the app's event stream (SSE), on which `@xeplr/imports` (its `publish` option) tells each check and import as it moves and when it ends. With it the page **waits on the stream**: it asks `GET /runs/:id` once after a run starts (it may have ended before its id came back), and again only every 15 s as a safety net, or every `pollMs` while `isLive()` is false. `handler` gets each event's data; anything but `type: 'import-run'` is ignored. Pass the same object on every render. Xeplr BI passes `{ subscribe: subscribeToRunEvents, isLive: streamIsLive }` on topic `user:me:imports` |
| `startDatabase` | `() => Promise<string \| null>` | Optional: the database id the screen opens on, when it is among the databases the person may import into (Xeplr BI passes its workspace's database). Otherwise, or when it fails, the first connection's first database, as before. Read once, when the targets load |
| `pollMs` | `number` | How often a running check or import is asked how far it has got when there is no stream, or it is down (default 1000) |
| `upload` | `(file, onProgress(percent), { standard }) => Promise<{ filePath }>` | Optional: the app's own way to send a file. It decides per file — `standard(file, onProgress)` is the usual one request to `/files`; a file too big for one request can be sent another way (in pieces, say) into the tenant's `uploads/` folder, and the answer's `filePath` is imported like any other. Xeplr BI sends files over 200 MB in chunks this way, on Pro and up (`importsApi.js` `uploaderFor`) |
| `accept` | `string` | The file input's `accept` (default `ACCEPT`: `.csv,.json,.xlsx,.xls,.parquet`) |

It shows three things:

1. **The database picker**, filled from `GET /targets`.
2. **The import itself.** This is `DataImportPage`: its checks, the New table / Append / Replace modes with the file checked against the typed table, the upload percentage, and the dropped rows. **The check runs in the background** (`POST /inspect` with `background: true`): it reads every row of a CSV, which on a file of gigabytes takes minutes, past a proxy's wait (nginx's 60 s gave a 504). While the check or an import runs, its progress shows with its running time and ✕ — for the check "Checking the file · 1.2 GB of 3.0 GB (40%) · 412,000 rows". Needs `@xeplr/imports` 2.0.2+; an older server answers the check at once and is used as before.
3. **The history.** This is `ImportHistoryPage`, with dropped rows, rollback (none for a Replace) and delete.

Requests carry the headers `configureUpload` was given (`uploadHeaders()`), so sign-in and tenancy need no second setup. The model is `importsApi.js`:

- `createImportsApi(basePath)` makes every route call.
- `createRunWatcher({ api, events?, pollMs? })` → `{ wait(runId, onProgress) → Promise<run>, open(), close() }`: waits for a check or an import as described under `events`, without React. `open()` undoes `close()` — `useImportsController` calls it on every mount, because React's StrictMode (development) mounts, cleans up and mounts again, and a watcher closed by that cleanup never heard a run finish ("Checking the file…" forever although the server had finished). A run whose `GET /runs/:id` fails (with several API processes it may be held by another one) is still heard ending on the stream.
- Pure helpers: `importProgressText`, `checkProgressText`, `runResults`, `checkResult` (a finished check in `onInspect`'s shape — `{ format, parts, checks, rows }`, `rows` each part's `{ rows, over }` count from @xeplr/imports 2.0.6+, else null — or its error), `historyJob`, `databasesOf`, `startTarget(targets, preferId)` (where the screen starts), `fileNameOf`, `uploaderFor(api, upload)` (how a picked file is sent), `ACCEPT` (exported as `IMPORT_ACCEPT`: the files it reads, Parquet among them).

A custom design receives the controller's values plus `importSection` and `historySection` as elements.

### Keep the files: `useKeepFilesController`

Files kept as they are in a folder of the company's own area, loaded into nothing (`@xeplr/imports` 2.3+ `POST /keep`): photos, PDFs, drawings. A controller only (no design ships): the app draws it in its own Upload page (BI: step 1 "Where should it go?" → *Keep the files*).

```js
const k = useKeepFilesController({ basePath: API_BASE + '/imports', onKept: (result) => {} })
// k.folders [{ folder, files, bytes }], k.folder / k.setFolder ("Furniture / 2026-12"), k.comment / k.setComment,
// k.files / k.pickFiles(fileList), k.problem (why Send is not ready), k.send(), k.sending, k.percent,
// k.result { id, folder, files, bytes, names }, k.summary ("412 files kept in Furniture / 2026-12"), k.error, k.reset()
```

- Many files in one request (`uploadFile` with `fieldName: 'files'`), each up to the server's `UPLOAD_MAX_MB`; the percentage is the whole request's.
- `keepFolderProblem(name)` is the server's own folder rule in the browser (1–3 names of letters, digits, spaces, `- _ .`, never `..`); `folderLabel('Furniture/2026-12')` → `Furniture / 2026-12`; `keptSummary(result)`.
- The api: `api.keep(files, { folder, comment }, onProgress)`, `api.folders()`. A kept upload is a row of `api.history()` with `kind: 'files'`, `fileCount`, `folder`, `comment` (kept by `historyJob`), and `canRollback()` is false for it.

### Many files, a table each: `useManyFilesController`

Several files picked at once, each file (or each sheet of an Excel file) into its **own table**, imported **one file after another**. No route of its own: it uses the same four calls as one file's import (`useImportsController`'s `importProps`) plus the screen's `stop`, so every table is its own import in the history and rolls back alone. A controller only (no design ships): the app draws it (BI's Upload page: drop more than one file under *Into a table*).

```js
const screen = useImportsController({ basePath })
const many = useManyFilesController({ ...screen.importProps, onStop: screen.stop })
// many.pick(fileList)   read one after another (upload, then the check), a row per file or sheet
// many.phase            'empty' | 'reading' | 'ready' | 'importing' | 'done';  many.reading { name, index, total, percent }
// many.rows [{ key, fileName, part, target, mode, include, counted, checks, fixes, problems, readiness, state, open, error }]
// many.setTarget(key, name), many.setMode(key, mode), many.setFix(key, fixKey, on), many.leaveOut(key), many.putBack(key), many.review(key)
// many.needLook (rows that stop Import), many.canImport, many.importLabel ("Import 5 tables"), many.importAll()
// many.stopCurrent(), many.stopRest(), many.summary { title, sub, loaded, failed, stopped, rows }, many.retryFailed(), many.reset()
```

- **Table names** come from the file (or sheet) name; two files of the same name go to `name` and `name_2` (`distinctTargets`).
- **Each row's table is checked** as on one file (`onCheckTarget`, after a pause in typing), with the same words (`targetProblems`): a column the table lacks blocks the row; a table column the file lacks is left empty. When the check says the table **exists** and nobody chose a mode, the row turns to **Append** (`modeAfterCheck`); Replace is never picked for anyone.
- **One after another**, from the page: the one loading carries on on the server if the page is left, the waiting ones are started from here. ✕ on a waiting row leaves it out; `stopRest()` stops the one loading and starts no more (`Not started`). A file that fails says why and the rest still run; `retryFailed()` uploads it again (the server removes a file once imported) and imports only the failed tables.
- React-free and testable: `readFiles(picked, { upload, inspect }, on)`, `importRows(rows, { commit }, on, stopped)`, `withResults()`, `rowReadiness()`, `runState()`, `doneSummary()`, `importLabel()`, `pickedText()` (all exported). `test/manyFilesImport.test.js` runs them against the real router and Postgres.
- `MANY_FILES_RULES` (for `useDesignCheck`, state with `many`): `#xeplr-many-import` while ready, `#xeplr-many-stop` while importing.

## DataImportPage

| prop | type | meaning |
|---|---|---|
| `onInspect` | `(filePath, file) => Promise<{ format, parts?, checks? }>` | **Required.** Say what an uploaded file contains. `parts` holds, for example, an Excel workbook's sheet names. `checks` says what is wrong with a part before it is loaded — see below. |
| `onCommit` | `(filePath, [{ part, target, mode, fixes }], { originalName }) => Promise<{ results } \| results[]>` | **Required.** Load the included parts into their targets. `mode` is `'new'`, `'append'` or `'replace'`; `fixes` is the person's choice for each fix the checks offered. |
| `onCheckTarget` | `(filePath, { part, target }) => Promise<{ exists, matched, extra, missing: [{ name, required }] } \| null>` | Optional. The part's columns against the table it names, asked as the person types (after a 400 ms pause). Without it nothing is checked and nothing blocked. A new function (another database chosen) asks again. |
| `accept` | `string` | The file input's `accept` attribute, for example `'.csv,.json,.xlsx,.xls'` |
| `targetLabel` | `string` | Placeholder for the target name (default `'Target'`) |
| `onUpload` | `(file, onProgress(percent)) => Promise<{ filePath }>` | Optional: where the file goes (default `uploadFile()` to `configureUpload`'s url). While it uploads, the page shows "Uploading the file… N%" |
| `onLoadDropped`, `onDownloadDropped` | see [Dropped rows](#dropped-rows) | A result with `dropped > 0` and a `jobId` then says "N dropped — View" |

The file is sent through this package's own `uploadFile()` to the URL set by `configureUpload`, not through a prop. That keeps the component free of app-specific upload wiring. The apps point it at `@xeplr/base-apis`' generic upload route. The upload response must include `filePath`. With `parts`, each part becomes a row (included by default) whose target is `sanitizeTargetName(part)`. Without `parts`, there is one row named after the file. Result rows show `target (part)` and then `rows` + " rows", "Done", or `error`, depending on `success`.

**Checks, before anything is loaded.** `onInspect` may return `checks: { [part]: [{ key, message, fixLabel?, fixDefault?, examples? }] }` (the key `''` for a one-unit file). Each shows under its part as a warning with its message and examples. One with a `fixLabel` offers the fix as a checkbox, on unless `fixDefault: false`; the choice reaches `onCommit` as `fixes[key]`. A result row's `note` is shown under it — what a fix did. The component knows no particular check: the app decides what to look for and what its fix means (BI: rows pasted into one cell, recovered).

**After an import** its mapping clears, because the app has removed the file, and its results stay on screen. The file input is cleared on each click, so choosing the same file again (fixed and saved under its old name) is a new pick.

**New table, Append, Replace.** Each part has a mode, **New table** by default — adding to or emptying a table someone typed the name of is chosen, not assumed. With `onCheckTarget`, what the import will do is said under the part before anything loads (`targetProblems(target, mode, check)`, levels `error` / `warning` / `info` / `ok`):

| mode | the table | said |
|---|---|---|
| New table | not there | "A new table … will be created" |
| New table | there | **error**: "already exists. Choose Append … or Replace …, or type a new name" |
| Append, Replace | not there | **error**: "There is no table …. Check the name, or choose New table" |
| Append, Replace | there | file columns the table lacks: **error** (refused); table columns the file lacks: **error** when required (no empty value, no default — every row would be refused), else "left empty"; all matching: "All N columns match" |
| Replace | there | also a **warning**: it removes every row now in the table, and cannot be rolled back unless earlier versions of the table are kept |

An `error` disables Import (`blocked`), as does an empty target or a check still running ("Checking the table…"). The person types the table's name; there is deliberately no list of the database's tables to pick from.

`sanitizeTargetName('Sales 2024.xlsx')` returns `'sales_2024'`. It lowercases, drops the extension, turns runs of non-`[a-z0-9_]` characters into `_`, trims `_` from both ends, and falls back to `'table'`.

## ImportHistoryPage

| prop | type | meaning |
|---|---|---|
| `onList` | `() => Promise<{ jobs } \| jobs[]>` | **Required, and must be a stable function**: module-level, or wrapped in `useCallback`. The list reloads whenever its identity changes. |
| `onRollback` | `(job) => Promise` | Rollback of a `completed` job. The list reloads afterwards. |
| `onDelete` | `(job) => Promise` | Removes a history record. The Delete button is on every row, so without this prop it fails with an error. |
| `onLoadDropped`, `onDownloadDropped` | see [Dropped rows](#dropped-rows) | A job with `rowsDropped > 0` gets a **View dropped** action |

Job shape: `{ id, originalFileName, part, target, rows, status: 'completed' | 'failed' | 'rolled-back', startedAt, error, destination?, rowsLoaded?, rowsDropped?, mode?, versioned?, createdByName? }`. `mode` shows beside the target (Replace highlighted). **A Replace has no Rollback** (`canRollback(job)`), because its old rows are gone, **unless `versioned`**: the server's versions plug-in kept what it overwrote (`@xeplr/actions` `setVersioning`), and Roll back puts those rows back. The confirm says which (`rollbackWarning(job)`). `handleRollback` returns the route's `{ mainDeleted, restored }`, and the controller's `done` says what it did (`rollbackDoneText`): "Rolled back — 2 rows removed, 5,000 it had overwritten put back." Missing optional fields show "—". Both actions ask first with `raiseConfirm` (danger style). The Delete prompt warns that deleting a completed job's record does **not** undo its data and makes it impossible to roll back. The table shows 20 rows per page.

## Dropped rows

Rows an import's database refused (a constraint, a value its column will not take) are not in the table. Without a way to see them, "63 dropped" is a number nobody can act on. `DataImportPage` and `ImportHistoryPage` show them when the app passes:

| prop | type | meaning |
|---|---|---|
| `onLoadDropped` | `(job) => Promise<{ columns, rows: [{ rowNum, reason, values }], total, dropped }>` | The dropped rows of one import. `columns` are the file's, in order; `values` is keyed by them; `total` is how many were kept, `dropped` how many the import counted. Without this prop nothing offers to show them. |
| `onDownloadDropped` | `(job) => Promise` | Saves them as a file. Make it one that imports again as it is: the file's columns only, header in row 1 (BI: an .xlsx). |

`job` is a history row (`rowsDropped`), or an import result (`{ id: result.jobId, dropped }`). The dialog shows the heading ("2 rows dropped from stock.csv → stock"), a table of row number, **Why it was dropped** and the file's columns, and **Copy**, **Download Excel**, **Close** (Escape and a click outside close it too). **Copy** puts the file's columns and the rows on the clipboard as tab-separated text, quoted as Excel quotes it, so it pastes into Excel as cells; like the download, it leaves out the row number and reason, so pasted, fixed and saved, it imports again. A note says when not every row is there: an import from before rows were kept (only a count), fewer kept than dropped, or only the first ones shown.

The model (`droppedRows.js`) is pure: `droppedCount(job)`, `droppedTable(data)` (keys `c0`, `c1`, … because a column name may hold a dot), `droppedAsTsv(data)`, `tsvCell(value)`, `droppedSummary(job, data)`.

## GridDisplayerPage

```jsx
function Tile({ row, isAddTile }) {
  return isAddTile ? <span>＋ New</span> : <strong>{row.name}</strong>
}

<GridDisplayerPage rows={dashboards} tileFormatComponent={Tile} searchFields={['name', 'tags']}
  sortFields={[{ value: 'name_asc', label: 'Name (A-Z)', field: 'name', direction: 'asc' },
               { value: 'updated_desc', label: 'Newest', field: 'updatedAt', direction: 'desc' }]}
  onSelect={open} onAddNew={create} />
```

| prop | type | default | meaning |
|---|---|---|---|
| `rows` | `object[]` | `[]` | Tiles are keyed by `row.id` |
| `tileFormatComponent` | component | — | **Required.** Renders only the tile's content: `{ row }`, or `{ isAddTile: true }` for the leading add tile. |
| `searchFields` | `string[]` | `['name']` | |
| `sortFields` | `[{ value, label, field, direction }]` | Name (A-Z) | Each entry is one option in a single sort dropdown |
| `onSelect` | `(row) => void` | — | Tile click |
| `onAddNew` | `() => void` | — | If given, a leading add tile is shown |

## JsonViewerPage

A value written as JSON (braces, brackets, quoted text, indented), not as a table. Objects and lists fold open and shut with ▸/▾, and a long list shows its first 100 items, then "… N more". **Click a key to copy its path**, so a value can be pasted where it is wanted rather than typed from memory.

```jsx
<JsonViewerPage value={sample} root={['steps', 'gate', 'output']}
  copyText={(path) => '{' + path.join('.') + '}'} />
```

| prop | default | meaning |
|---|---|---|
| `value` | — | Anything JSON can hold |
| `root` | `[]` | The path of `value` itself; a key's path starts from it |
| `copyText` | `a.b[0].c` | `(path) => text`: what clicking a key copies |
| `onCopy` | — | `(text, path) => void`, after it is on the clipboard |
| `openDepth` | `3` | Objects and lists this deep start folded |

Own design: `useJsonViewerController(props)` gives `value, root, folded(path), toggle(path), copy(path), copied, textOf(path)`. A design must have `.xeplr-json` (`JSON_VIEWER_RULES`). Colours read `--xeplr-json-key`, `--xeplr-json-string`, `--xeplr-json-number`, `--xeplr-json-boolean`.

## ColorPickerPage

```jsx
<ColorPickerPage label="Background" value={fill} onChange={setFill} />
```

| prop | default | meaning |
|---|---|---|
| `value` | — | `'#RRGGBB'`, `'#RRGGBBAA'`, or `null` for no colour |
| `onChange` | — | `(value \| null) => void`, on every pick, slide or clear |
| `swatches` | `DEFAULT_SWATCHES` | 14 soft and strong colours |
| `allowNone` | `true` | Offer "no colour" |
| `allowOpacity` | `true` | The opacity slider and % box |
| `previewText` | `'Aa 123'` | Text in the preview box |
| `label` | — | Line above the swatches |

**The value is one CSS colour, never a colour plus an opacity.** `#RRGGBBAA` is understood by every browser and style sheet, so a saved style needs no second field and nothing else has to learn about opacity. A colour not among the swatches still shows as picked, in the custom swatch.

## Panel: PanelSection, PanelField, ExpandersPage

The parts of a settings panel. `PanelSection` and `PanelField` are presentation only and take children; the expanders have a controller.

```jsx
<PanelSection icon={<TypeIcon />} title="Field" subtitle="What this column is">
  <PanelField label="Label" help="Shown as the column header">
    <input value={label} onChange={…} />
  </PanelField>
</PanelSection>

<ExpandersPage items={[
  { key: 'text', title: 'Text', summary: 'Inter · 13px', icon: <T />, content: <TextRows /> },
  { key: 'fill', title: 'Fill', content: <ColorPickerPage … /> }
]} />
```

| component | props |
|---|---|
| `PanelSection` | `icon`, `title`, `subtitle`, `actions` (right of the title), `className`, children |
| `PanelField` | `label`, `badge`, `help` (under the control), `htmlFor`, `stacked` (control under the label, for wide controls), children |
| `SettingsTreePage` | `nodes: [{ key, title, icon?, count?, content?, children? }]`, `initial` (`{ [parentKey]: key }`, root parent `''`) |
| `ExpandersPage` | `items: [{ key, title, summary?, icon?, content }]`, `initial` (key or keys open at first; default the first item; `null` for none), `multiple` (let several be open) |

Opening an expander closes the others unless `multiple`: a long panel with every part open is the scroll the expanders exist to avoid.

`SettingsTreePage` is for a panel with more settings than expanders can hold — a chart has over a hundred, four levels deep. Top-level nodes are cards (an icon tile, the title, `count` as a badge, a chevron); an open one is tinted with an accent bar and lists its children as rows on a dotted rail. A node shows its own `content` first, then its children. One branch is open per level, for the same reason as the expanders. Give every top-level node an icon or none of them: a panel where some groups have one reads as unfinished.

## ProgressNotifier

Attach your app's event stream **once** at startup, then mount notifiers anywhere with a key. From `xeplr-bi`:

```js
import { attachProgressSource } from '@xeplr/ui-utils'

attachProgressSource((handler) => subscribeToRunEvents((evt) => {
  if (evt.type === 'progress') handler({ key: evt.subjectId, continue: true, data: evt.progress || {} })
  if (evt.type === 'complete') handler({ key: evt.subjectId, continue: false, data: evt })
  if (evt.type === 'error')    handler({ key: evt.subjectId, continue: false, status: 'error', data: { error: evt.error } })
}))   // subscribeToRunEvents returns its unsubscribe function
```

```jsx
<ProgressNotifier eventKey={cubeId} noun="tables" onComplete={() => measure(cubeId)} />
```

| prop | type | default | meaning |
|---|---|---|---|
| `eventKey` | `string` | — | Listens for events with this `key` |
| `noun` | `string` | — | Used in fallback text: "Working on the tables…" |
| `idle` | node | `null` | Rendered before any event arrives |
| `keepFinal` | `boolean` | `false` | Keep the finished line instead of clearing it |
| `finalMs` | `number` | `4000` | How long the finished line stays |
| `onComplete` / `onError` | `(data) => void` | — | |
| `className` | `string` | `''` | |

Event contract: `{ key, continue: true | false, status?, data }`. `continue: false` (or `status: 'complete'`) means finished, and `status: 'error'` means it failed. Anything else, including an event with no `continue` at all, counts as still running. Being wrong that way leaves a bar moving until the next event. Being wrong the other way would hide work that is still going. The text comes from `data`:

- While running: `data.message` wins; otherwise the counters `rowsRead`, `rowsLoaded`, `rowsScanned`, `groupCount`, `batches` and `cubeRows`; otherwise "Working on the {noun}…".
- When finished: `data.message`, or "Finished — N rows in 1.2s", from `cubeRows`, `rowsLoaded` or `groupCount` plus `durationMs`.
- On error: `data.error`, or `data.message`, stays on screen.

With no source attached, every notifier renders `idle` and nothing else.

## Option sources: `createOptionSources`

An action's input can name a KIND of thing to choose from (`optionsFrom: 'connections'`). The host says once where each kind lives, and a screen offers a list instead of a box to type an id into. Used by `@xeplr/ui-jobs`' job editor and X-Flow's step editor.

```js
import { createOptionSources } from '@xeplr/ui-utils'
import { authFetch } from '@xeplr/ui-account'

const sources = createOptionSources({
  connections: { url: '/connectioninfo', value: 'id', label: 'label' },
  databases:   { url: '/dbinfo', value: 'id', label: 'dbName' },
  tables:      { url: '/warehouse/tables', value: 'id', label: 'name', key: 'tables' }
}, (path) => authFetch(path))

sources.has('connections')                       // true: show a list
await sources.fetchOptions('connections')         // [{ value, label }]
await sources.fetchOptions('databases', { name: 'connectionId', value: 'c1', clientKey: 'connectionId' })
await sources.fetchSuggestions('procedureParams', { connectionId, procedure })   // ['from', 'to']
await sources.fetchSuggestionRows('datasetParams', { datasetId })                  // [{ name, type, defaultValue }]
```

- **`fetchSuggestionRows`** answers the same suggestions as whole rows, every field the endpoint sends. A screen uses it when it shows more than the name, like X-Flow's parameter table with each default beside its name.

- **A kind nobody configured** is `has() === false`: show a text box. An empty dropdown looks broken.
- **`where`** keeps only rows with those values, e.g. `{ connectionType: 'api' }`: sent to the server as query values and checked again in the browser. A list means any one of them (`{ connectionType: ['api', 'shopify', 'google_sheets'] }`). A list is checked in the browser only, because a generic route takes one value per column.
- **`key`** names the list in a hand-written endpoint's answer (default `dataArray`); an answer that is itself a list is read as one. Guessing the key wrong would show an empty list and no error.
- **`locked` / `why`** name a row's fields that say it is offered but cannot be picked, and why: `{ url: '/automl-forecasts/choices', value: 'id', label: 'name', locked: 'locked', why: 'why' }`. Such a row comes back `{ value, label, locked: true, why }`, and the screen shows it greyed with its reason (a model shared with someone who has no seat for it). "You may not" and "there is none" are different facts, so it is never left out.
- **Pure, no React, no login of its own:** the host passes its own fetch.

## `fieldLabel`

A schema field's name as words, when it has no `label` of its own: `connectionInfoId` → **Connection**, `dbInfoId` → **Database**, `streaming_mode` → **Streaming mode**, `timeoutMs` → **Timeout (ms)**. `Id` / `Info` are dropped: you pick a connection, not its id. Used by `@xeplr/ui-jobs` and X-Flow's step editor.

## raiseSnackbar, raiseConfirm, raiseChoice

```js
raiseSnackbar('Saved', { design: 'success' })

if (await raiseConfirm('This deletes every row loaded by this import.', { title: 'Rollback this import?', confirmLabel: 'Rollback', danger: true })) { … }

const answer = await raiseChoice('You have unsaved changes.', {
  title: 'Leave this page?',
  choices: [
    { value: 'stay', label: 'Stay' },
    { value: 'discard', label: 'Leave without saving', style: 'danger' },
    { value: 'save', label: 'Save and leave', style: 'primary', isDefault: true }
  ]
})   // null if dismissed
```

These create their own DOM nodes with inline styles, so they need no provider, mount point or CSS import. The snackbar stacks in the bottom-right corner and dismisses itself after `duration` or on click. A repeat of a toast already on screen (same words, same design) adds `×N` to it instead of a new one, so a request failing in a loop shows one toast, not a column of them. A dialog focuses its **last** button. Escape or a click on the overlay resolves to the dismiss value: `false` for `raiseConfirm`, `dismissValue` (default `null`) for `raiseChoice`.

## Design rules

`useDesignValidator(name, rules)` returns a ref. After mount it checks, **once**, that the container has each required element. A rule is `{ id | role | selector | anyOf: [selectors], label }`. For every rule that fails it logs `[xeplr-ui-utils] <name> design is missing required elements: …` with `console.error`, and it sets `data-xeplr-design-invalid="<name>"` and a `title` on the container.

### A design that must not load without its controls: `useDesignCheck`

`useDesignValidator` reports and lets the design load. For a page whose design must **not** load without its controls (a sign-in without a password box, a monitor without its Restart button), use `useDesignCheck(rules, state)`:

```jsx
import { useDesignCheck } from '@xeplr/ui-utils'

const check = useDesignCheck(LOGIN_RULES, controller)
if (check.missing.length) return <Broken missing={check.missing} />   // your own error view
return <div ref={check.ref}><Design {...controller} /></div>
```

- Rules are the same shapes as above, plus **`when(state)`**: checked only while it holds (`{ selector: '#code', label: 'Code input', when: (c) => c.needsCode }`).
- Checked after **every** render, since `when` depends on what is open. Once something is missing it stays missing, and the page shows the error rather than a design that half works.
- `missingFrom(root, rules, state)` is the same check with no React: the labels of the broken rules.

| rules | require |
|---|---|
| `DROPDOWN_RULES` | `.xeplr-dropdown-trigger` or `[role="combobox"]`; `.xeplr-dropdown-panel` or `[role="listbox"]` |
| `DATE_RANGE_RULES` | tab buttons (`.xeplr-daterange-tabs button` or `[data-xeplr-daterange-tab]`); **any one of** a preset button or a date input |
| `RANGE_FIELD_RULES` | `.xeplr-rangefield-field` |
| `DATE_FIELD_RULES` | `input[type="date"]`, `input[type="datetime-local"]` or `.xeplr-datefield-input` |
| `NUMBER_FIELD_RULES` | `input[inputmode="decimal"]` or `input.xeplr-numberfield-input` |
| `TEXT_FIELD_RULES` | a text, search or password input, a `textarea`, or `.xeplr-textfield-input` |
| `FILE_UPLOAD_RULES` | `input[type="file"]`; `.xeplr-upload-dropzone` or `[role="dropzone"]`; a `button` |
| `IMPORTS_RULES` | `#xeplr-imports-connection`, `#xeplr-imports-database` |
| `DATA_IMPORT_RULES` | `input[type="file"]` |
| `GRID_DISPLAYER_RULES` | `.xeplr-grid-search`; `.xeplr-grid` |
| `COLOR_PICKER_RULES` | `.xeplr-colorpicker-swatch` or `[role="option"]` |
| `EXPANDERS_RULES` | `.xeplr-expander-head` or `[aria-expanded]` |
| `SETTINGS_TREE_RULES` | `.xeplr-tree-head` or `[aria-expanded]` |
| `IMPORT_HISTORY_RULES` | nothing |
| `DROPPED_ROWS_RULES` | `#xeplr-dropped-rows-copy`, `#xeplr-dropped-rows-download`, `#xeplr-dropped-rows-close` — checked when the dialog opens, since it is not on the page before |

## On a phone

Below 640px wide every text, number and date input, and a dropdown's trigger and search box, is at least **16px** — smaller makes iOS zoom the whole page when the field is focused (a text field keeps a larger `--xeplr-input-text-font-size` if the theme sets one). A dropdown's trigger is 44px tall. A panel field puts its label above the control instead of in a 112px column. Nothing has a fixed width that can push a 360px page sideways: the grid's cards, the import pickers, the date-range box and the range field all shrink to the space they have. Nothing changes above 640px.

## Theming

The designs use `xeplr-*` class prefixes (`xeplr-dropdown-*`, `xeplr-daterange-*`, `xeplr-rangefield-*`, `xeplr-datefield-*`, `xeplr-numberfield-*`, `xeplr-textfield-*`, `xeplr-upload-*`, `xeplr-data-import-*`, `xeplr-import-history-*`, `xeplr-grid-*`, `xeplr-colorpicker-*`, `xeplr-panel-*`, `xeplr-expander-*`, `xeplr-tree-*`). The progress notifier uses `xpn`, `xpn--running` / `--complete` / `--error`, `xpn-bar` and `xpn-text`. What each design reads:

| design | reads | without it |
|---|---|---|
| Dropdown, DataImport, ImportHistory, GridDisplayer | `@xeplr/ui-account` theme tokens: `--xeplr-bg-*`, `--xeplr-text-*`, `--xeplr-border-*`, `--xeplr-input-bg/-border/-text/-placeholder`, `--xeplr-accent`, `--xeplr-accent-text`, `--xeplr-danger*`, `--xeplr-success`, `--xeplr-tag-*`, `--xeplr-shadow-lg` | dark fallbacks |
| Snackbar, confirm dialogs | `--xeplr-success`, `--xeplr-danger`, `--xeplr-accent`, `--xeplr-accent-text`, `--xeplr-bg-overlay`, `--xeplr-bg-secondary/-tertiary`, `--xeplr-text-primary/-secondary`, `--xeplr-border-primary`, `--xeplr-shadow-lg` | the snackbar's original colours; a dark dialog |
| DateRange, RangeField, ProgressNotifier | `--xeplr-surface`, `--xeplr-surface-2`, `--xeplr-border`, `--xeplr-border-strong`, `--xeplr-border-secondary`, `--xeplr-muted`, `--xeplr-muted-2`, `--xeplr-text`, `--xeplr-hover`, `--xeplr-accent`, `--xeplr-danger`, `--xeplr-success` | light fallbacks. Of these, `ui-account`'s `theme.css` defines only accent, danger, success and border-secondary. |
| ColorPicker, Panel | `--xeplr-bg-primary`, `--xeplr-bg-secondary`, `--xeplr-border-primary`, `--xeplr-border-focus`, `--xeplr-text-primary/-secondary/-muted`, `--xeplr-accent`, `--xeplr-accent-soft` | light fallbacks |
| TextField | `--xeplr-input-text-*` (gap, padding, bg, colour, font size, placeholder, each border edge, border colour/hover/focus, radius, the full label font, help text, focus ring, invalid) | shipped defaults |
| NumberField, DateField (and so RangeField's two inputs), FileUpload | `--xeplr-input-bg/-border/-text`, `--xeplr-border-focus`, `--xeplr-bg-active/-tertiary/-hover`, `--xeplr-text-primary/-secondary/-muted`, `--xeplr-accent`, `--xeplr-accent-hover`, `--xeplr-accent-text`, `--xeplr-danger*`, `--xeplr-success*` — so they follow whichever of ui-account's themes the person picked | the old dark colours |

`@xeplr/ui-account`'s `ThemeProvider` puts the class `xeplr-theme-{dark|light|medium|bright}` on a wrapper `div`, and its `src/designs/theme.css` defines the tokens for those classes. Load that stylesheet and wrap the app to theme the first two rows.

To theme TextField, spread `inputStyleVars` on an ancestor:

```jsx
<div style={inputStyleVars('text', { themes: { light: { input: { text: {
  border: { top: false, right: false, left: false, bottom: true, radius: '0' }   // bottom rule only
} } } } })}>
  <TextFieldPage label="Name" required trim />
</div>
```

An edge set to `false` becomes `0` instead of being left out, because a missing variable would fall back to the stylesheet's default and bring the border back. `inputStyleVars` also produces `select`, `number` and `date` variables, but no stylesheet in this package reads them yet.

## Rules the code enforces

- **Unresolvable dates widen, never empty.** `resolveDateValue` returns `null` ("no constraint") for anything it cannot resolve, so a bad selection does not quietly turn a report empty. `dateValueIsSet` means *resolves*, not *has text*: unparseable text has a label but no range, and treating it as set would pass a "do we have a default?" check and then filter nothing.
- **Presets over literal dates.** A preset resolves against `now`, so a saved report stays current. `last_7_days` includes today. The financial year starts in April unless you pass `fiscalStartMonth`, because hard-coding one month makes reports show the wrong year in most of the world.
- **Slash dates are day first.** `1/2/2022` is 1 February.
- **A partial Single entry is never committed.** "May 202" must not overwrite a good selection with nothing. Picking a suggestion commits at once, because a pick is already a decision.
- **`allowClear={false}` is enforced in `clear()`**, not just by hiding the button. A custom design cannot produce an empty selection that the host said it cannot accept.
- **Design problems are reported, not thrown.** Throwing from an effect gives React nothing to catch, so a development-time check would crash the whole app. `DATE_RANGE_RULES` uses `anyOf` because a tabbed design mounts one tab at a time. Requiring a preset list *and* a date input at the same time could never pass.
- **Text errors appear on commit, not on each keystroke.** Complaining that a required field is empty while the first letter is being typed is shouting at someone who hasn't finished. `maxLength` caps input as you type, because a limit you can exceed and only hear about afterwards does nothing. Trimming is opt-in, because `" "` is a valid search and a mistake in a name.
- **Text values are never `undefined`.** `toValue` turns `null`/`undefined` into `''`, because a controlled input handed `undefined` becomes uncontrolled and React warns.
- **One dialog at a time.** Opening a dialog resolves any open one with its dismiss value. Otherwise a second overlay and a second key listener would stack over the first. Enter picks only a button marked `isDefault`. With three answers there is no obvious one to guess, and a guess could save or discard someone's work on a stray key press.
- **ProgressNotifier subscribes by key only.** Its callbacks live in a ref. When inline callbacks were dependencies, each host render tore down the subscription and rebuilt it, opening a new stream and using up a single-use ticket each time. The bar is indeterminate on purpose: work like a `GROUP BY` cannot say how far along it is, and a percentage would be made up. Errors stay on screen. A finished line clears after `finalMs`, because a line that never clears still looks current an hour later.
- **Uploads go through one configured route.** `DataImportPage` calls `uploadFile()` instead of taking an upload prop, so the component stays independent of any app. Only "what is in the file" and "where does it go" are app-specific.
- **Theme overrides replace arrays.** An override palette replaces the default instead of blending with it index by index.

## Files

```
src/
  index.js                ─ everything below
  <control>/              ─ dropdown, dateRange, rangeField, dateField, numberField, textField,
                            fileUpload, dataImport, gridDisplayer, colorPicker, panel — each has:
    <control>.js            model (pure; dataImport.js, uploadFile.js)
    use*Controller.js       controller
    validateDesign.js       *_RULES (fileUpload's also defines useDesignValidator)
    designs/                *Sample.jsx + its .css
    pages.jsx               *Page = controller + design + validator
  progress/               ─ progressSource.js (model), ProgressNotifier.jsx, designs/progressNotifier.css
  snackbar/snackbar.js    ─ raiseSnackbar
  confirm/confirm.js      ─ raiseConfirm, raiseChoice
  theme/                  ─ default.theme.json, index.js (resolveTheme, getThemeVariant, getChartOptions, inputStyleVars, deepMerge)
  data/                   ─ countries.json, states.json
test/                     ─ dateRange, rangeField, textField (+ inputStyleVars), colorPicker, panel,
                            validateDesign (DATE_RANGE_RULES), designRules (COLOR_PICKER_RULES, EXPANDERS_RULES, SETTINGS_TREE_RULES)
```

## Tests

```sh
npm test
```

This runs each `test/*.test.js` with plain `node` and stops at the first failing file. The tests cover the date range model, the range field model, the text field model with `inputStyleVars`, the colour, expander and settings-tree models, and the design rules of the date range, colour picker, expanders and settings tree. CI runs the same files with `node --test` and coverage.

`test/importsApi.test.js` runs the imports model against the real `@xeplr/imports` router: a real Express app, real Postgres and a throwaway `xeplr_configs`. It runs when `PG_HOST`, `PG_PORT`, `PG_USER`, `PG_PASSWORD` and `PG_DATABASE` are set and `XEPLR_IMPORTS_DIR` names the package's folder; otherwise it is skipped. It also opens a real event stream (`@xeplr/base-apis` `sse` over HTTP, the router publishing to it) and checks that a 400,000-row check is heard on it, asked about once instead of every 50 ms, with its progress; that a run another process holds is still heard ending; that a stopped check says so; and that with the stream down it is asked about again. The upload itself uses XMLHttpRequest, so it only runs in a browser, where BI's screen is driven.

## License

MIT
