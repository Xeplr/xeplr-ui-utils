// File Upload — model
export { configureUpload, uploadFile } from './fileUpload/uploadFile.js';

// File Upload — controller
export { useFileUploadController } from './fileUpload/useFileUploadController.js';

// File Upload — design validation
export { useDesignValidator, FILE_UPLOAD_RULES } from './fileUpload/validateDesign.js';

// DesignCheck — the BLOCKING design check: a page whose design lacks a
// required element renders an error naming it instead of the design. Rules
// as useDesignValidator's, plus `when(state)`; checked after every render.
export { missingFrom, ruleSelectors, ruleApplies, ruleLabel } from './designCheck/designCheck.js';
export { useDesignCheck } from './designCheck/useDesignCheck.js';

// File Upload — sample design
export { FileUploadSample } from './fileUpload/designs/index.js';

// File Upload — ready-made page
export { FileUploadPage } from './fileUpload/pages.jsx';

// DataImport — model. Upload a file, map its parts (e.g. Excel sheets — or
// the whole file, for CSV/JSON) to app-defined named targets, commit. The
// app supplies onInspect/onCommit (its own upload + load endpoints); this
// module only owns the file-pick -> mapping -> commit flow and UI.
export { sanitizeTargetName, buildInitialMappings, IMPORT_MODES, DEFAULT_MODE, targetProblems, blocksImport, canRollback, rollbackWarning, rollbackDoneText, modeLabel } from './dataImport/dataImport.js';

// DataImport — controller
export { useDataImportController } from './dataImport/useDataImportController.js';
export {
  rowsOfFile, unreadRow, distinctTargets, modeAfterCheck, problemsOf, rowReadiness, rowBlocks, importLabel, pickedText, pickedBytes,
  runState, doneSummary, readFiles, importRows, withResults
} from './dataImport/manyFiles.js';
export { useManyFilesController } from './dataImport/useManyFilesController.js';
export { MANY_FILES_RULES } from './dataImport/validateDesign.js';

// DataImport — design validation
export { DATA_IMPORT_RULES } from './dataImport/validateDesign.js';

// DataImport — sample design
export { DataImportSample } from './dataImport/designs/index.js';

// DataImport — ready-made page
export { DataImportPage } from './dataImport/pages.jsx';

// ImportHistory — lists past import jobs (app-supplied onList) with a
// Rollback action per row (app-supplied onRollback) — the read/undo side of
// DataImportPage's write side, same file/model. Product-agnostic: the app
// owns what "list" and "rollback" actually call.
export { useImportHistoryController } from './dataImport/useImportHistoryController.js';
export { IMPORT_HISTORY_RULES } from './dataImport/validateDesign.js';
export { ImportHistorySample } from './dataImport/designs/index.js';
export { ImportHistoryPage } from './dataImport/pages.jsx';

// DroppedRows — the rows an import's database refused, with each one's place
// in the file and the reason; Copy (tab-separated, pastes into Excel) and
// Download (app-supplied onDownloadDropped). Built into DataImportPage and
// ImportHistoryPage when the app passes onLoadDropped.
export { droppedCount, droppedTable, droppedAsTsv, droppedSummary, tsvCell } from './dataImport/droppedRows.js';
export { useDroppedRowsController } from './dataImport/useDroppedRowsController.js';
export { DROPPED_ROWS_RULES } from './dataImport/validateDesign.js';
export { DroppedRowsSample } from './dataImport/designs/index.js';
export { DroppedRowsPage } from './dataImport/pages.jsx';

// Imports — the whole import screen against @xeplr/imports' routes: database
// picker, import (DataImportPage), progress with ✕, history (ImportHistoryPage).
// <ImportsPage basePath="/api/imports" /> is all an app adds.
export {
  createImportsApi, importProgressText, checkProgressText, runResults, checkResult, createRunWatcher, historyJob, databasesOf, startTarget,
  fileNameOf, uploaderFor, ACCEPT as IMPORT_ACCEPT, keepFolderProblem, folderLabel, keptSummary
} from './imports/importsApi.js';
export { useImportsController } from './imports/useImportsController.js';
// Keep the files (@xeplr/imports POST /keep): folder, comment, files, progress — no JSX.
export { useKeepFilesController } from './imports/useKeepFilesController.js';
export { IMPORTS_RULES } from './imports/validateDesign.js';
export { ImportsSample } from './imports/designs/index.js';
export { ImportsPage } from './imports/pages.jsx';
export { uploadHeaders, signedFetch, renewSignIn, renewAndRetry } from './fileUpload/uploadFile.js';
// A file straight to an S3 connection's bucket (@xeplr/connections 0.7 /:id/s3/*): the server only signs.
export { uploadToS3, s3UploadUrl, putPart } from './fileUpload/s3Upload.js';

