/*
 * Excel export: KPI summary, filtered data with real number/date types, quality notes, detail by dimension.
 * Values stay numbers and dates so calculation can continue in Excel.
 */
(function (root) {
  var U = root.MM.U, I = root.MM.I, D = root.MM.D;
  var XL = {};

  function cell(v, kind) {
    if (v == null || v === '') return null;
    if (kind === 'date') return { t: 'n', v: v + 25569, z: 'yyyy-mm-dd' };      // day number -> Excel serial
    if (kind === 'pct') return { t: 'n', v: v, z: '0.0%' };
    if (kind === 'num') return typeof v === 'number' ? { t: 'n', v: v, z: Number.isInteger(v) ? '#,##0' : '#,##0.00' } : { t: 's', v: String(v) };
    if (kind === 'int') return { t: 'n', v: v, z: '0' };
    return { t: 's', v: String(v) };
  }
  function sheetFrom(rows, widths) {
    var ws = {}, maxC = 0;
    rows.forEach(function (r, R) {
      r.forEach(function (c, C) {
        if (c == null) return;
        ws[root.XLSX.utils.encode_cell({ r: R, c: C })] = c;
        if (C > maxC) maxC = C;
      });
    });
    ws['!ref'] = root.XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, rows.length - 1), c: maxC } });
    if (widths) ws['!cols'] = widths.map(function (w) { return { wch: w }; });
    return ws;
  }
  function S(s) { return cell(s, 'text'); }

  XL.build = function (state, res, lang) {
    var X = root.XLSX, wb = X.utils.book_new();
    var t = function (k, p) { return I.t(lang, k, p); };

    // 1. Summary
    var sum = [[S(t('indicator')), S(t('value')), S(t('unit')), S(t('dateFrom')), S(t('dateTo')), S(t('method'))]];
    res.kpis.forEach(function (k) {
      sum.push([S(I.render(state, k.label, lang)), k.unit.kind === 'percent' ? cell(k.value, 'pct') : cell(k.value == null ? null : U.round(k.value, 6), 'num'), S(I.unitLabel(k.unit, lang)),
        k.period ? cell(k.period.from, 'date') : null, k.period ? cell(k.period.to, 'date') : null, S(I.render(state, k.method, lang))]);
    });
    if (res.perCurrency) res.perCurrency.forEach(function (pc) { sum.push([S(I.render(state, res.kpis[0].label, lang) + ' (' + pc.code + ')'), cell(pc.value, 'num'), S(pc.code)]); });
    if (res.comparison) {
      var c = res.comparison;
      sum.push([]);
      sum.push([S(t('period')), S(t('value')), S(t('unit')), S(t('dateFrom')), S(t('dateTo'))]);
      sum.push([S(t('current')), cell(c.cur.value, 'num'), S(I.unitLabel(res.unit, lang)), cell(c.cur.from, 'date'), cell(c.cur.to, 'date')]);
      sum.push([S(t('previous')), cell(c.prev.value, 'num'), S(I.unitLabel(res.unit, lang)), cell(c.prev.from, 'date'), cell(c.prev.to, 'date')]);
      sum.push([S(t('change')), cell(c.diff, 'num'), S(c.pct == null ? I.t(lang, 'mRatioZero') : ''), null, null]);
      if (c.pct != null) sum.push([S(t('change') + ' %'), cell(c.pct, 'pct')]);
    }
    sum.push([]);
    sum.push([S(t('keyFindings'))]);
    res.insights.forEach(function (ins) { sum.push([S(I.render(state, ins, lang))]); });
    var fl = D.filtersText(state, res, lang);
    if (fl) { sum.push([]); sum.push([S(fl)]); }
    X.utils.book_append_sheet(wb, sheetFrom(sum, [44, 16, 18, 12, 12, 80]), lang === 'ar' ? 'الملخص' : 'Summary');

    // 2. Filtered data with source trace
    var fields = res.fields;
    var head = [S(t('sourceFile')), S(t('sourceSheet')), S(t('sourceRow'))].concat(fields.map(function (f) { return S(I.fieldLabel(state, f.id, lang)); }));
    var data = [head];
    res.allRows.forEach(function (row) {
      var bt = state.tablesById[res.joined.base], bi = row.s[res.joined.base], br = bt.records[bi];
      var srcFile = br.file || bt.file, srcSheet = br.sheet || bt.sheet;
      var line = [S(srcFile), S(srcSheet), cell(br.row, 'int')];
      fields.forEach(function (f) {
        var i = row.s[f.table];
        if (i == null || i < 0) { line.push(i === -2 ? S(I.t(lang, 'conflictValue')) : null); return; }
        var v = state.tablesById[f.table].records[i].v[f.key];
        if (f.role === 'date') line.push(cell(v, 'date'));
        else if (f.role === 'percent') line.push(cell(v, 'pct'));
        else if (f.numeric) line.push(cell(v, 'num'));
        else line.push(S(v));      // ids/codes stay text: 001 keeps its zeros
      });
      data.push(line);
    });
    var ws2 = sheetFrom(data, [24, 16, 8].concat(fields.map(function (f) { return Math.min(30, Math.max(10, String(f.name).length + 4)); })));
    ws2['!autofilter'] = { ref: ws2['!ref'] };
    X.utils.book_append_sheet(wb, ws2, lang === 'ar' ? 'البيانات المفلترة' : 'Filtered data');

    // 3. By dimension
    if (res.byDim) {
      var bh = [S(I.fieldLabel(state, res.dimField.id, lang)), S(t('value')), S(t('share')), S(t('rowsN'))];
      if (res.comparison) bh.push(S(t('previous')), S(t('current')), S(t('change')));
      var bd = [bh];
      res.byDim.items.forEach(function (it) {
        var r = [S(I.valueLabel(state, res.dimField.id, it.value, lang)), cell(it.v, 'num'), cell(it.share, 'pct'), cell(it.count, 'int')];
        if (res.comparison) r.push(cell(it.prev, 'num'), cell(it.cur, 'num'), cell(it.cur - it.prev, 'num'));
        bd.push(r);
      });
      var name = (lang === 'ar' ? 'حسب ' : 'By ') + I.fieldLabel(state, res.dimField.id, lang);
      X.utils.book_append_sheet(wb, sheetFrom(bd, [36, 16, 10, 10, 16, 16, 16]), name.replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31));
    }

    // 4. Quality notes
    var q = [[S(t('note')), S(t('count')), S(t('source')), S(t('rowsN'))]];
    (res.exclusions || []).forEach(function (e, k) {
      q.push([S(D.exclusionTexts(state, res, lang)[k]), cell(e.count, 'int'), S(e.source || ''), S((e.rows || []).join(', '))]);
    });
    state.activeTables.forEach(function (tid) {
      var tb = state.tablesById[tid];
      q.push([S(I.t(lang, 'rowMeans') + ' ' + state.tableLabel(tid) + ': ' + I.t(lang, tb.grain.code, tb.grain.params))]);
    });
    X.utils.book_append_sheet(wb, sheetFrom(q, [90, 10, 34, 30]), lang === 'ar' ? 'ملاحظات الجودة' : 'Quality notes');

    wb.Workbook = { Views: [{ RTL: lang === 'ar' }] };
    wb.Props = { Title: I.t(lang, 'appTitle'), Company: 'Modern Mills' };
    return wb;
  };

  XL.download = function (state, res, lang) {
    var wb = XL.build(state, res, lang);
    var name = root.MM.X.fileName(lang, 'xlsx');
    root.XLSX.writeFile(wb, name, { compression: true });
    return name;
  };

  root.MM = root.MM || {};
  root.MM.XL = XL;
})(typeof window !== 'undefined' ? window : globalThis);
