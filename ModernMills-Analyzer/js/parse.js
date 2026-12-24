/*
 * Reading workbooks: background worker (SheetJS), header detection, column types,
 * total rows / repeated headers / unreadable cells, row grain. Pure logic is testable in Node.
 */
(function (root) {
  var U = root.MM.U;
  var P = {};

  // ---------- 1. Worker: turns file bytes into plain cell grids ----------
  // This function runs inside the worker (stringified), so it must not use outer variables.
  function workerMain() {
    function grid(ws) {
      var out = [];
      var ref = ws['!ref'];
      if (!ref) return { rows: out, r0: 0, c0: 0 };
      var range = XLSX.utils.decode_range(ref);
      var dense = ws['!data'];
      var maxR = Math.min(range.e.r, range.s.r + 1048575);
      for (var R = range.s.r; R <= maxR; R++) {
        var row = [], any = false;
        for (var C = range.s.c; C <= range.e.c; C++) {
          var cell = dense ? (dense[R] && dense[R][C]) : ws[XLSX.utils.encode_cell({ r: R, c: C })];
          if (!cell || cell.t === 'z' || (cell.v == null && cell.t !== 'e')) { row.push(null); continue; }
          any = true;
          var o = { t: cell.t, v: cell.v };
          if (cell.w != null) o.w = cell.w;
          if (cell.z != null && typeof cell.z === 'string') o.z = cell.z;
          if (cell.t === 'd') { o.t = 'd'; o.v = cell.v instanceof Date ? cell.v.toISOString() : String(cell.v); }
          row.push(o);
        }
        out.push(any ? row : null);
      }
      return { rows: out, r0: range.s.r, c0: range.s.c };
    }
    self.onmessage = function (e) {
      var msg = e.data;
      try {
        self.postMessage({ id: msg.id, stage: 'parsing' });
        var wb = XLSX.read(msg.data, {
          type: msg.kind === 'csv' ? 'string' : 'array', raw: msg.kind === 'csv', dense: true,
          cellDates: false, cellNF: true, cellText: true, cellStyles: false, sheetStubs: false, WTF: false
        });
        var sheets = [];
        var hidden = (wb.Workbook && wb.Workbook.Sheets) || [];
        for (var i = 0; i < wb.SheetNames.length; i++) {
          self.postMessage({ id: msg.id, stage: 'sheet', index: i + 1, total: wb.SheetNames.length, name: wb.SheetNames[i] });
          var g = grid(wb.Sheets[wb.SheetNames[i]]);
          sheets.push({ name: wb.SheetNames[i], rows: g.rows, r0: g.r0, c0: g.c0, hidden: !!(hidden[i] && hidden[i].Hidden) });
        }
        self.postMessage({ id: msg.id, stage: 'done', sheets: sheets });
      } catch (err) {
        self.postMessage({ id: msg.id, stage: 'error', message: String(err && err.message || err) });
      }
    };
  }
  P.workerMain = workerMain;

  var worker = null, jobs = {}, jobSeq = 0;
  function getWorker() {
    if (worker !== null) return worker;
    try {
      var src = 'var XLSX=(' + root.MM_XLSX_FACTORY.toString() + ')();(' + workerMain.toString() + ')();';
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      worker.onmessage = function (e) { var j = jobs[e.data.id]; if (j) j(e.data); };
      worker.onerror = function () { worker = false; };
    } catch (e) { worker = false; }
    return worker;
  }

  // Reason codes for files that cannot be read.
  P.classifyError = function (message, name) {
    var m = String(message || '').toLowerCase();
    if (/password/.test(m)) return 'errPassword';
    if (/unsupported|not supported|unrecognized|cannot find|zip|corrupt|bad|invalid|end of data|unexpected/.test(m)) return 'errCorrupt';
    return 'errUnknown';
  };

  P.kindOf = function (name) {
    var ext = (name.split('.').pop() || '').toLowerCase();
    if (ext === 'csv' || ext === 'txt' || ext === 'tsv') return 'csv';
    if (ext === 'xls') return 'xls';
    if (ext === 'xlsx' || ext === 'xlsm' || ext === 'xlsb') return 'xlsx';
    return null;
  };

  // Decode CSV bytes: UTF-8 (with or without BOM), UTF-16 BOM, else Windows-1256 (Arabic Excel exports).
  P.decodeText = function (buf) {
    var b = new Uint8Array(buf);
    if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b);
    if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b).replace(/^﻿/, ''); }
    catch (e) { try { return new TextDecoder('windows-1256').decode(b); } catch (e2) { return new TextDecoder('utf-8').decode(b); } }
  };

  // Read one File object. onStage(stageCode, info) reports progress. Resolves {name, kind, sheets} or {name, error}.
  P.readFile = function (file, onStage) {
    return new Promise(function (resolve) {
      var kind = P.kindOf(file.name);
      if (!kind) { resolve({ name: file.name, error: 'errType' }); return; }
      var fr = new FileReader();
      fr.onprogress = function (e) { if (e.lengthComputable) onStage('reading', { pct: Math.round(100 * e.loaded / e.total) }); };
      fr.onerror = function () { resolve({ name: file.name, error: 'errRead' }); };
      fr.onload = function () {
        var buf = fr.result;
        if (!buf || buf.byteLength === 0) { resolve({ name: file.name, error: 'errEmpty' }); return; }
        var data = kind === 'csv' ? P.decodeText(buf) : buf;
        if (kind === 'csv' && /\t/.test(String(data).split('\n')[0]) && !/,/.test(String(data).split('\n')[0])) {
          data = String(data); // tab separated text: SheetJS detects it
        }
        var w = getWorker();
        var finish = function (res) {
          if (res.stage === 'error') resolve({ name: file.name, error: P.classifyError(res.message, file.name), detail: res.message });
          else if (!res.sheets.length || res.sheets.every(function (s) { return !s.rows.some(Boolean); })) resolve({ name: file.name, error: 'errEmpty' });
          else resolve({ name: file.name, kind: kind, size: file.size, sheets: res.sheets });
        };
        if (w) {
          var id = ++jobSeq;
          jobs[id] = function (m) {
            if (m.stage === 'done' || m.stage === 'error') { delete jobs[id]; finish(m); }
            else onStage(m.stage, m);
          };
          w.postMessage({ id: id, data: data, kind: kind }, kind === 'csv' ? [] : [data]);
        } else {
          // Fallback: parse on the page (older browsers). The page may pause on very large files.
          onStage('parsing', {});
          setTimeout(function () {
            var out = null;
            var fake = { postMessage: function (m) { if (m.stage === 'done' || m.stage === 'error') out = m; } };
            var saved = root.self; root.self = fake;
            try { workerMain(); fake.onmessage({ data: { id: 0, data: data, kind: kind } }); }
            finally { root.self = saved; }
            finish(out || { stage: 'error', message: 'unknown' });
          }, 30);
        }
      };
      fr.readAsArrayBuffer(file);
    });
  };

  // ---------- 2. Header detection ----------
  function cellText(c) {
    if (!c) return '';
    if (c.t === 's' || c.t === 'str') return String(c.v).trim();
    return c.w != null ? String(c.w).trim() : String(c.v);
  }
  P.cellText = cellText;
  function isTextCell(c) {
    if (!c) return false;
    if (c.t !== 's' && c.t !== 'str') return false;
    var s = String(c.v).trim();
    return s !== '' && !U.parseNumber(s) && !U.parseDateString(s);
  }

  // Returns {index, reason:{code, params}} — index into rows array.
  P.detectHeader = function (rows) {
    var limit = Math.min(rows.length, 30);
    var width = 0, filledCounts = [];
    for (var r = 0; r < limit; r++) {
      var f = rows[r] ? rows[r].filter(function (c) { return c && cellText(c) !== ''; }).length : 0;
      filledCounts.push(f);
      if (f > width) width = f;
    }
    var skipped = 0;
    for (r = 0; r < limit; r++) {
      var row = rows[r];
      if (!row) { skipped++; continue; }
      var filled = filledCounts[r];
      var texts = row.filter(isTextCell).length;
      var below = 0;
      for (var k = r + 1; k < Math.min(rows.length, r + 6); k++) if (filledCounts[k] >= 2 || (rows[k] && rows[k].filter(Boolean).length >= 2)) below++;
      if (filled >= Math.max(2, Math.ceil(width * 0.5)) && texts >= Math.max(2, Math.ceil(filled * 0.6)) && (below > 0 || rows.length - r <= 1)) {
        return { index: r, reason: { code: r === 0 ? 'hdrFirst' : 'hdrAfter', params: { n: r, skipped: skipped } } };
      }
      skipped++;
    }
    var first = 0; while (first < rows.length && !rows[first]) first++;
    return { index: Math.min(first, rows.length - 1), reason: { code: 'hdrGuess', params: {} } };
  };

  // ---------- 3. Build a table from one sheet ----------
  var TOTAL_RE = /^(grand\s*total|sub\s*-?\s*total|totals?|sum|الإجمالي|الاجمالي|إجمالي|اجمالي|المجموع|مجموع)(?=$|[\s:\-–(])/i;
  P.isTotalLabel = function (s) { return TOTAL_RE.test(U.normalizeDigits(s).replace(/[:\-–]+$/, '').trim()); };

  // opts: {headerIndex, dateOrders: {colName: 'DMY'|'MDY'}, roles: {colName: role}}
  P.buildTable = function (fileName, sheet, opts) {
    opts = opts || {};
    var rows = sheet.rows;
    var hIdx = opts.headerIndex != null ? opts.headerIndex : P.detectHeader(rows).index;
    var header = rows[hIdx] || [];
    var excelRow = function (i) { return (sheet.r0 || 0) + i + 1; };

    // Column count: header width or widest data row.
    var ncol = header.length;
    for (var i = hIdx + 1; i < rows.length; i++) if (rows[i] && rows[i].length > ncol) ncol = rows[i].length;
    var columns = [], seen = {};
    for (var c = 0; c < ncol; c++) {
      var name = cellText(header[c]).replace(/\s+/g, ' ');
      var hasData = false;
      for (i = hIdx + 1; i < rows.length && !hasData; i++) if (rows[i] && rows[i][c] && cellText(rows[i][c]) !== '') hasData = true;
      if (!name && !hasData) continue;
      var letter = U.colLetter((sheet.c0 || 0) + c);
      var generated = !name;
      if (!name) name = letter;
      var base = name, n = 2;
      while (seen[U.normName(name)]) { name = base + ' (' + n + ')'; n++; }
      seen[U.normName(name)] = true;
      columns.push({ key: 'c' + c, idx: c, name: name, letter: letter, generatedName: generated });
    }
    var headerNorm = columns.map(function (col) { return U.normName(cellText(header[col.idx])); });

    var records = [], issues = { totalRows: [], repeatedHeaders: [], unreadable: [], emptyRows: 0 };
    for (i = hIdx + 1; i < rows.length; i++) {
      var row = rows[i];
      if (!row || !row.some(function (x) { return x && cellText(x) !== ''; })) { issues.emptyRows++; continue; }
      // repeated header
      var same = 0, nonEmpty = 0;
      columns.forEach(function (col, j) {
        var t = cellText(row[col.idx]);
        if (t !== '') { nonEmpty++; if (headerNorm[j] && U.normName(t) === headerNorm[j]) same++; }
      });
      if (nonEmpty > 0 && same / nonEmpty >= 0.7 && same >= 2) { issues.repeatedHeaders.push({ row: excelRow(i) }); continue; }
      // total row: a text cell among the first few filled cells says Total/الإجمالي
      var firstTexts = [];
      for (var q = 0; q < columns.length && firstTexts.length < 3; q++) {
        var tt = cellText(row[columns[q].idx]);
        if (tt !== '') firstTexts.push(tt);
      }
      if (firstTexts.some(function (t) { return P.isTotalLabel(t); })) {
        issues.totalRows.push({ row: excelRow(i), label: firstTexts.filter(P.isTotalLabel)[0], cells: row });
        continue;
      }
      records.push({ row: excelRow(i), cells: row });
    }

    var table = {
      id: opts.id || U.uid('t'), file: fileName, sheet: sheet.name, headerIndex: hIdx, headerRow: excelRow(hIdx),
      columns: columns, records: records, issues: issues, rawRowCount: rows.length
    };
    P.typeColumns(table, opts);
    // Value of excluded total rows per amount column, to show their effect.
    issues.totalRows.forEach(function (t) {
      t.values = {};
      table.columns.forEach(function (col) {
        if (col.numeric) { var p = U.parseNumber(rawValue(t.cells[col.idx])); if (p) t.values[col.key] = p.value; }
      });
      delete t.cells;
    });
    P.describeGrain(table);
    return table;
  };

  function rawValue(cell) {
    if (!cell) return null;
    if (cell.t === 'n') return cell.v;
    if (cell.t === 'b') return cell.v ? 1 : 0;
    return cell.v;
  }

  // ---------- 4. Column types ----------
  var ROLE_ORDER = ['id', 'date', 'amount', 'quantity', 'percent', 'number', 'currency', 'category', 'text'];
  P.ROLES = ROLE_ORDER;

  P.typeColumns = function (table, opts) {
    opts = opts || {};
    var recs = table.records;
    table.columns.forEach(function (col) {
      var concepts = U.conceptsOf(col.name);
      var st = { blank: 0, num: 0, dateSerialFmt: 0, dateStr: 0, ambiguous: 0, dmyOnly: 0, mdyOnly: 0, text: 0, err: 0, leadZero: 0, pctFmt: 0, pctStr: 0, total: 0, ints: 0, curr: 0, d: 0 };
      var distinct = {};
      recs.forEach(function (r) {
        var cell = r.cells[col.idx];
        var t = cellText(cell);
        if (!cell || t === '') { st.blank++; return; }
        st.total++;
        distinct[t] = (distinct[t] || 0) + 1;
        if (cell.t === 'e') { st.err++; return; }
        if (cell.t === 'd') { st.d++; return; }
        if (cell.t === 'n') {
          if (U.isDateFormat(cell.z)) st.dateSerialFmt++;
          else { st.num++; if (Number.isInteger(cell.v)) st.ints++; if (/%/.test(cell.z || '')) st.pctFmt++; }
          if (cell.w && U.hasLeadingZero(cell.w)) st.leadZero++;
          return;
        }
        if (cell.t === 'b') { st.text++; return; }
        var s = String(cell.v);
        if (U.hasLeadingZero(s)) st.leadZero++;
        var dp = U.parseDateString(s);
        if (dp) { st.dateStr++; if (dp.ambiguous) st.ambiguous++; if (dp.onlyDMY) st.dmyOnly++; if (dp.onlyMDY) st.mdyOnly++; return; }
        var np = U.parseNumber(s);
        if (np) { st.num++; if (Number.isInteger(np.value)) st.ints++; if (np.percent) st.pctStr++; return; }
        if (U.CURRENCY_CODES.indexOf(U.normalizeDigits(s).toUpperCase()) >= 0) st.curr++;
        st.text++;
      });
      var n = st.total || 1;
      var nDistinct = Object.keys(distinct).length;
      var dateShare = (st.dateSerialFmt + st.dateStr + st.d) / n;
      var numShare = st.num / n;
      var role;
      var isIdName = concepts.indexOf('code') >= 0 && concepts.indexOf('amount') < 0 && concepts.indexOf('qty') < 0 && concepts.indexOf('date') < 0 && !/number of|عدد/.test(U.normName(col.name));
      if (opts.roles && opts.roles[col.name]) role = opts.roles[col.name];
      else if (dateShare >= 0.8 && (st.dateSerialFmt + st.dateStr + st.d) > 0) role = 'date';
      else if (concepts.indexOf('date') >= 0 && numShare >= 0.8 && allSerialish(recs, col)) role = 'date';
      else if (st.leadZero > 0 && (st.num + st.text) / n >= 0.8) role = 'id';
      else if (isIdName && (numShare >= 0.5 || st.text > 0)) role = 'id';
      else if (concepts.indexOf('currency') >= 0 || (st.curr / n >= 0.8)) role = 'currency';
      else if (numShare >= 0.8) {
        if (concepts.indexOf('percent') >= 0 || st.pctFmt + st.pctStr >= st.num * 0.8) role = 'percent';
        else if (concepts.indexOf('qty') >= 0) role = 'quantity';
        else if (concepts.indexOf('amount') >= 0 || concepts.indexOf('balance') >= 0) role = 'amount';
        else role = 'number';
      } else if (nDistinct <= Math.max(60, n * 0.5) || concepts.indexOf('status') >= 0 || concepts.indexOf('name') >= 0) role = 'category';
      else role = 'text';

      col.role = role;
      col.numeric = ['amount', 'quantity', 'percent', 'number'].indexOf(role) >= 0;
      col.isBalance = col.numeric && concepts.indexOf('balance') >= 0;
      col.concepts = concepts;
      col.stats = { filled: st.total, blank: st.blank, distinct: nDistinct };
      col.dateOrder = (opts.dateOrders && opts.dateOrders[col.name]) || null;
      col.needsDateOrder = false;
      col.percentPoints = false;
      if (role === 'date' && st.dateStr > 0 && !col.dateOrder) {
        if (st.dmyOnly > 0 && st.mdyOnly === 0) col.dateOrder = 'DMY';
        else if (st.mdyOnly > 0 && st.dmyOnly === 0) col.dateOrder = 'MDY';
        else if (st.ambiguous > 0) col.needsDateOrder = true;
      }
      convertColumn(table, col);
    });
  };

  function allSerialish(recs, col) {
    var ok = 0, n = 0;
    recs.forEach(function (r) { var c = r.cells[col.idx]; if (c && c.t === 'n') { n++; if (c.v > 20000 && c.v < 80000) ok++; } });
    return n > 0 && ok / n >= 0.9;
  }

  // Typed values: record.v[key] = number | string | null; record.bad[key] = original text if unreadable.
  function convertColumn(table, col) {
    var unreadable = [];
    var pctVals = [];
    table.records.forEach(function (r) {
      if (!r.v) { r.v = {}; r.bad = {}; }
      var cell = r.cells[col.idx];
      var t = cellText(cell);
      var val = null;
      delete r.bad[col.key];
      if (!cell || t === '') { r.v[col.key] = null; return; }
      if (cell.t === 'e') { r.bad[col.key] = t; r.v[col.key] = null; unreadable.push({ row: r.row, text: t }); return; }
      switch (col.role) {
        case 'id':
          // keep codes as text exactly as shown, e.g. 001
          val = U.normalizeDigits(cell.t === 'n' ? (cell.w != null ? cell.w : String(cell.v)) : String(cell.v));
          break;
        case 'date':
          if (cell.t === 'n') val = U.dayFromSerial(cell.v);
          else if (cell.t === 'd') { var dt = new Date(cell.v); val = isNaN(dt) ? null : Math.floor(dt.getTime() / 86400000); }
          else {
            var dp = U.parseDateString(String(cell.v), col.dateOrder);
            if (dp && dp.day != null) val = dp.day;
            else if (dp && dp.ambiguous) { val = null; r.bad[col.key] = '?' + t; return void (r.v[col.key] = null); }
          }
          if (val == null) { r.bad[col.key] = t; unreadable.push({ row: r.row, text: t }); }
          break;
        case 'amount': case 'quantity': case 'number': case 'percent':
          if (cell.t === 'n') val = cell.v;
          else if (cell.t === 'b') val = cell.v ? 1 : 0;
          else { var np = U.parseNumber(String(cell.v)); if (np) val = np.value; }
          if (val == null) { r.bad[col.key] = t; unreadable.push({ row: r.row, text: t }); }
          else if (col.role === 'percent') pctVals.push(val);
          break;
        case 'currency':
          val = U.normalizeDigits(String(cell.v)).toUpperCase().replace(/^ر\.?\s?س\.?$|^ريال$/, 'SAR');
          break;
        default:
          val = cell.t === 'n' ? (cell.w != null ? String(cell.w) : String(cell.v)) : String(cell.v).trim();
      }
      r.v[col.key] = val;
    });
    // Percent written as 45 rather than 0.45: convert to fractions.
    if (col.role === 'percent' && pctVals.length && pctVals.every(function (v) { return Math.abs(v) > 1.5 || v === 0; }) && pctVals.some(function (v) { return Math.abs(v) > 1.5; })) {
      col.percentPoints = true;
      table.records.forEach(function (r) { if (r.v[col.key] != null) r.v[col.key] = r.v[col.key] / 100; });
    }
    col.unreadable = unreadable;
  }

  // Recompute types after the user changes a role or a date order.
  P.retype = function (table, colName, change) {
    var col = table.columns.filter(function (c) { return c.name === colName; })[0];
    if (!col) return;
    if (change.role) { col.role = change.role; col.numeric = ['amount', 'quantity', 'percent', 'number'].indexOf(change.role) >= 0; col.userRole = true; }
    if (change.dateOrder) { col.dateOrder = change.dateOrder; col.needsDateOrder = false; }
    convertColumn(table, col);
    P.describeGrain(table);
  };

  // ---------- 5. What does one row represent? ----------
  P.describeGrain = function (table) {
    var n = table.records.length;
    var ids = table.columns.filter(function (c) { return c.role === 'id'; });
    var info = { code: 'grainNoId', params: { n: n } };
    if (!n) { table.grain = { code: 'grainEmpty', params: {} }; return; }
    function counts(keys) {
      var m = {};
      table.records.forEach(function (r) {
        var k = keys.map(function (c) { return r.v[c.key]; });
        if (k.some(function (x) { return x == null; })) return;
        k = k.join('\u0001');
        m[k] = (m[k] || 0) + 1;
      });
      return m;
    }
    var ranked = ids.slice().sort(function (a, b) { return conceptRank(a) - conceptRank(b); });
    var unique = null, repeating = null;
    ranked.forEach(function (c) {
      var m = counts([c]), keys = Object.keys(m).length;
      c.stats.uniqueKeys = keys;
      c.stats.isUnique = keys > 0 && keys === c.stats.filled;
      if (c.stats.isUnique && !unique) unique = c;
      if (!c.stats.isUnique && keys > 0 && !repeating) repeating = c;
    });
    if (repeating && (!unique || conceptRank(repeating) < conceptRank(unique))) {
      var m2 = counts([repeating]); var keys2 = Object.keys(m2).length;
      var maxRep = 0; Object.keys(m2).forEach(function (k) { if (m2[k] > maxRep) maxRep = m2[k]; });
      var partner = unique || null;
      if (!partner) {
        var cands = table.columns.filter(function (c) { return c !== repeating && (c.role === 'id' || c.role === 'category' || c.role === 'text' || c.role === 'date'); });
        for (var i = 0; i < cands.length && !partner; i++) {
          var m3 = counts([repeating, cands[i]]), tot = 0;
          Object.keys(m3).forEach(function (k) { tot += m3[k]; });
          if (tot >= n * 0.95 && Object.keys(m3).length === tot) partner = cands[i];
        }
      }
      info = { code: partner ? 'grainLineWithin' : 'grainRepeats', params: { col: repeating.name, partner: partner ? partner.name : '', keys: keys2, n: n, avg: U.round(n / keys2, 1), max: maxRep } };
      table.grainKey = repeating.key; table.entityCol = repeating.key;
    } else if (unique) {
      info = { code: 'grainOnePer', params: { col: unique.name, n: n } };
      table.grainKey = unique.key; table.entityCol = unique.key;
    } else {
      table.grainKey = null; table.entityCol = null;
    }
    table.grain = info;
  };
  function conceptRank(c) {
    var order = ['order', 'ticket', 'payment', 'customer', 'product', 'branch'];
    for (var i = 0; i < order.length; i++) if (c.concepts && c.concepts.indexOf(order[i]) >= 0) return i;
    return 10;
  }

  // Data-quality summary for UI and exports: [{code, count, examples:[{row, text}], impact}]
  P.qualityOf = function (table) {
    var out = [];
    var iss = table.issues;
    if (iss.totalRows.length) {
      var amt = table.columns.filter(function (c) { return c.role === 'amount'; })[0];
      var impact = amt ? iss.totalRows.reduce(function (s, t) { return s + (t.values[amt.key] || 0); }, 0) : null;
      out.push({ code: 'qTotalRows', count: iss.totalRows.length, examples: iss.totalRows.slice(0, 3).map(function (t) { return { row: t.row, text: t.label }; }), impact: impact, impactCol: amt ? amt.name : null });
    }
    if (iss.repeatedHeaders.length) out.push({ code: 'qRepeatedHeader', count: iss.repeatedHeaders.length, examples: iss.repeatedHeaders.slice(0, 3) });
    table.columns.forEach(function (col) {
      if (col.unreadable && col.unreadable.length) out.push({ code: 'qUnreadable', col: col.name, role: col.role, count: col.unreadable.length, examples: col.unreadable.slice(0, 3) });
      if (col.needsDateOrder) {
        var ex = table.records.filter(function (r) { return r.bad[col.key] && r.bad[col.key][0] === '?'; }).slice(0, 3).map(function (r) { return { row: r.row, text: r.bad[col.key].slice(1) }; });
        var cnt = table.records.filter(function (r) { return r.bad[col.key] && r.bad[col.key][0] === '?'; }).length;
        out.push({ code: 'qAmbiguousDate', col: col.name, count: cnt, examples: ex, decision: true });
      }
    });
    return out;
  };

  root.MM = root.MM || {};
  root.MM.P = P;
  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof window !== 'undefined' ? window : globalThis);