// NumberField — model
export {
  NUMBER_TYPES,
  sanitizeNumberInput,
  toNumeric,
  formatDisplay,
  validateRange,
  resolveAffixState
} from './numberField/numberField.js';

// NumberField — controller
export { useNumberFieldController } from './numberField/useNumberFieldController.js';

// NumberField — design validation
export { NUMBER_FIELD_RULES } from './numberField/validateDesign.js';

// NumberField — sample design
export { NumberFieldSample } from './numberField/designs/index.js';

// NumberField — ready-made page
export { NumberFieldPage } from './numberField/pages.jsx';

// DateField — model
export {
  DATE_TYPES,
  isValidISODate,
  calculateAge,
  inputTypeFor,
  toInputValue,
  validateBounds
} from './dateField/dateField.js';

// DateField — controller
export { useDateFieldController } from './dateField/useDateFieldController.js';

// DateField — design validation
export { DATE_FIELD_RULES } from './dateField/validateDesign.js';

// DateField — sample design
export { DateFieldSample } from './dateField/designs/index.js';

// DateField — ready-made page
export { DateFieldPage } from './dateField/pages.jsx';

// DateRange — model. One selection covering a quick preset, an explicit
// range, or a single day/month/year; everything resolves to {from, to}.
export {
  QUICK_PRESETS,
  parseSingleDate,
  resolveQuickPreset,
  resolveDateValue,
  dateValueLabel,
  dateValueIsSet,
  rangeProblem
} from './dateRange/dateRange.js';

// DateRange — controller
export { useDateRangeController } from './dateRange/useDateRangeController.js';

// DateRange — design validation
export { DATE_RANGE_RULES } from './dateRange/validateDesign.js';

// DateRange — sample design
export { DateRangeSample } from './dateRange/designs/index.js';

// DateRange — ready-made page
export { DateRangePage } from './dateRange/pages.jsx';

// RangeField — model. Not DateRange (below) — that's a full quick/range/
// single POPOVER picker; this is just a From+To pair rendered as one field,
// for a caller that already knows it wants an explicit range and has
// nowhere to put a popover.
export { RANGE_TYPES, emptyRange, normalizeRange, rangeIsSet } from './rangeField/rangeField.js';

// RangeField — controller
export { useRangeFieldController } from './rangeField/useRangeFieldController.js';

// RangeField — design validation
export { RANGE_FIELD_RULES } from './rangeField/validateDesign.js';

// RangeField — sample design
export { RangeFieldSample } from './rangeField/designs/index.js';

// RangeField — ready-made page
export { RangeFieldPage } from './rangeField/pages.jsx';

// Dropdown — model
export {
  DROPDOWN_MODES,
  normalizeKeys,
  sortByKey,
  filterByQuery,
  pickSelected
} from './dropdown/dropdown.js';

// Dropdown — controller
export { useDropdownController } from './dropdown/useDropdownController.js';

// Dropdown — design validation
export { DROPDOWN_RULES } from './dropdown/validateDesign.js';

// Dropdown — sample design
export { DropdownSample } from './dropdown/designs/index.js';

// Dropdown — ready-made page
export { DropdownPage } from './dropdown/pages.jsx';

// GridDisplayer — model
export { filterRows as filterGridRows, sortRows as sortGridRows } from './gridDisplayer/gridDisplayer.js';

// GridDisplayer — controller
export { useGridDisplayerController } from './gridDisplayer/useGridDisplayerController.js';

// GridDisplayer — design validation
export { GRID_DISPLAYER_RULES } from './gridDisplayer/validateDesign.js';

// GridDisplayer — sample design
export { GridDisplayerSample } from './gridDisplayer/designs/index.js';

// GridDisplayer — ready-made page
export { GridDisplayerPage } from './gridDisplayer/pages.jsx';

// Snackbar
export { raiseSnackbar } from './snackbar/snackbar.js';

