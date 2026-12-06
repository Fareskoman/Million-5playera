/* App controller: steps, events, rendering. All state lives in memory on this computer. */
(function () {
  var MM = window.MM, U = MM.U, I = MM.I, P = MM.P, M = MM.M, A = MM.A, C = MM.C, D = MM.D, X = MM.X, XL = MM.XL, R = MM.R, B = MM.BRAND;
  var esc = U.escapeHtml;
  var state = M.newState();
  var res = null;
  var ui = { step: 'files', sel: null, slideSel: null, editLang: 'ar', formats: { pptx: true, pdf: true, xlsx: true }, log: [], pendingPdf: [], showUnmatched: {}, appendDecisions: {}, baseUser: false };
  var queue = [], pumping = false;
  window.MMApp = { state: state, ui: ui, get result() { return res; } }; // for testing in the browser console

  function L() { return state.uiLang; }
  function t(k, p) { return I.t(L(), k, p); }
  var $ = function (id) { return document.getElementById(id); };

  // ---------- brand CSS variables ----------
  var st = document.createElement('style'); st.textContent = B.cssVariables(); document.head.appendChild(st);

  // ---------- installed fonts (no web fonts are used) ----------
  function fontInstalled(name, sample) {
    var c = document.createElement('canvas').getContext('2d'), s = sample || 'Modern Mills 0123456789 WMQ', hit = false;
    ['monospace', 'serif', 'sans-serif'].forEach(function (base) {
      c.font = '40px ' + base; var w0 = c.measureText(s).width;
      c.font = '40px "' + name + '", ' + base; if (Math.abs(c.measureText(s).width - w0) > 0.5) hit = true;
    });
    return hit;
  }
  MM.fontAvailability = {
    gotham: fontInstalled('Gotham') || fontInstalled('Gotham Bold') || fontInstalled('Gotham Medium'),
    coHeadline: fontInstalled('Co Headline', 'المطاحن الحديثة') || fontInstalled('Co Headline Bold', 'المطاحن الحديثة') || fontInstalled('Co Headline Corp', 'المطاحن الحديثة'),
    tahoma: fontInstalled('Tahoma', 'المطاحن الحديثة abc'), arial: fontInstalled('Arial')
  };

  // ---------- helpers ----------
  function toast(msg, ms) { var el = $('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(function () { el.hidden = true; }, ms || 4500); }
  function busy(on, text) { $('busy').hidden = !on; $('busyText').textContent = text || t('working'); }
  function modal(html) { $('modalBody').innerHTML = html; $('modal').hidden = false; }
  function closeModal() { $('modal').hidden = true; $('modalBody').innerHTML = ''; }
  function sel(name, opts, value, attrs) {
    return '<select ' + (attrs || '') + ' data-name="' + name + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
  }
  function fmtCellPreview(c) { return c == null ? '' : P.cellText(c); }
  function fieldOpts(filter, withNone) {
    var o = withNone ? [['', t('none')]] : [];
    (res ? res.fields : []).filter(filter).forEach(function (f) { o.push([f.id, I.fieldLabel(state, f.id, L()) + '  ·  ' + state.tableLabel(f.table)]); });
    return o;
  }
  function dir(lang) { return lang === 'ar' ? 'rtl' : 'ltr'; }

  // ---------- files ----------
  function addFiles(list) {
    Array.prototype.forEach.call(list, function (file) {
      var entry = { id: U.uid('f'), name: file.name, size: file.size, status: 'loading', stage: { code: 'stReading', p: { pct: 0 }, pct: 0 } };
      state.files.push(entry);
      queue.push({ entry: entry, file: file });
    });
    if (ui.step !== 'files') ui.step = 'files';
    render();
    pump();
  }
  function pump() {
    if (pumping) return;
    var job = queue.shift();
    if (!job) { pumping = false; return; }
    pumping = true;
    var e = job.entry;
    P.readFile(job.file, function (code, info) {
      if (code === 'reading') e.stage = { code: 'stReading', p: { pct: info.pct }, pct: Math.round(info.pct * 0.4) };
      else if (code === 'parsing') e.stage = { code: 'stParsing', p: {}, pct: 50 };
      else if (code === 'sheet') e.stage = { code: 'stSheet', p: { index: info.index, total: info.total, name: info.name }, pct: 55 + Math.round(35 * info.index / info.total) };
      updateProgress(e);
    }).then(function (r) {
      if (!state.files.some(function (f) { return f === e; })) return; // removed meanwhile
      if (r.error) { e.status = 'error'; e.error = r.error; e.detail = r.detail; return; }
      e.stage = { code: 'stBuilding', p: {}, pct: 92 }; updateProgress(e);
      return new Promise(function (ok) { setTimeout(ok, 20); }).then(function () {
        e.kind = r.kind;
        e.sheets = r.sheets.map(function (s, i) {
          var h = P.detectHeader(s.rows);
          var hasRows = s.rows.filter(Boolean).length >= 2;
          return Object.assign(s, { headerIndex: h.index, headerReason: h.reason, roles: {}, dateOrders: {}, use: hasRows && !s.hidden, table: null, idx: i });
        });
        e.status = 'ok';
      });
    }).then(function () {
      rebuild();
      if (e.status === 'ok' && !ui.sel) { var si = e.sheets.findIndex(function (s) { return s.use; }); if (si >= 0) ui.sel = { f: e.id, s: si }; }
      pumping = false;
      render();
      pump();
    }).catch(function (err) {
      e.status = 'error'; e.error = 'errUnknown'; e.detail = String(err && err.message || err);
      pumping = false; render(); pump();
    });
  }
  function updateProgress(e) {
    var el = document.querySelector('[data-prog="' + e.id + '"]');
    if (!el) return;
    el.querySelector('.ptext').textContent = t(e.stage.code, e.stage.p);
    el.querySelector('.progress > div').style.width = (e.stage.pct || 0) + '%';
  }
  function sheetOf(fid, si) { var f = state.files.filter(function (x) { return x.id === fid; })[0]; return f && f.sheets ? { f: f, s: f.sheets[si] } : null; }

  // Build tables, keep decisions, suggest appends and links, recompute.
  function rebuild() {
    state.tables = [];
    state.files.forEach(function (f) {
      if (f.status !== 'ok') return;
      f.sheets.forEach(function (s, i) {
        if (!s.use) return;
        if (!s.table) s.table = P.buildTable(f.name, s, { id: f.id + '_' + i, headerIndex: s.headerIndex, roles: s.roles, dateOrders: s.dateOrders });
        if (s.table.records.length) state.tables.push(s.table);
      });
    });
    state.tablesById = {}; state.tables.forEach(function (x) { state.tablesById[x.id] = x; });
    // appends: keep earlier decisions keyed by member ids
    var sugg = M.suggestAppends(state.tables);
    state.appends = sugg.map(function (g) {
      var key = g.ids.slice().sort().join('|');
      var prev = state.appends.filter(function (a) { return a.key === key; })[0];
      return prev || { key: key, ids: g.ids, accepted: ui.appendDecisions[key] === true };
    });
    M.refreshActive(state);
    // links: keep existing ones, add new suggestions for pairs without one
    var active = state.activeTables.map(function (id) { return state.tablesById[id]; });
    var fresh = M.suggestRelations(active);
    fresh.forEach(function (r) {
      var exists = state.relations.some(function (x) { return (x.childTable === r.childTable && x.parentTable === r.parentTable) || (x.childTable === r.parentTable && x.parentTable === r.childTable); });
      if (!exists) state.relations.push(r);
    });
    state.relations.forEach(function (r) { M.analyzeRelation(r, state.tablesById); });
    if (!ui.baseUser || state.activeTables.indexOf(state.baseTable) < 0) state.baseTable = M.pickBase(state);
    recompute();
  }
  function recompute() {
    if (!state.activeTables.length) { res = null; return; }
    // drop filters on fields that no longer exist is handled by compute
    res = A.compute(state);
    state.fieldIndex = {};
    if (res) res.fields.forEach(function (f) { state.fieldIndex[f.id] = f; });
    if (res && state.deck.slides.length) D.refresh(state, res);
  }

  // ---------- render ----------
  function render() {
    var lang = L();
    document.documentElement.lang = lang; document.documentElement.dir = dir(lang);
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = t(el.getAttribute('data-t')); });
    $('uiLang').value = lang;
    var ex = $('exportLang'); ex.value = state.exportLang; ex.options[2].textContent = t('langBoth');
    var steps = [['files', 'stepFiles', true], ['links', 'stepLinks', state.tables.length > 0], ['analysis', 'stepAnalysis', !!res], ['deck', 'stepDeck', !!res], ['export', 'stepExport', !!res]];
    $('steps').innerHTML = steps.map(function (s) { return '<button data-act="step" data-step="' + s[0] + '"' + (ui.step === s[0] ? ' class="on"' : '') + (s[2] ? '' : ' disabled') + '>' + esc(t(s[1])) + '</button>'; }).join('');
    var y = window.scrollY;
    var html = ui.step === 'files' ? viewFiles() : ui.step === 'links' ? viewLinks() : ui.step === 'analysis' ? viewAnalysis() : ui.step === 'deck' ? viewDeck() : viewExport();
    $('main').innerHTML = html;
    window.scrollTo(0, y);
  }

  // ---------- step 1: files ----------
  function viewFiles() {
    var h = '';
    var empty = !state.files.length;
    h += '<div class="drop' + (empty ? '' : ' compact') + '" data-act="pick-files" id="dropZone">' +
      (empty ? '<h2>' + esc(t('dropTitle')) + '</h2><p class="muted">' + esc(t('dropSub')) + '</p><button class="btn primary">' + esc(t('chooseFiles')) + '</button><p class="small muted" style="margin-top:14px">' + esc(t('emptyWorkspace')) + ' · ' + esc(t('offlineNote')) + '</p>'
        : '<strong>' + esc(t('dropTitle')) + '</strong><button class="btn">' + esc(t('addMore')) + '</button><span class="small muted">' + esc(t('offlineNote')) + '</span>') + '</div>';
    if (empty) return h;
    h += '<div class="grid2" style="margin-top:16px"><div>';
    state.files.forEach(function (f) {
      h += '<div class="file' + (f.status === 'error' ? ' err' : '') + '"><div class="file-head"><span class="name">' + esc(f.name) + '</span><span class="spacer"></span><span class="small muted nowrap">' + U.fmtNum(f.size / 1024, 0) + ' KB</span>' +
        '<button class="btn small" data-act="remove-file" data-id="' + f.id + '">' + esc(t('remove')) + '</button></div>';
      if (f.status === 'loading') h += '<div class="sheet" data-prog="' + f.id + '" style="display:block"><div class="ptext small">' + esc(t(f.stage.code, f.stage.p)) + '</div><div class="progress"><div style="width:' + (f.stage.pct || 0) + '%"></div></div></div>';
      if (f.status === 'error') h += '<div class="sheet" style="display:block"><span class="badge bad">' + esc(t('fileFailed')) + '</span> ' + esc(t(f.error)) + ' <span class="small muted">' + esc(t('otherFilesOk')) + '</span></div>';
      if (f.status === 'ok') f.sheets.forEach(function (s, i) {
        var on = ui.sel && ui.sel.f === f.id && ui.sel.s === i;
        var n = s.table ? s.table.records.length : s.rows.filter(Boolean).length;
        h += '<div class="sheet' + (on ? ' sel' : '') + '" data-act="sel-sheet" data-f="' + f.id + '" data-s="' + i + '"><input type="checkbox" data-act="use-sheet" data-f="' + f.id + '" data-s="' + i + '"' + (s.use ? ' checked' : '') + ' title="' + esc(t('useSheet')) + '"><span class="sname">' + esc(s.name) + '</span>' +
          (s.hidden ? '<span class="badge">' + esc(t('hiddenSheet')) + '</span>' : '') + '<span class="small muted nowrap">' + esc(t('rowsCount', { n: U.fmtNum(n) })) + '</span></div>';
      });
      h += '</div>';
    });
    h += '</div><div>' + viewSheetDetail() + '</div></div>';
    if (state.tables.length) h += '<div class="row" style="justify-content:flex-end"><button class="btn primary" data-act="step" data-step="' + (state.tables.length > 1 ? 'links' : 'analysis') + '">' + esc(t(state.tables.length > 1 ? 'continueLinks' : 'continueAnalysis')) + '</button></div>';
    return h;
  }

  function viewSheetDetail() {
    if (!ui.sel) return '';
    var x = sheetOf(ui.sel.f, ui.sel.s); if (!x || !x.s) return '';
    var f = x.f, s = x.s, lang = L();
    var tb = s.table || P.buildTable(f.name, s, { id: f.id + '_' + ui.sel.s, headerIndex: s.headerIndex, roles: s.roles, dateOrders: s.dateOrders });
    s.table = tb;
    var h = '<div class="card"><div class="section-title"><h3>' + esc(f.name) + ' › ' + esc(s.name) + '</h3><label class="row small"><input type="checkbox" data-act="use-sheet" data-f="' + f.id + '" data-s="' + ui.sel.s + '"' + (s.use ? ' checked' : '') + '> ' + esc(t('useSheet')) + '</label></div>';
    // header row
    var opts = [];
    for (var r = 0; r < Math.min(s.rows.length, 30); r++) {
      if (!s.rows[r]) continue;
      var prev = s.rows[r].filter(Boolean).slice(0, 4).map(fmtCellPreview).join(' | ');
      opts.push([r, t('headerRowN', { n: (s.r0 || 0) + r + 1 }) + ' — ' + prev.slice(0, 70)]);
    }
    h += '<div class="field"><label>' + esc(t('headerRow')) + sel('header-row', opts, s.headerIndex, 'data-f="' + f.id + '" data-s="' + ui.sel.s + '"') + '</label><div class="small muted">' + esc(t(s.headerReason.code, s.headerReason.params)) + '</div></div>';
    // grain
    h += '<div class="note-box info"><strong>' + esc(t('rowMeans')) + '</strong> ' + esc(t(tb.grain.code, tb.grain.params)) + '</div>';
    // quality
    var q = P.qualityOf(tb);
    h += '<h4>' + esc(t('quality')) + '</h4>';
    if (!q.length) h += '<p class="small muted">' + esc(t('noIssues')) + '</p>';
    q.forEach(function (it) {
      var role = it.role ? t('role_' + it.role) : '';
      var ex = (it.examples || []).map(function (e) { return t('excelRow') + ' ' + e.row + (e.text ? ': «' + e.text + '»' : ''); }).join(' · ');
      h += '<div class="note-box' + (it.decision ? '' : ' info') + '">' + esc(t(it.code, { count: U.fmtNum(it.count), col: it.col, role: role, ex: (it.examples || []).map(function (e) { return e.text; }).join('، ') }));
      if (it.code === 'qTotalRows' && it.impact != null) h += ' ' + esc(t('qTotalImpact', { col: it.impactCol, v: U.fmtNum(it.impact) }));
      if (it.decision) h += ' <button class="btn small" data-act="date-order" data-col="' + esc(it.col) + '" data-order="DMY">' + esc(t('dmy')) + '</button> <button class="btn small" data-act="date-order" data-col="' + esc(it.col) + '" data-order="MDY">' + esc(t('mdy')) + '</button>';
      if (ex) h += '<div class="small muted">' + esc(t('examples')) + ': ' + esc(ex) + '</div>';
      h += '</div>';
    });
    tb.columns.filter(function (c) { return c.role === 'date' && c.dateOrder && !c.needsDateOrder; }).forEach(function (c) {
      h += '<div class="small muted">«' + esc(c.name) + '»: ' + esc(t(c.dateOrder === 'DMY' ? 'dmy' : 'mdy')) + ' <button class="btn link small" data-act="date-order" data-col="' + esc(c.name) + '" data-order="' + (c.dateOrder === 'DMY' ? 'MDY' : 'DMY') + '">' + esc(t(c.dateOrder === 'DMY' ? 'mdy' : 'dmy')) + '</button></div>';
    });
    // sample
    var excl = {}; tb.issues.totalRows.forEach(function (x) { excl[x.row] = 1; }); tb.issues.repeatedHeaders.forEach(function (x) { excl[x.row] = 1; });
    var badRows = {}; tb.records.forEach(function (rc) { if (Object.keys(rc.bad).length) badRows[rc.row] = rc.bad; });
    var from = Math.max(0, s.headerIndex - 3), to = Math.min(s.rows.length, s.headerIndex + 13);
    var cols = tb.columns;
    h += '<h4>' + esc(t('sample')) + '</h4><div class="tbl-wrap sample"><table class="t"><thead><tr><th>' + esc(t('excelRow')) + '</th>' + cols.map(function (c) { return '<th>' + esc(c.letter) + '</th>'; }).join('') + '</tr></thead><tbody>';
    for (var i = from; i < to; i++) {
      var row = s.rows[i], rn = (s.r0 || 0) + i + 1;
      var cls = i < s.headerIndex ? 'skip' : i === s.headerIndex ? 'hdr' : excl[rn] ? 'excl' : '';
      h += '<tr class="' + cls + '"><td class="rn">' + rn + '</td>' + cols.map(function (c) {
        var cell = row ? row[c.idx] : null, txt = fmtCellPreview(cell);
        var bad = badRows[rn] && badRows[rn][c.key];
        if (txt === '' && i > s.headerIndex) return '<td class="blank">' + esc(t('blankVsZero')) + '</td>';
        return '<td' + (bad ? ' class="bad"' : '') + ' dir="auto">' + esc(txt) + '</td>';
      }).join('') + '</tr>';
    }
    h += '</tbody></table></div>';
    // columns
    h += '<h4 style="margin-top:14px">' + esc(t('columns')) + '</h4><div class="tbl-wrap"><table class="t"><thead><tr><th></th><th>' + esc(t('columns')) + '</th><th>' + esc(t('colType')) + '</th><th>' + esc(t('filled')) + ' / ' + esc(t('blanks')) + '</th><th>' + esc(t('examples')) + '</th><th>' + esc(t('displayName')) + ' (' + esc(t('displayAr')) + ')</th><th>' + esc(t('displayName')) + ' (' + esc(t('displayEn')) + ')</th></tr></thead><tbody>';
    cols.forEach(function (c) {
      var exv = [], k = 0;
      while (exv.length < 2 && k < tb.records.length) { var v = tb.records[k].v[c.key]; if (v != null) exv.push(c.role === 'date' ? U.isoDay(v) : c.role === 'percent' ? U.fmtPct(v) : typeof v === 'number' ? U.fmtNum(v) : v); k++; }
      var lk = 'f:' + U.normName(c.name), lab = state.labels[lk] || {};
      h += '<tr><td class="rn">' + esc(c.letter) + '</td><td dir="auto"><strong>' + esc(c.name) + '</strong></td><td>' + sel('col-role', P.ROLES.map(function (r) { return [r, t('role_' + r)]; }), c.role, 'data-col="' + esc(c.name) + '"') + '</td>' +
        '<td class="small nowrap">' + U.fmtNum(c.stats.filled) + ' / ' + U.fmtNum(c.stats.blank) + '</td><td class="small" dir="auto">' + esc(exv.join(' · ')) + '</td>' +
        '<td><input type="text" dir="rtl" data-label="' + esc(lk) + '" data-lang="ar" value="' + esc(lab.ar || '') + '" placeholder="' + esc(c.name) + '"></td><td><input type="text" dir="ltr" data-label="' + esc(lk) + '" data-lang="en" value="' + esc(lab.en || '') + '" placeholder="' + esc(c.name) + '"></td></tr>';
    });
    h += '</tbody></table></div></div>';
    return h;
  }

  // ---------- step 2: links ----------
  function viewLinks() {
    var lang = L(), h = '<div class="card soft"><p style="margin:0">' + esc(t('linksIntro')) + '</p></div>';
    // appends
    state.appends.forEach(function (a, i) {
      h += '<div class="card"><h3>' + esc(t('appendTitle')) + '</h3><p class="muted">' + esc(t('appendDesc')) + '</p><ul class="plain">' +
        a.ids.map(function (id) { var x = state.tablesById[id]; return '<li><bdi>' + esc(x.file + ' › ' + x.sheet) + '</bdi> — ' + esc(t('rowsCount', { n: U.fmtNum(x.records.length) })) + '</li>'; }).join('') + '</ul>' +
        (a.accepted ? '<span class="badge ok">' + esc(t('relAccepted')) + '</span> <button class="btn small" data-act="append" data-i="' + i + '" data-v="0">' + esc(t('appendUndo')) + '</button>'
          : '<button class="btn primary" data-act="append" data-i="' + i + '" data-v="1">' + esc(t('appendDo')) + '</button>') + '</div>';
    });
    // base table
    if (state.activeTables.length > 1) {
      h += '<div class="card"><div class="field"><label>' + esc(t('baseTable')) + sel('base', state.activeTables.map(function (id) { return [id, state.tableLabel(id)]; }), state.baseTable) + '</label><div class="small muted">' + esc(t('baseHelp')) + '</div></div></div>';
    }
    if (!state.relations.length && state.activeTables.length > 1) h += '<div class="note-box info">' + esc(t('noRelations')) + '</div>';
    state.relations.forEach(function (r) { h += viewRelation(r); });
    // manual link
    if (state.activeTables.length > 1) {
      var tOpts = state.activeTables.map(function (id) { return [id, state.tableLabel(id)]; });
      ui.ml = ui.ml || {};
      var mc = ui.ml.c || state.activeTables[0], mp = ui.ml.p || state.activeTables[1];
      var colOpts = function (tid) { return state.tablesById[tid].columns.map(function (c) { return [c.key, c.name]; }); };
      h += '<div class="card"><h3>' + esc(t('manualLink')) + '</h3><div class="controls">' +
        '<label>' + esc(t('from')) + sel('ml-c', tOpts, mc) + '</label><label>' + esc(t('relFields')) + sel('ml-cc', colOpts(mc), ui.ml.cc) + '</label>' +
        '<label>' + esc(t('to')) + sel('ml-p', tOpts, mp) + '</label><label>' + esc(t('relFields')) + sel('ml-pc', colOpts(mp), ui.ml.pc) + '</label></div>' +
        '<div class="row" style="margin-top:10px"><button class="btn" data-act="ml-add">' + esc(t('add')) + '</button></div></div>';
    }
    // impact
    if (res && state.relations.some(function (r) { return r.status === 'accepted'; })) {
      var imp = M.joinImpact(state, res.joined);
      h += '<div class="card"><h3>' + esc(t('impactTitle')) + '</h3><p>' + esc(t('impactRows', { a: U.fmtNum(imp.baseRows), b: U.fmtNum(imp.joinedRows) })) + '</p><ul class="plain">' +
        imp.totals.map(function (x) { return '<li>' + esc(t(x.naive !== x.kept ? 'impactTotal' : 'impactSame', { col: x.col, t: state.tableLabel(x.table), kept: U.fmtNum(x.kept), naive: U.fmtNum(x.naive) })) + '</li>'; }).join('') + '</ul></div>';
    }
    h += '<div class="row" style="justify-content:flex-end"><button class="btn primary" data-act="step" data-step="analysis">' + esc(t('continueAnalysis')) + '</button></div>';
    return h;
  }

  function viewRelation(r) {
    var c = r.check, child = state.tablesById[r.childTable], parent = state.tablesById[r.parentTable];
    var cl = state.tableLabel(r.childTable), pl = state.tableLabel(r.parentTable);
    var badge = r.status === 'accepted' ? '<span class="badge ok">' + esc(t('relAccepted')) + '</span>' : r.status === 'rejected' ? '<span class="badge">' + esc(t('relRejected')) + '</span>' : '<span class="badge gold">' + esc(t('relProposed')) + '</span>';
    var h = '<div class="card" data-rel="' + r.id + '"><div class="section-title"><h3>' + esc(t('relTitle')) + '</h3>' + badge + '</div><p>' + esc(t('relDesc', { child: cl, parent: pl })) + '</p>';
    h += '<div class="controls">';
    r.childCols.forEach(function (ck, k) {
      h += '<label>' + esc(t('relChildKey', { t: cl })) + sel('rel-col', child.columns.map(function (x) { return [x.key, x.name]; }), ck, 'data-rel="' + r.id + '" data-side="c" data-k="' + k + '"') + '</label>';
      h += '<label>' + esc(t('relParentKey', { t: pl })) + sel('rel-col', parent.columns.map(function (x) { return [x.key, x.name]; }), r.parentCols[k], 'data-rel="' + r.id + '" data-side="p" data-k="' + k + '"') + '</label>';
    });
    h += '</div><div class="row" style="margin:6px 0"><button class="btn small" data-act="rel-add-col" data-rel="' + r.id + '">' + esc(t('relAddField')) + '</button>' + (r.childCols.length > 1 ? '<button class="btn small" data-act="rel-del-col" data-rel="' + r.id + '">−</button>' : '') + '</div>';
    var pct = c.childRows ? c.matchedCount / c.childRows : 0;
    h += '<p class="small">' + esc(t('relOverlap', { pct: U.fmtPct(pct), t: cl })) + '</p>';
    if (c.matched.length) {
      h += '<h4>' + esc(t('relSample')) + '</h4><div class="tbl-wrap"><table class="t"><thead><tr><th>' + esc(t('relKey')) + '</th><th>' + esc(cl) + ' — ' + esc(t('excelRow')) + '</th><th>' + esc(pl) + ' — ' + esc(t('excelRow')) + '</th></tr></thead><tbody>' +
        c.matched.map(function (m) { return '<tr><td dir="auto"><bdi>' + esc(m.key) + '</bdi></td><td>' + m.childRow + '</td><td>' + m.parentRow + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    if (c.unmatchedCount) {
      h += '<div class="note-box">' + esc(t('relUnmatched', { n: U.fmtNum(c.unmatchedCount), t: cl })) + ' <button class="btn link" data-act="toggle-unmatched" data-rel="' + r.id + '">' + esc(t('rowsWord')) + '</button>';
      if (ui.showUnmatched[r.id]) h += '<ul class="plain small">' + c.unmatched.slice(0, 50).map(function (u) { return '<li><bdi>' + esc(u.file) + '</bdi> · ' + esc(t('excelRow')) + ' ' + u.row + ' · <bdi>' + esc(u.key) + '</bdi></li>'; }).join('') + '</ul>';
      h += '</div>';
    } else h += '<p class="small muted">' + esc(t('relAllMatched')) + '</p>';
    h += '<p class="small">' + esc(t('relDupParent', { t: pl, n: U.fmtNum(c.dupParent.length) })) + ' · ' + esc(t('relDupChild', { t: cl, n: U.fmtNum(c.dupChildKeys) })) + '</p>';
    c.conflicts.forEach(function (cf) {
      h += '<div class="note-box bad">' + esc(t('relConflict', { key: cf.label, t: pl })) + '<div class="tbl-wrap" style="margin-top:6px"><table class="t"><thead><tr><th></th><th>' + esc(t('excelRow')) + '</th>' + parent.columns.map(function (pc) { return '<th>' + esc(pc.name) + '</th>'; }).join('') + '</tr></thead><tbody>';
      cf.indices.forEach(function (ix) {
        var rec = parent.records[ix];
        h += '<tr><td><input type="radio" name="cf-' + r.id + '-' + esc(cf.key) + '" data-act="resolve" data-rel="' + r.id + '" data-key="' + esc(cf.key) + '" value="' + ix + '"' + (r.resolutions[cf.key] === ix ? ' checked' : '') + '></td><td>' + rec.row + '</td>' +
          parent.columns.map(function (pc) { var v = rec.v[pc.key]; return '<td dir="auto">' + esc(v == null ? '' : pc.role === 'date' ? U.isoDay(v) : v) + '</td>'; }).join('') + '</tr>';
      });
      h += '</tbody></table></div></div>';
    });
    if (c.unresolved) h += '<p class="small">' + esc(t('relConflictPending', { n: c.unresolved })) + '</p>';
    h += '<div class="row">' + (r.status === 'proposed' ? '<button class="btn primary" data-act="rel-status" data-rel="' + r.id + '" data-v="accepted">' + esc(t('relAccept')) + '</button><button class="btn" data-act="rel-status" data-rel="' + r.id + '" data-v="rejected">' + esc(t('relReject')) + '</button>'
      : '<button class="btn" data-act="rel-status" data-rel="' + r.id + '" data-v="proposed">' + esc(t('relUndo')) + '</button>') + '</div></div>';
    return h;
  }

  // ---------- step 3: analysis ----------
  function viewAnalysis() {
    if (!res) return '<div class="empty">' + esc(t('noData')) + '</div>';
    var lang = L(), cfg = res.cfg;
    var h = '<div class="card soft"><div class="section-title"><span>' + esc(t('domain_' + res.domain)) + '</span><button class="btn gold" data-act="prepare-deck">' + esc(t('prepareDeck')) + '</button></div></div>';
    // controls
    var mOpts = [['__count', t('agg_count')]].concat(fieldOpts(function (f) { return f.numeric; }));
    var aggOpts = ['sum', 'avg', 'min', 'max', 'distinct'].map(function (a) { return [a, t('agg_' + a)]; });
    h += '<div class="card"><div class="controls">' +
      '<label>' + esc(t('measure')) + sel('measure', mOpts, cfg.measure.field || '__count') + '</label>' +
      (cfg.measure.field ? '<label>' + esc(t('aggregation')) + sel('agg', aggOpts, cfg.measure.agg) + '</label>' : '') +
      '<label>' + esc(t('dimension')) + sel('dim', fieldOpts(function (f) { return f.role === 'category' || f.role === 'id' || f.role === 'currency' || f.role === 'text'; }, true), cfg.dim || '') + '</label>' +
      '<label>' + esc(t('dateField')) + sel('dateField', fieldOpts(function (f) { return f.role === 'date'; }, true), cfg.dateField || '') + '</label>' +
      '<label>' + esc(t('granularity')) + sel('gran', ['auto', 'day', 'month', 'quarter', 'year'].map(function (g) { return [g, t('gran_' + g)]; }), cfg.gran) + '</label>' +
      (res.currencies.length > 1 ? '<label>' + esc(t('currency')) + sel('currency', res.currencies.map(function (c) { return [c, c || t('blankValue')]; }), cfg.currency) + '</label>' : '') +
      '<label>' + esc(t('numerator')) + ' (' + esc(t('ratio')) + ')' + sel('ratioNum', fieldOpts(function (f) { return f.numeric; }, true), (cfg.ratio || {}).num || '') + '</label>' +
      '<label>' + esc(t('denominator')) + sel('ratioDen', fieldOpts(function (f) { return f.numeric; }, true), (cfg.ratio || {}).den || '') + '</label>' +
      '</div>';
    if (res.currencies.length > 1) h += '<p class="small muted">' + esc(t('currencyNote', { c: cfg.currency })) + '</p>';
    // filters
    var ff = A.filterFields(res.fields, state, res.joined);
    h += '<h4 style="margin-top:12px">' + esc(t('filters')) + '</h4><div class="filters">';
    ff.forEach(function (x) {
      var cur = cfg.filters[x.field.id] || [];
      h += '<details data-filter="' + x.field.id + '"' + (ui.openFilter === x.field.id ? ' open' : '') + '><summary>' + esc(I.fieldLabel(state, x.field.id, lang)) + (cur.length ? ' (' + cur.length + ')' : ': ' + esc(t('all'))) + '</summary><div class="opts">' +
        x.values.map(function (v) { return '<label><input type="checkbox" data-act="filter" data-f="' + x.field.id + '" value="' + esc(v.value) + '"' + (cur.indexOf(v.value) >= 0 ? ' checked' : '') + '><bdi>' + esc(I.valueLabel(state, x.field.id, v.value === '' ? null : v.value, lang)) + '</bdi> <span class="muted small">(' + v.count + ')</span></label>'; }).join('') + '</div></details>';
    });
    if (res.dateField) {
      h += '<label class="small">' + esc(t('dateFrom')) + ' <input type="date" data-name="dateFrom" value="' + (cfg.dateFrom != null ? U.isoDay(cfg.dateFrom) : '') + '"></label>' +
        '<label class="small">' + esc(t('dateTo')) + ' <input type="date" data-name="dateTo" value="' + (cfg.dateTo != null ? U.isoDay(cfg.dateTo) : '') + '"></label>';
    }
    if (res.filtersActive) h += '<button class="btn small" data-act="clear-filters">' + esc(t('clearFilters')) + '</button>';
    h += '</div></div>';

    if (!res.rows.length) return h + '<div class="note-box">' + esc(t('noRowsAfterFilter')) + '</div>';
    // KPIs
    h += '<div class="kpis">' + res.kpis.map(function (k, i) {
      return '<button class="kpi" data-act="kpi-detail" data-i="' + i + '"><div class="lbl">' + esc(I.render(state, k.label, lang)) + '</div><div class="val">' + esc(I.fmtValue(k.value, k.unit, lang)) + '</div><div class="sub">' + esc(k.period ? I.fmtRange(k.period.from, k.period.to, lang) : '') + ' · <u>' + esc(t('showDetails')) + '</u></div></button>';
    }).join('') + '</div>';
    if (res.perCurrency) h += '<p class="small muted">' + res.perCurrency.map(function (pc) { return esc(pc.code + ': ' + U.fmtNum(pc.value)); }).join(' · ') + '</p>';
    // findings
    h += '<div class="card"><h3>' + esc(t('keyFindings')) + '</h3><ul class="plain findings">' + res.insights.map(function (ins) {
      return '<li>' + esc(I.render(state, ins, lang)) + (ins.partial ? '<div class="small muted">' + esc(t('iPartial', { days: ins.params.days })) + '</div>' : '') + '</li>';
    }).join('') + '</ul></div>';
    // charts
    var tr = D.visualData('trend', state, res, lang), bd = D.visualData('byDim', state, res, lang), cv = D.visualData('byDimChange', state, res, lang);
    h += '<div class="two">';
    if (tr) h += '<div class="card"><h3>' + esc(t('trend')) + '</h3><p class="chart-cap">' + esc(tr.caption) + '</p>' + C.line({ labels: tr.labels, values: tr.values, unit: tr.unit, lang: lang }) + '</div>';
    if (bd) h += '<div class="card"><h3>' + esc(t('comparisonBy', { d: bd.dimLabel })) + '</h3><p class="chart-cap">' + esc(bd.caption) + '</p>' + C.bars({ items: bd.items, unit: bd.unit, lang: lang }) + '</div>';
    h += '</div>';
    if (cv && cv.items.length) h += '<div class="card"><h3>' + esc(t('change')) + ': ' + esc(I.fieldLabel(state, res.dimField.id, lang)) + '</h3><p class="chart-cap">' + esc(cv.caption) + '</p>' + C.pairs({ items: cv.items, unit: cv.unit, lang: lang, curLabel: cv.curLabel, prevLabel: cv.prevLabel }) + '</div>';
    // table
    if (res.byDim) {
      var tv = D.visualData('table', state, res, lang, 0), rows = [];
      for (var p = 0; p < tv.pages; p++) rows = rows.concat(D.visualData('table', state, res, lang, p).rows);
      h += '<div class="card"><h3>' + esc(t('detailTable', { d: I.fieldLabel(state, res.dimField.id, lang) })) + '</h3><p class="chart-cap">' + esc(tv.caption) + '</p><div class="tbl-wrap" style="max-height:420px"><table class="t"><thead><tr>' + tv.header.map(function (x, i) { return '<th' + (i ? ' class="num"' : '') + '>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) { return '<tr>' + r.map(function (x, i) { return '<td' + (i ? ' class="num"' : ' dir="auto"') + '>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>';
    }
    // exclusions
    var ex = D.exclusionTexts(state, res, lang);
    if (ex.length) h += '<div class="card"><h3>' + esc(t('exclusions')) + '</h3><ul class="plain">' + ex.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    // display names for category values of the current dimension
    if (res.byDim && res.byDim.items.length <= 60) {
      var fk = I.fieldKey(state, res.dimField.id);
      h += '<details class="card"><summary><strong>' + esc(t('labelsTitle')) + '</strong> — ' + esc(I.fieldLabel(state, res.dimField.id, lang)) + '</summary><p class="small muted">' + esc(t('labelsHelp')) + '</p><div class="tbl-wrap"><table class="t"><thead><tr><th>' + esc(t('original')) + '</th><th>' + esc(t('displayAr')) + '</th><th>' + esc(t('displayEn')) + '</th></tr></thead><tbody>' +
        res.byDim.items.filter(function (it) { return it.value !== '' && it.value !== A.CONFLICT && it.value !== A.NOMATCH; }).map(function (it) {
          var lk = 'v:' + fk + ':' + it.value, lab = state.labels[lk] || {};
          return '<tr><td dir="auto"><bdi>' + esc(it.value) + '</bdi></td><td><input type="text" dir="rtl" data-label="' + esc(lk) + '" data-lang="ar" value="' + esc(lab.ar || '') + '"></td><td><input type="text" dir="ltr" data-label="' + esc(lk) + '" data-lang="en" value="' + esc(lab.en || '') + '"></td></tr>';
        }).join('') + '</tbody></table></div></details>';
    }
    // profile
    h += '<details class="card"' + (res.domain === 'generic' ? ' open' : '') + '><summary><strong>' + esc(t('profile')) + '</strong></summary><div class="tbl-wrap" style="margin-top:8px"><table class="t"><thead><tr><th>' + esc(t('columns')) + '</th><th>' + esc(t('colType')) + '</th><th class="num">' + esc(t('filled')) + '</th><th class="num">' + esc(t('blanks')) + '</th><th class="num">' + esc(t('zeros')) + '</th><th class="num">' + esc(t('distinct')) + '</th><th>' + esc(t('range')) + '</th><th>' + esc(t('topValues')) + '</th></tr></thead><tbody>' +
      res.profile.map(function (p) {
        var f = p.field, rng = p.min == null ? '' : f.role === 'date' ? U.isoDay(p.min) + ' → ' + U.isoDay(p.max) : U.fmtNum(p.min) + ' → ' + U.fmtNum(p.max);
        return '<tr><td dir="auto"><strong>' + esc(I.fieldLabel(state, f.id, lang)) + '</strong><div class="small muted">' + esc(state.tableLabel(f.table)) + '</div></td><td>' + esc(t('role_' + f.role)) + '</td><td class="num">' + U.fmtNum(p.filled) + '</td><td class="num">' + U.fmtNum(p.blank) + '</td><td class="num">' + (f.numeric ? U.fmtNum(p.zero) : '') + '</td><td class="num">' + U.fmtNum(p.distinct) + '</td><td class="small nowrap">' + esc(rng) + '</td><td class="small" dir="auto">' +
          esc(p.top.map(function (x) { return (f.role === 'date' ? U.isoDay(+x.v) : x.v) + ' (' + x.n + ')'; }).join(' · ')) + '</td></tr>';
      }).join('') + '</tbody></table></div></details>';
    return h;
  }

  function kpiDetail(i) {
    var k = res.kpis[i], lang = L();
    var ex = D.exclusionTexts(state, res, lang);
    var h = '<h3>' + esc(t('detailsTitle')) + ': ' + esc(I.render(state, k.label, lang)) + '</h3><p class="kpi" style="cursor:default"><span class="val">' + esc(I.fmtValue(k.value, k.unit, lang)) + '</span></p>' +
      '<p><strong>' + esc(t('period')) + ':</strong> ' + esc(k.period ? I.fmtRange(k.period.from, k.period.to, lang) : '–') + ' · <strong>' + esc(t('unit')) + ':</strong> ' + esc(I.unitLabel(k.unit, lang)) + '</p>' +
      '<h4>' + esc(t('formula')) + '</h4><p>' + esc(I.render(state, k.method, lang)) + '</p>' +
      '<h4>' + esc(t('source')) + '</h4><ul class="plain">' + k.sources.files.map(function (f) { return '<li><bdi>' + esc(f) + '</bdi></li>'; }).join('') + '</ul><p class="small muted">' + esc(t('rowsCount', { n: U.fmtNum(k.sources.rows) })) + '</p>';
    var fl = D.filtersText(state, res, lang); if (fl) h += '<p>' + esc(fl) + '</p>';
    if (ex.length) h += '<h4>' + esc(t('exclusions')) + '</h4><ul class="plain">' + ex.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    h += '<div class="row" style="justify-content:flex-end"><button class="btn primary" data-act="close-modal">' + esc(t('close')) + '</button></div>';
    modal(h);
  }

  // ---------- step 4: deck ----------
  function viewDeck() {
    if (!res) return '<div class="empty">' + esc(t('noData')) + '</div>';
    var lang = L(), slides = state.deck.slides;
    if (!slides.length) return '<div class="card empty"><p>' + esc(t('deckEmpty')) + '</p><button class="btn gold" data-act="prepare-deck">' + esc(t('prepareDeck')) + '</button></div>';
    if (!ui.slideSel || !slides.some(function (s) { return s.id === ui.slideSel; })) ui.slideSel = slides[0].id;
    var h = '<div class="deck"><div class="slides-list"><div class="row" style="margin-bottom:8px">' + sel('add-kind', ['text', 'notes', 'insight', 'table', 'kpis', 'quality'].map(function (k) { return [k, t('kind_' + k)]; }), 'text') + '<button class="btn small" data-act="sl-add">' + esc(t('addSlide')) + '</button></div>';
    slides.forEach(function (sl, i) {
      var c = D.content(sl, state, res, ui.editLang);
      h += '<div class="sl-item' + (sl.id === ui.slideSel ? ' sel' : '') + '" data-act="sl-sel" data-id="' + sl.id + '"><div class="k">' + (i + 1) + ' · ' + esc(t('kind_' + sl.kind)) +
        (sl.stale ? ' <span class="badge bad">' + esc(t('staleBadge')) + '</span>' : D.hasUserText(sl) ? ' <span class="badge">' + esc(t('editedBadge')) + '</span>' : '') + '</div><div class="tt" dir="' + dir(ui.editLang) + '">' + esc(c.title) + '</div>' +
        '<div class="acts"><button class="btn small" data-act="sl-move" data-id="' + sl.id + '" data-d="-1"' + (i === 0 ? ' disabled' : '') + '>' + esc(t('moveUp')) + '</button><button class="btn small" data-act="sl-move" data-id="' + sl.id + '" data-d="1"' + (i === slides.length - 1 ? ' disabled' : '') + '>' + esc(t('moveDown')) + '</button><span class="spacer"></span><button class="btn small" data-act="sl-del" data-id="' + sl.id + '">' + esc(t('deleteSlide')) + '</button></div></div>';
    });
    h += '<button class="btn small" data-act="rebuild-deck" style="width:100%">' + esc(t('rebuildDeck')) + '</button></div><div>';
    var sl = slides.filter(function (s) { return s.id === ui.slideSel; })[0];
    var el = ui.editLang, c = D.content(sl, state, res, el);
    h += '<div class="row" style="margin-bottom:10px"><span class="small muted">' + esc(t('editLang')) + '</span><div class="tabs"><button data-act="edit-lang" data-l="ar"' + (el === 'ar' ? ' class="on"' : '') + '>العربية</button><button data-act="edit-lang" data-l="en"' + (el === 'en' ? ' class="on"' : '') + '>English</button></div>' +
      (sl.stale ? '<span class="badge bad">' + esc(t('staleBadge')) + '</span><button class="btn small" data-act="sl-reviewed">' + esc(t('markReviewed')) + '</button>' : '') + '</div>';
    h += '<div id="preview">' + previewHtml(sl, el) + '</div>';
    h += '<div class="edit-grid"><div>' +
      '<div class="field"><label>' + esc(t('slideTitle')) + ' (' + (el === 'ar' ? 'AR' : 'EN') + ')<textarea data-slide-field="title" dir="' + dir(el) + '" rows="2">' + esc(c.title) + '</textarea></label></div>' +
      '<div class="field"><label>' + esc(t('slideBody')) + ' (' + (el === 'ar' ? 'AR' : 'EN') + ')<textarea data-slide-field="body" dir="' + dir(el) + '" rows="4">' + esc(c.body) + '</textarea></label></div>' +
      (c.edited.title || c.edited.body ? '<div class="note-box info small"><strong>' + esc(t('generatedText')) + ':</strong> <span dir="' + dir(el) + '">' + esc(c.gen.title) + (c.gen.body ? ' — ' + esc(c.gen.body) : '') + '</span><div><button class="btn small" data-act="sl-reset">' + esc(t('resetText')) + '</button></div></div>' : '') +
      '<div class="field"><label>' + esc(t('visual')) + sel('sl-visual', ['none', 'trend', 'byDim', 'byDimChange', 'table', 'kpis', 'quality'].map(function (v) { return [v, t('vis_' + v)]; }), sl.visual) + '</label></div>' +
      '</div><div>' + viewNotes(sl) + '</div></div></div></div>';
    return h;
  }

  function previewHtml(sl, lang) {
    var c = D.content(sl, state, res, lang), v = c.visual;
    var h = '<div class="stage' + (sl.kind === 'title' ? ' cover' : '') + '" lang="' + lang + '" dir="' + dir(lang) + '"><div class="in">';
    if (sl.kind === 'title') {
      h += '<img src="assets/logo.png" style="height:11%;width:auto;align-self:flex-start;margin-bottom:6%"><div class="st">' + esc(c.title) + '</div><div class="bar"></div><div class="sb muted"><strong>' + esc(c.body) + '</strong></div>';
    } else {
      h += '<div class="st">' + esc(c.title) + '</div><div class="bar"></div>' + (c.body ? '<div class="sb">' + esc(c.body) + '</div>' : '');
      h += '<div class="sv">';
      if (sl.kind === 'notes') h += c.notes.map(function (n) { return '<div class="notes" dir="' + dir(n.lang) + '">' + esc(n.text) + '</div>'; }).join('');
      else if (v) {
        if (v.caption && v.type !== 'list') h += '<div class="chart-cap">' + esc(v.caption) + '</div>';
        if (v.type === 'line') h += C.line({ labels: v.labels, values: v.values, unit: v.unit, lang: lang, height: 250 });
        else if (v.type === 'bars') h += C.bars({ items: v.items, unit: v.unit, lang: lang });
        else if (v.type === 'pairs') h += C.pairs({ items: v.items, unit: v.unit, lang: lang, curLabel: v.curLabel, prevLabel: v.prevLabel });
        else if (v.type === 'table') h += '<table class="t"><thead><tr>' + v.header.map(function (x, i) { return '<th' + (i ? ' class="num"' : '') + '>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + v.rows.map(function (r) { return '<tr>' + r.map(function (x, i) { return '<td' + (i ? ' class="num"' : '') + '>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
        else if (v.type === 'kpis') h += '<div class="kc">' + v.cards.map(function (k) { return '<div>' + esc(k.label) + '<b>' + esc(k.value) + '</b>' + esc(k.sub) + '</div>'; }).join('') + '</div>';
        else if (v.type === 'list') h += '<ul class="plain">' + v.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      }
      h += '</div>';
      if (sl.kind !== 'notes' && c.notes.length) h += c.notes.map(function (n) { return '<div class="notes" dir="' + dir(n.lang) + '">' + esc(n.text) + '</div>'; }).join('');
      h += '<div class="foot"><span>' + esc(c.footnote) + '</span><img src="assets/logo.png"></div>';
    }
    return h + '</div></div>';
  }

  function viewNotes(sl) {
    var h = '<div class="card"><h3>' + esc(t('notes')) + '</h3>';
    var slideOpts = state.deck.slides.map(function (s, i) { return [s.id, (i + 1) + '. ' + D.content(s, state, res, L()).title.slice(0, 50)]; }).concat([['new', t('newNoteSlide')]]);
    h += '<div class="field"><label>' + esc(t('noteText')) + '<textarea id="noteText" dir="auto" rows="3"></textarea></label></div><div class="controls">' +
      '<label>' + esc(t('noteLang')) + sel('noteLang', [['ar', 'العربية'], ['en', 'English']], ui.noteLang || ui.editLang, 'id="noteLang"') + '</label>' +
      '<label>' + esc(t('noteSlide')) + sel('noteSlide', slideOpts, sl.id, 'id="noteSlide"') + '</label></div>' +
      '<div class="row" style="margin-top:8px"><button class="btn primary" data-act="note-add">' + esc(t('addNote')) + '</button><button class="btn" data-act="note-import">' + esc(t('importTxt')) + '</button></div>';
    var mine = state.notes.filter(function (n) { return n.slide === sl.id; });
    mine.forEach(function (n) {
      h += '<div class="note-box info" style="margin-top:10px"><div class="field"><label>' + esc(t('noteAr')) + '<textarea dir="rtl" data-note="' + n.id + '" data-lang="ar" rows="2" placeholder="' + esc(t('noteMissing')) + '">' + esc(n.text.ar || '') + '</textarea></label></div>' +
        '<div class="field"><label>' + esc(t('noteEn')) + '<textarea dir="ltr" data-note="' + n.id + '" data-lang="en" rows="2" placeholder="' + esc(t('noteMissing')) + '">' + esc(n.text.en || '') + '</textarea></label></div>' +
        '<div class="row"><label class="small">' + esc(t('noteSlide')) + ' ' + sel('note-move', state.deck.slides.map(function (s, i) { return [s.id, String(i + 1)]; }), n.slide, 'data-note="' + n.id + '"') + '</label><span class="spacer"></span><button class="btn small" data-act="note-del" data-id="' + n.id + '">' + esc(t('deleteSlide')) + '</button></div></div>';
    });
    return h + '</div>';
  }

  // ---------- step 5: export ----------
  function viewExport() {
    if (!res) return '<div class="empty">' + esc(t('noData')) + '</div>';
    var fa = MM.fontAvailability;
    var langs = state.exportLang === 'both' ? ['ar', 'en'] : [state.exportLang];
    var h = '<div class="card"><h3>' + esc(t('exportPreview')) + '</h3><div class="controls">' +
      '<label>' + esc(t('exportLang')) + sel('exportLang2', [['ar', 'العربية'], ['en', 'English'], ['both', t('langBoth')]], state.exportLang) + '</label></div>' +
      '<h4 style="margin-top:12px">' + esc(t('exportFormats')) + '</h4><div class="row">' + ['pptx', 'pdf', 'xlsx'].map(function (f) {
        return '<label class="row"><input type="checkbox" data-act="fmt" value="' + f + '"' + (ui.formats[f] ? ' checked' : '') + '> ' + esc(t('fmt' + f[0].toUpperCase() + f.slice(1))) + '</label>';
      }).join('') + '</div>';
    var files = [];
    langs.forEach(function (l) { ['pptx', 'pdf', 'xlsx'].forEach(function (f) { if (ui.formats[f]) files.push(X.fileName(l, f)); }); });
    h += '<ul class="plain small">' + files.map(function (f) { return '<li><bdi>' + esc(f) + '</bdi></li>'; }).join('') + '</ul>';
    // fonts
    var row = function (name, ok, fb) { return '<li><strong>' + esc(name) + '</strong> — <span class="' + (ok ? 'font-ok' : 'font-miss') + '">' + esc(ok ? t('fontAvailable') : t('fontMissing', { f: fb })) + '</span></li>'; };
    h += '<h4 style="margin-top:12px">' + esc(t('fontsCheck')) + '</h4><ul class="plain small">' +
      (langs.indexOf('en') >= 0 ? row('Gotham Bold', fa.gotham, 'Arial Bold') + row('Arial', fa.arial, 'Helvetica / Liberation Sans') : '') +
      (langs.indexOf('ar') >= 0 ? row('Co Headline', fa.coHeadline, 'Tahoma Bold') + row('Tahoma', fa.tahoma, 'Segoe UI / Arial') : '') + '</ul>' +
      '<div class="field"><label>' + esc(t('fontPolicy')) + sel('fontPolicy', [['auto', (fa.gotham && fa.coHeadline ? t('fontPolicyBrand') : t('fontPolicyFallback')) + ' — ' + t('gran_auto')], ['brand', t('fontPolicyBrand')], ['fallback', t('fontPolicyFallback')]], state.fontPolicy) + '</label></div>';
    var stale = state.deck.slides.filter(function (s) { return s.stale; }).length;
    if (stale) h += '<div class="note-box">' + esc(t('staleWarn', { n: stale })) + '</div>';
    h += '<div class="row" style="margin-top:8px"><button class="btn gold" data-act="do-export">' + esc(t('exportBtn')) + '</button>' +
      ui.pendingPdf.map(function (l) { return '<button class="btn" data-act="pdf-next" data-l="' + l + '">' + esc(t('pdfNext', { l: l.toUpperCase() })) + '</button>'; }).join('') + '</div></div>';
    if (ui.log.length) h += '<div class="log">' + ui.log.map(function (x) { return '<div>' + esc(x) + '</div>'; }).join('') + '</div>';
    return h;
  }

  function startExport(skipStale) {
    var langs = state.exportLang === 'both' ? ['ar', 'en'] : [state.exportLang];
    if (!ui.formats.pptx && !ui.formats.pdf && !ui.formats.xlsx) return;
    if (!state.deck.slides.length) D.buildDraft(state, res);
    var stale = state.deck.slides.filter(function (s) { return s.stale; }).length;
    if (stale && !skipStale) {
      modal('<h3>' + esc(t('staleBadge')) + '</h3><p>' + esc(t('staleWarn', { n: stale })) + '</p><div class="row" style="justify-content:flex-end"><button class="btn" data-act="go-review">' + esc(t('goReview')) + '</button><button class="btn primary" data-act="export-anyway">' + esc(t('exportAnyway')) + '</button></div>');
      return;
    }
    // missing translations for notes
    var need = [];
    langs.forEach(function (l) { D.missingTranslations(state, l).forEach(function (n) { need.push({ n: n, l: l }); }); });
    if (need.length) {
      var h = '<h3>' + esc(t('translateReview')) + '</h3>';
      need.forEach(function (x, i) {
        var other = x.l === 'ar' ? 'en' : 'ar';
        h += '<div class="note-box info"><p class="small">' + esc(t('translateReviewDesc', { lang: x.l === 'ar' ? 'العربية' : 'English' })) + '</p><div dir="' + dir(other) + '" style="white-space:pre-wrap;margin-bottom:6px"><strong>' + esc(x.n.text[other]) + '</strong></div>' +
          '<label class="row"><input type="radio" name="tr' + i + '" value="translated" checked> ' + esc(t('tAdd')) + '</label><textarea data-tr="' + i + '" dir="' + dir(x.l) + '" rows="2" style="width:100%"></textarea>' +
          '<label class="row"><input type="radio" name="tr' + i + '" value="keep"> ' + esc(t('tKeep')) + '</label><label class="row"><input type="radio" name="tr' + i + '" value="exclude"> ' + esc(t('tExclude')) + '</label></div>';
      });
      h += '<div class="row" style="justify-content:flex-end"><button class="btn" data-act="close-modal">' + esc(t('cancel')) + '</button><button class="btn primary" data-act="tr-apply">' + esc(t('continueExport')) + '</button></div>';
      ui.trNeed = need;
      modal(h);
      return;
    }
    runExport(langs);
  }

  function runExport(langs) {
    busy(true, t('working'));
    ui.log = [];
    var chain = Promise.resolve();
    langs.forEach(function (l) {
      if (ui.formats.pptx) chain = chain.then(function () { return X.download(state, res, l).then(function (n) { ui.log.push(t('exported', { f: n })); }); });
      if (ui.formats.xlsx) chain = chain.then(function () { var n = XL.download(state, res, l); ui.log.push(t('exported', { f: n })); });
    });
    chain.then(function () {
      busy(false);
      if (ui.formats.pdf) {
        ui.pendingPdf = langs.slice(1);
        ui.log.push(t('pdfHint', { f: X.fileName(langs[0], 'pdf') }));
        render();
        return R.print(state, res, langs[0]);
      }
      render();
    }).catch(function (e) { busy(false); ui.log.push(String(e && e.message || e)); render(); });
  }

  // ---------- events ----------
  function onClick(e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    var d = function (k) { return el.getAttribute('data-' + k); };
    if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) return; // handled on change
    switch (act) {
      case 'step': ui.step = d('step'); render(); window.scrollTo(0, 0); break;
      case 'pick-files': $('fileInput').click(); break;
      case 'remove-file':
        e.stopPropagation();
        state.files = state.files.filter(function (f) { return f.id !== d('id'); });
        if (ui.sel && ui.sel.f === d('id')) ui.sel = null;
        rebuild(); render(); break;
      case 'sel-sheet': ui.sel = { f: d('f'), s: +d('s') }; render(); break;
      case 'date-order': applyDateOrder(d('col'), d('order')); break;
      case 'append':
        var a = state.appends[+d('i')]; a.accepted = d('v') === '1'; ui.appendDecisions[a.key] = a.accepted; rebuild(); render(); break;
      case 'rel-add-col': var r1 = relById(d('rel')); r1.childCols.push(r1.childCols[0]); r1.parentCols.push(r1.parentCols[0]); afterRel(r1); break;
      case 'rel-del-col': var r2 = relById(d('rel')); r2.childCols.pop(); r2.parentCols.pop(); afterRel(r2); break;
      case 'rel-status': var r3 = relById(d('rel')); r3.status = d('v'); afterRel(r3); break;
      case 'toggle-unmatched': ui.showUnmatched[d('rel')] = !ui.showUnmatched[d('rel')]; render(); break;
      case 'ml-add': addManualLink(); break;
      case 'kpi-detail': kpiDetail(+d('i')); break;
      case 'close-modal': closeModal(); break;
      case 'clear-filters': state.analysis.filters = {}; state.analysis.dateFrom = null; state.analysis.dateTo = null; recompute(); render(); break;
      case 'prepare-deck':
        if (state.deck.slides.some(D.hasUserText) && !confirm(t('rebuildConfirm'))) break;
        D.buildDraft(state, res); ui.slideSel = null; ui.step = 'deck'; render(); window.scrollTo(0, 0); break;
      case 'rebuild-deck':
        if (state.deck.slides.some(D.hasUserText) && !confirm(t('rebuildConfirm'))) break;
        D.buildDraft(state, res); ui.slideSel = null; render(); break;
      case 'sl-sel': if (e.target.closest('button')) break; ui.slideSel = d('id'); render(); break;
      case 'sl-move':
        var arr = state.deck.slides, i0 = arr.findIndex(function (s) { return s.id === d('id'); }), j = i0 + (+d('d'));
        if (j >= 0 && j < arr.length) { var tmp = arr[i0]; arr[i0] = arr[j]; arr[j] = tmp; }
        render(); break;
      case 'sl-del':
        state.deck.slides = state.deck.slides.filter(function (s) { return s.id !== d('id'); });
        state.notes = state.notes.filter(function (n) { return n.slide !== d('id'); });
        render(); break;
      case 'sl-add':
        var kind = document.querySelector('[data-name="add-kind"]').value;
        var vis = { text: 'none', notes: 'none', insight: 'trend', table: 'table', kpis: 'kpis', quality: 'quality' }[kind];
        var ns = { id: U.uid('s'), kind: kind === 'insight' ? 'insight' : kind, visual: vis, page: 0, user: { title: {}, body: {} }, editSig: null, stale: false };
        var at = state.deck.slides.findIndex(function (s) { return s.id === ui.slideSel; });
        state.deck.slides.splice(at + 1, 0, ns); D.refresh(state, res); ui.slideSel = ns.id; render(); break;
      case 'edit-lang': ui.editLang = d('l'); ui.editLangTouched = true; render(); break;
      case 'sl-reviewed': D.markReviewed(curSlide()); render(); break;
      case 'sl-reset': var sr = curSlide(); sr.user.title[ui.editLang] = ''; sr.user.body[ui.editLang] = ''; if (!D.hasUserText(sr)) { sr.editSig = null; sr.stale = false; } render(); break;
      case 'note-add': addNote(); break;
      case 'note-import': $('txtInput').click(); break;
      case 'note-del': state.notes = state.notes.filter(function (n) { return n.id !== d('id'); }); render(); break;
      case 'do-export': startExport(false); break;
      case 'export-anyway': closeModal(); startExport(true); break;
      case 'go-review': closeModal(); ui.step = 'deck'; var s0 = state.deck.slides.filter(function (s) { return s.stale; })[0]; if (s0) ui.slideSel = s0.id; render(); break;
      case 'tr-apply':
        ui.trNeed.forEach(function (x, i) {
          var choice = (document.querySelector('input[name="tr' + i + '"]:checked') || {}).value || 'keep';
          var txt = (document.querySelector('[data-tr="' + i + '"]') || {}).value || '';
          x.n.decision = x.n.decision || {};
          if (choice === 'translated' && txt.trim()) { x.n.text[x.l] = txt; delete x.n.decision[x.l]; }
          else x.n.decision[x.l] = choice === 'exclude' ? 'exclude' : 'keep';
        });
        closeModal(); startExport(true); break;
      case 'pdf-next':
        var l = d('l'); ui.pendingPdf = ui.pendingPdf.filter(function (x) { return x !== l; });
        ui.log.push(t('pdfHint', { f: X.fileName(l, 'pdf') })); render(); R.print(state, res, l); break;
    }
  }
  function curSlide() { return state.deck.slides.filter(function (s) { return s.id === ui.slideSel; })[0]; }
  function relById(id) { return state.relations.filter(function (r) { return r.id === id; })[0]; }
  function afterRel(r) { M.analyzeRelation(r, state.tablesById); if (!ui.baseUser) state.baseTable = M.pickBase(state); recompute(); render(); }
  function addManualLink() {
    var c = document.querySelector('[data-name="ml-c"]').value, p = document.querySelector('[data-name="ml-p"]').value;
    var cc = document.querySelector('[data-name="ml-cc"]').value, pc = document.querySelector('[data-name="ml-pc"]').value;
    if (c === p) return;
    state.relations = state.relations.filter(function (r) { return !((r.childTable === c && r.parentTable === p) || (r.childTable === p && r.parentTable === c)); });
    var r = { id: U.uid('r'), childTable: c, parentTable: p, childCols: [cc], parentCols: [pc], status: 'proposed', resolutions: {}, manual: true };
    state.relations.push(r);
    afterRel(r);
  }
  function applyDateOrder(colName, order) {
    var key = U.normName(colName);
    state.files.forEach(function (f) {
      (f.sheets || []).forEach(function (s) {
        if (s.table && s.table.columns.some(function (c) { return U.normName(c.name) === key && c.role === 'date'; })) {
          var real = s.table.columns.filter(function (c) { return U.normName(c.name) === key; })[0].name;
          s.dateOrders[real] = order; s.table = null;
        }
      });
    });
    rebuild(); render();
  }
  function addNote() {
    var txt = $('noteText').value;
    if (!txt.trim()) return;
    var lang = $('noteLang').value, target = $('noteSlide').value;
    var n = { id: U.uid('n'), text: { ar: '', en: '' }, slide: target, decision: {} };
    n.text[lang] = txt;               // kept exactly as written
    state.notes.push(n);
    if (target === 'new') { var ns = D.ensureNotesSlide(state); D.refresh(state, res); ui.slideSel = ns.id; }
    ui.noteLang = lang;
    render();
  }

  function us(k) { state.analysis.userSet = state.analysis.userSet || {}; state.analysis.userSet[k] = true; }
  function onChange(e) {
    var el = e.target, name = el.getAttribute('data-name'), act = el.getAttribute('data-act');
    var cfg = state.analysis;
    if (el.id === 'uiLang') { state.uiLang = el.value; if (!ui.editLangTouched) ui.editLang = el.value; render(); return; }
    if (el.id === 'exportLang' || name === 'exportLang2') { state.exportLang = el.value; ui.pendingPdf = []; render(); return; }
    if (el.id === 'fileInput') { addFiles(el.files); el.value = ''; return; }
    if (el.id === 'txtInput') { importTxt(el.files[0]); el.value = ''; return; }
    if (act === 'use-sheet') { var x = sheetOf(el.getAttribute('data-f'), +el.getAttribute('data-s')); x.s.use = el.checked; rebuild(); render(); return; }
    if (act === 'filter') {
      var fid = el.getAttribute('data-f'); var cur = cfg.filters[fid] || [];
      cur = el.checked ? cur.concat([el.value]) : cur.filter(function (v) { return v !== el.value; });
      cfg.filters[fid] = cur; ui.openFilter = fid; recompute(); render(); return;
    }
    if (act === 'resolve') { var rr = relById(el.getAttribute('data-rel')); rr.resolutions[el.getAttribute('data-key')] = +el.value; afterRel(rr); return; }
    if (act === 'fmt') { ui.formats[el.value] = el.checked; render(); return; }
    if (el.hasAttribute('data-label')) {
      var lk = el.getAttribute('data-label'); state.labels[lk] = state.labels[lk] || {}; state.labels[lk][el.getAttribute('data-lang')] = el.value.trim();
      recompute(); if (ui.step !== 'files') render(); return;
    }
    if (el.hasAttribute('data-note') && el.tagName === 'TEXTAREA') {
      var n = state.notes.filter(function (q) { return q.id === el.getAttribute('data-note'); })[0];
      n.text[el.getAttribute('data-lang')] = el.value; if (n.decision) delete n.decision[el.getAttribute('data-lang')]; render(); return;
    }
    switch (name) {
      case 'header-row':
        var hs = sheetOf(el.getAttribute('data-f'), +el.getAttribute('data-s')).s; hs.headerIndex = +el.value; hs.headerReason = { code: 'hdrUser', params: {} }; hs.table = null; hs.roles = {}; rebuild(); render(); break;
      case 'col-role':
        var cs = sheetOf(ui.sel.f, ui.sel.s).s; cs.roles[el.getAttribute('data-col')] = el.value; cs.table = null; rebuild(); render(); break;
      case 'base': state.baseTable = el.value; ui.baseUser = true; recompute(); render(); break;
      case 'rel-col':
        var r = relById(el.getAttribute('data-rel')), k = +el.getAttribute('data-k');
        (el.getAttribute('data-side') === 'c' ? r.childCols : r.parentCols)[k] = el.value; afterRel(r); break;
      case 'ml-c': case 'ml-p': case 'ml-cc': case 'ml-pc': ui.ml = ui.ml || {}; ui.ml[name.slice(3)] = el.value; if (name === 'ml-c' || name === 'ml-p') render(); break;
      case 'measure': us('measure'); cfg.measure = el.value === '__count' ? { field: null, agg: 'count' } : { field: el.value, agg: 'sum' }; recompute(); render(); break;
      case 'agg': cfg.measure.agg = el.value; recompute(); render(); break;
      case 'dim': us('dim'); cfg.dim = el.value || null; recompute(); render(); break;
      case 'dateField': us('dateField'); cfg.dateField = el.value || null; cfg.noDate = !el.value; if (!el.value) { cfg.dateFrom = null; cfg.dateTo = null; } recompute(); render(); break;
      case 'gran': cfg.gran = el.value; recompute(); render(); break;
      case 'currency': cfg.currency = el.value; recompute(); render(); break;
      case 'ratioNum': cfg.ratio = cfg.ratio || {}; cfg.ratio.num = el.value; recompute(); render(); break;
      case 'ratioDen': cfg.ratio = cfg.ratio || {}; cfg.ratio.den = el.value; recompute(); render(); break;
      case 'dateFrom': cfg.dateFrom = el.value ? U.parseDateString(el.value).day : null; recompute(); render(); break;
      case 'dateTo': cfg.dateTo = el.value ? U.parseDateString(el.value).day : null; recompute(); render(); break;
      case 'sl-visual': curSlide().visual = el.value; D.refresh(state, res); render(); break;
      case 'note-move': var nm = state.notes.filter(function (q) { return q.id === el.getAttribute('data-note'); })[0]; nm.slide = el.value; render(); break;
      case 'fontPolicy': state.fontPolicy = el.value; render(); break;
      case 'noteLang': ui.noteLang = el.value; break;
    }
  }
  // Live text editing of slides: update the state and the preview, keep focus.
  function onInput(e) {
    var el = e.target, f = el.getAttribute('data-slide-field');
    if (!f) return;
    var sl = curSlide(); if (!sl) return;
    sl.user[f][ui.editLang] = el.value;
    D.markEdited(sl);
    $('preview').innerHTML = previewHtml(sl, ui.editLang);
    var item = document.querySelector('.sl-item.sel .tt'); if (item && f === 'title') item.textContent = el.value;
  }
  function importTxt(file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var txt = new TextDecoder('utf-8').decode(new Uint8Array(fr.result)).replace(/^﻿/, '');
      var box = $('noteText'); if (box) { box.value = txt; if (U.hasArabic(txt)) $('noteLang').value = 'ar'; else $('noteLang').value = 'en'; }
    };
    fr.readAsArrayBuffer(file);
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('#modal') && !e.target.closest('.modal-box')) { closeModal(); return; }
    onClick(e);
  });
  document.addEventListener('change', onChange);
  document.addEventListener('input', onInput);
  document.addEventListener('dragover', function (e) { e.preventDefault(); var z = $('dropZone'); if (z) z.classList.add('over'); });
  document.addEventListener('dragleave', function (e) { if (!e.relatedTarget) { var z = $('dropZone'); if (z) z.classList.remove('over'); } });
  document.addEventListener('drop', function (e) { e.preventDefault(); var z = $('dropZone'); if (z) z.classList.remove('over'); if (e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('modal').hidden) closeModal(); });
  window.addEventListener('beforeunload', function (e) { if (state.files.length) { e.preventDefault(); e.returnValue = ''; } });

  ui.editLang = state.uiLang;
  render();
})();
