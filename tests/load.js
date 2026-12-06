// Loads the app's plain scripts into Node (same files the browser uses).
const fs = require('fs'), path = require('path'), vm = require('vm');
const APP = path.join(__dirname, '..', 'ModernMills-Analyzer');
function load(rel) { vm.runInThisContext(fs.readFileSync(path.join(APP, rel), 'utf8'), { filename: rel }); }
load('vendor/xlsx-factory.js');
globalThis.XLSX = globalThis.MM_XLSX_FACTORY();
['js/brand.js', 'js/util.js', 'js/i18n.js', 'js/parse.js', 'js/model.js', 'js/analysis.js'].forEach(load);
// Read a file through the same worker code the browser runs.
function readPath(p) {
  const MM = globalThis.MM;
  const kind = MM.P.kindOf(p);
  const buf = fs.readFileSync(p);
  const data = kind === 'csv' ? MM.P.decodeText(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)) : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
  let out = null;
  const saved = globalThis.self;
  globalThis.self = { postMessage: (m) => { if (m.stage === 'done' || m.stage === 'error') out = m; } };
  MM.P.workerMain();
  globalThis.self.onmessage({ data: { id: 1, data, kind } });
  globalThis.self = saved;
  if (out.stage === 'error') return { name: path.basename(p), error: MM.P.classifyError(out.message), detail: out.message };
  return { name: path.basename(p), kind, sheets: out.sheets };
}
module.exports = { MM: globalThis.MM, XLSX: globalThis.XLSX, readPath, APP };