// Confirm
export { raiseConfirm, raiseChoice } from './confirm/confirm.js';

// Theme — brand-neutral DEFAULT design tokens (chart + table), override-friendly.
// Consumers pass overrides to resolveTheme(); overrides win, rest falls through.
export { default as DEFAULT_THEME, resolveTheme, getThemeVariant, getChartOptions, inputStyleVars, deepMerge } from './theme/index.js';

// Static data
export { default as COUNTRIES } from './data/countries.json';
import _statesData from './data/states.json';
export var STATES = _statesData.STATES;
export var STATES_IN = _statesData.STATES_IN;

// TextField — the plain text input, its multiline and search shapes.
export { TEXT_TYPES, toValue, normalise, validate, remaining } from './textField/textField.js';
export { useTextFieldController } from './textField/useTextFieldController.js';
export { TEXT_FIELD_RULES } from './textField/validateDesign.js';
export { TextFieldSample } from './textField/designs/index.js';
export { TextFieldPage } from './textField/pages.jsx';

// ── Progress notifier ────────────────────────────────────────────────────
//
// A small moving bar and a line of text, driven by an event KEY the back end
// chooses. Hidden until an event for that key arrives, so it is safe to mount
// on anything; visible while the work says it is continuing.
//
// An app attaches its own stream ONCE with attachProgressSource, adapting
// whatever it publishes into { key, continue, status?, data }. This package
// knows nothing about SSE — see progressSource.js for why the sentence is
// built on the client rather than sent as prose.
export { attachProgressSource, progressSourceAttached, subscribeToProgress,
         describeProgress, describeComplete } from './progress/progressSource.js';
export { default as ProgressNotifier } from './progress/ProgressNotifier.jsx';

// ColorPicker — one CSS colour, '#RRGGBB' solid or '#RRGGBBAA' see-through:
// swatches, "no colour", a custom colour, opacity, and a live preview.
export { DEFAULT_SWATCHES, parseColor, formatColor, sameHue } from './colorPicker/colorPicker.js';
export { useColorPickerController } from './colorPicker/useColorPickerController.js';
export { COLOR_PICKER_RULES } from './colorPicker/validateDesign.js';
export { ColorPickerSample } from './colorPicker/designs/index.js';
export { ColorPickerPage } from './colorPicker/pages.jsx';

// JsonViewer — a value written as JSON (not a table): folding, and a key copies
// its path (`copyText(path)`, default a.b[0].c):
export { MAX_ITEMS as JSON_MAX_ITEMS, OPEN_DEPTH as JSON_OPEN_DEPTH, kindOf as jsonKindOf, literal as jsonLiteral, entriesOf as jsonEntriesOf, summaryOf as jsonSummaryOf, pathText as jsonPathText, isFolded as jsonIsFolded, toggleFold as jsonToggleFold } from './jsonViewer/jsonViewer.js';
export { useJsonViewerController } from './jsonViewer/useJsonViewerController.js';
export { JSON_VIEWER_RULES } from './jsonViewer/validateDesign.js';
export { JsonViewerSample } from './jsonViewer/designs/index.js';
export { JsonViewerPage } from './jsonViewer/pages.jsx';

// Panel — the parts of a settings panel: section cards (PanelSection), rows
// with the label left and help under the control (PanelField), and
// expanders, opened one at a time unless `multiple`; and a settings tree —
// groups as cards, branches on a rail, one open per level.
export { toggleOpen, initialOpen, toggleBranch, decorateTree } from './panel/panel.js';
export { useExpandersController } from './panel/useExpandersController.js';
export { useSettingsTreeController } from './panel/useSettingsTreeController.js';
export { EXPANDERS_RULES, SETTINGS_TREE_RULES } from './panel/validateDesign.js';
export { PanelSection, PanelField, ExpandersSample, SettingsTreeSample } from './panel/designs/index.js';
export { ExpandersPage, SettingsTreePage } from './panel/pages.jsx';

// Option sources — where a KIND of thing an input names (`optionsFrom`) is
// listed. Shared by @xeplr/ui-jobs and X-Flow's step editor.
export { createOptionSources } from './optionSources/optionSources.js';

// Field labels — a schema field's name as words ("connectionInfoId" →
// "Connection"). Shared by @xeplr/ui-jobs and X-Flow's step editor.
export { fieldLabel } from './fields/fieldLabel.js';
