/*
 * PDF report: a print-ready HTML page saved through the browser's "Save as PDF".
 * The browser writes real, selectable and searchable Arabic text with correct shaping.
 */
(function (root) {
  var B = root.MM.BRAND, U = root.MM.U, I = root.MM.I, D = root.MM.D, C = root.MM.C;
  var R = {};
  var esc = U.escapeHtml;

  R.html = function (state, res, lang) {
    var rtl = lang === 'ar', t = function (k, p) { return I.t(lang, k, p); };
    var bodyFont = rtl ? B.fonts.uiStackArabic : 'Arial, ' + B.fonts.uiStackLatin;
    var headFont = rtl ? B.fonts.uiHeadArabic : B.fonts.uiHeadLatin;
    var m = res.measure.field ? I.fieldLabel(state, res.measure.field.id, lang) : t('rowsWord');
    var title = t('coverTitle') + ': ' + m;
    var range = res.range ? I.fmtRange(res.range.from, res.range.to, lang) : '';
    var css = B.cssVariables() + '@page{size:A4;margin:16mm 14mm 18mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'body{margin:0;font-family:' + bodyFont + ';color:' + B.role.body + ';font-size:10.5pt;line-height:' + (rtl ? 1.75 : 1.5) + '}' +
      'h1,h2,h3{font-family:' + headFont + ';color:' + B.role.title + ';margin:0 0 6pt;line-height:1.3}h1{font-size:22pt}h2{font-size:14pt;margin-top:16pt;break-after:avoid;border-bottom:1.5pt solid ' + B.c('gold') + ';padding-bottom:3pt}' +
      '.meta{color:' + B.role.secondary + ';font-size:9.5pt}.head{display:flex;justify-content:space-between;align-items:flex-start;gap:16pt;margin-bottom:10pt}.head img{height:42pt}' +
      'ul.f{padding-' + (rtl ? 'right' : 'left') + ':16pt;margin:0}ul.f li{margin:0 0 5pt;break-inside:avoid}' +
      'table{width:100%;border-collapse:collapse;font-size:9.5pt;margin:4pt 0 8pt}thead{display:table-header-group}tr{break-inside:avoid}' +
      'th{background:' + B.c('brown') + ';color:#fff;text-align:start;padding:4pt 6pt;font-weight:bold}td{padding:3.5pt 6pt;border-bottom:.5pt solid ' + B.c('sand') + ';vertical-align:top}' +
      'tbody tr:nth-child(odd) td{background:' + B.c('ivory') + '}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}' +
      '.chart{break-inside:avoid;margin:4pt 0 10pt}.cap{font-size:8.5pt;color:' + B.role.secondary + ';margin:0 0 2pt}.src{font-size:8.5pt;font-style:italic;color:' + B.role.secondary + '}' +
      '.kpis{display:flex;gap:8pt;flex-wrap:wrap;break-inside:avoid}.kpi{flex:1 1 140pt;border:.75pt solid ' + B.c('sand') + ';border-' + (rtl ? 'right' : 'left') + ':3pt solid ' + B.c('gold') + ';background:' + B.c('ivory') + ';padding:6pt 8pt}' +
      '.kpi b{display:block;font-family:' + headFont + ';font-size:15pt;color:' + B.role.title + '}.kpi span{font-size:9pt;color:' + B.role.secondary + '}' +
      '.note{border:.75pt solid ' + B.c('sand') + ';background:' + B.c('cream') + ';padding:6pt 8pt;margin:0 0 6pt;break-inside:avoid;white-space:pre-wrap}' +
      '.ltr{direction:ltr;text-align:left;unicode-bidi:isolate}.rtl{direction:rtl;text-align:right;unicode-bidi:isolate}';

    var h = '<!DOCTYPE html><html lang="' + (rtl ? 'ar' : 'en') + '" dir="' + (rtl ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><title>' + esc(root.MM.X.fileName(lang, 'pdf').replace(/\.pdf$/, '')) + '</title><style>' + css + '</style></head><body>';
    h += '<div class="head"><div><h1>' + esc(title) + '</h1><div class="meta">' + esc([range, D.filtersText(state, res, lang), t('preparedOn', { d: U.fmtDay(Math.floor(Date.now() / 86400000), lang) })].filter(Boolean).join(' · ')) + '</div></div>' +
      '<img src="' + root.MM.ASSETS.logo + '" alt="Modern Mills"></div>';

    h += '<h2>' + esc(t('keyFindings')) + '</h2><ul class="f">';
    res.insights.forEach(function (ins) {
      h += '<li>' + esc(I.render(state, ins, lang)) + (ins.partial ? ' <span class="meta">' + esc(t('iPartial', { days: ins.params.days })) + '</span>' : '') + '</li>';
    });
    h += '</ul>';

    var kv = D.visualData('kpis', state, res, lang);
    h += '<h2>' + esc(t('kpiSlideTitle')) + '</h2><div class="kpis">';
    kv.cards.forEach(function (c) { h += '<div class="kpi"><span>' + esc(c.label) + '</span><b>' + esc(c.value) + '</b><span>' + esc(c.sub) + '</span></div>'; });
    h += '</div><table><thead><tr><th>' + esc(t('indicator')) + '</th><th>' + esc(t('formula')) + '</th></tr></thead><tbody>';
    res.kpis.forEach(function (k) { h += '<tr><td>' + esc(I.render(state, k.label, lang)) + '</td><td>' + esc(I.render(state, k.method, lang)) + '</td></tr>'; });
    h += '</tbody></table>';

    var tr = D.visualData('trend', state, res, lang);
    if (tr) h += '<h2>' + esc(t('trend')) + '</h2><div class="chart"><p class="cap">' + esc(tr.caption) + '</p>' + C.line({ labels: tr.labels, values: tr.values, unit: tr.unit, lang: lang, width: 720, height: 260 }) + '</div>';
    var bd = D.visualData('byDim', state, res, lang);
    if (bd) {
      h += '<h2>' + esc(t('comparisonBy', { d: bd.dimLabel })) + '</h2><div class="chart"><p class="cap">' + esc(bd.caption) + '</p>' + C.bars({ items: bd.items, unit: bd.unit, lang: lang, width: 720 }) + '</div>';
      var all = Object.assign({}, res.byDim);
      var tbl = D.visualData('table', state, res, lang, 0);
      // full table in the report (all rows, header repeats on each printed page)
      var rows = [];
      for (var p = 0; p < tbl.pages; p++) rows = rows.concat(D.visualData('table', state, res, lang, p).rows);
      h += '<table><thead><tr>' + tbl.header.map(function (x, i) { return '<th' + (i ? ' class="n"' : '') + '>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) { return '<tr>' + r.map(function (x, i) { return '<td' + (i ? ' class="n"' : '') + '>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    }
    var cv = D.visualData('byDimChange', state, res, lang);
    if (cv && cv.items.length) h += '<div class="chart"><p class="cap">' + esc(cv.caption) + '</p>' + C.pairs({ items: cv.items, unit: cv.unit, lang: lang, curLabel: cv.curLabel, prevLabel: cv.prevLabel, width: 720 }) + '</div>';

    // Notes in deck order, honouring the per-language decisions.
    var notes = [];
    state.deck.slides.forEach(function (sl) { D.notesFor(state, sl, lang).forEach(function (n) { notes.push(n); }); });
    if (notes.length) {
      h += '<h2>' + esc(t('notes')) + '</h2>';
      notes.forEach(function (n) { h += '<div class="note ' + (n.lang === 'ar' ? 'rtl' : 'ltr') + '" lang="' + n.lang + '">' + esc(n.text) + '</div>'; });
    }

    h += '<h2>' + esc(t('qualitySlideTitle')) + '</h2><ul class="f">';
    D.exclusionTexts(state, res, lang).forEach(function (x) { h += '<li>' + esc(x) + '</li>'; });
    res.joined.tables.forEach(function (tid) { var tb = state.tablesById[tid]; h += '<li>' + esc(state.tableLabel(tid) + ': ' + I.t(lang, tb.grain.code, tb.grain.params)) + '</li>'; });
    h += '</ul>';
    var srcs = [];
    res.joined.tables.forEach(function (tid) { var tb = state.tablesById[tid]; (tb.appended ? tb.appended.map(function (id) { return state.tablesById[id]; }) : [tb]).forEach(function (x) { srcs.push(x.file + ' › ' + x.sheet + ' (' + t('headerRowN', { n: x.headerRow }) + ')'); }); });
    h += '<p class="src">' + esc(t('sourceLine', { s: srcs.join(rtl ? '؛ ' : '; ') })) + '</p>';
    h += '</body></html>';
    return h;
  };

  // Opens the print dialog for one language. Resolves after the dialog closes.
  R.print = function (state, res, lang) {
    return new Promise(function (resolve) {
      var old = document.getElementById('mm-print-frame');
      if (old) old.remove();
      var f = document.createElement('iframe');
      f.id = 'mm-print-frame';
      f.setAttribute('aria-hidden', 'true');
      f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-10px;top:-10px';
      document.body.appendChild(f);
      var doc = f.contentWindow.document;
      doc.open(); doc.write(R.html(state, res, lang)); doc.close();
      var name = root.MM.X.fileName(lang, 'pdf').replace(/\.pdf$/, '');
      var oldTitle = document.title;
      setTimeout(function () {
        document.title = name;
        try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* ignore */ }
        setTimeout(function () { document.title = oldTitle; resolve(name + '.pdf'); }, 400);
      }, 250);
    });
  };

  root.MM = root.MM || {};
  root.MM.R = R;
})(typeof window !== 'undefined' ? window : globalThis);
