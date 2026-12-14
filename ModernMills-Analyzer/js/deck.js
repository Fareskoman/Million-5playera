/*
 * Management deck: draft from the current analysis, manual text per language, notes,
 * and "data changed" flags when a recalculation touches a slide whose text was edited.
 */
(function (root) {
  var U = root.MM.U, I = root.MM.I, A = root.MM.A;
  var D = {};
  var TABLE_ROWS = 10;
  D.TABLE_ROWS = TABLE_ROWS;

  function slide(kind, extra) {
    return Object.assign({ id: U.uid('s'), kind: kind, visual: 'none', user: { title: {}, body: {} }, editSig: null, stale: false }, extra || {});
  }

  // Draft: number of slides follows the material available.
  D.buildDraft = function (state, res) {
    var s = [slide('title', { visual: 'none' }), slide('kpis', { visual: 'kpis' })];
    var used = {};
    (res.insights || []).forEach(function (ins) {
      if (s.filter(function (x) { return x.kind === 'insight'; }).length >= 4) return;
      if (ins.id === 'grain' || ins.id === 'unmatched') return; // shown on KPI / quality slides
      if (ins.weight < 35) return;
      var key = ins.visual + (ins.id === 'drop' || ins.id === 'rise' ? 'chg' : '');
      if (used[key] && ins.visual !== 'byDimChange') return;
      used[key] = true;
      s.push(slide('insight', { ref: ins.id, visual: ins.visual }));
    });
    if (res.byDim && res.byDim.items.length) {
      var pages = Math.ceil(res.byDim.items.length / TABLE_ROWS);
      for (var p = 0; p < Math.min(pages, 5); p++) s.push(slide('table', { visual: 'table', page: p }));
    }
    if (res.exclusions && res.exclusions.length) s.push(slide('quality', { visual: 'quality' }));
    state.deck.slides = s;
    // existing notes that pointed at "new notes slide"
    if (state.notes.some(function (n) { return n.slide === 'new'; })) D.ensureNotesSlide(state);
    D.refresh(state, res, true);
    return s;
  };

  D.ensureNotesSlide = function (state) {
    var ns = state.deck.slides.filter(function (x) { return x.kind === 'notes'; })[0];
    if (!ns) { ns = slide('notes', { visual: 'none' }); state.deck.slides.push(ns); }
    state.notes.forEach(function (n) { if (n.slide === 'new') n.slide = ns.id; });
    return ns;
  };

  // Data signature of what a slide shows.
  D.sigOf = function (sl, res, state) {
    if (!res) return '';
    var ins = sl.ref ? (res.insights || []).filter(function (i) { return i.id === sl.ref; })[0] : null;
    var parts = [sl.visual, sl.page];
    if (sl.kind === 'title') parts.push(res.sig.total);
    if (sl.visual === 'kpis') parts.push(res.sig.total, U.hash(res.kpis.map(function (k) { return k.value; })));
    if (sl.visual === 'trend') parts.push(res.sig.trend, res.sig.comparison);
    if (sl.visual === 'byDim' || sl.visual === 'table') parts.push(res.sig.byDim);
    if (sl.visual === 'byDimChange') parts.push(res.sig.byDim, res.sig.comparison);
    if (sl.visual === 'quality') parts.push(res.sig.quality);
    if (sl.ref) parts.push(ins ? U.hash(I.render(state, ins, 'en')) : 'missing');
    return U.hash(parts);
  };

  function hasUserText(sl) {
    return ['ar', 'en'].some(function (l) { return (sl.user.title[l] || '').trim() || (sl.user.body[l] || '').trim(); });
  }
  D.hasUserText = hasUserText;

  // After any recalculation: keep manual text, flag slides whose data moved.
  D.refresh = function (state, res, initial) {
    var slides = state.deck.slides;
    // table pages follow the number of rows
    if (res && res.byDim) {
      var need = Math.min(5, Math.ceil(res.byDim.items.length / TABLE_ROWS));
      var tables = slides.filter(function (x) { return x.kind === 'table'; });
      if (tables.length && tables.length < need) {
        var last = slides.indexOf(tables[tables.length - 1]);
        for (var p = tables.length; p < need; p++) slides.splice(++last, 0, slide('table', { visual: 'table', page: p }));
      }
      if (tables.length > need) tables.slice(need).forEach(function (t) { if (!hasUserText(t)) slides.splice(slides.indexOf(t), 1); else t.emptyPage = true; });
    }
    slides.forEach(function (sl) {
      var sig = D.sigOf(sl, res, state);
      if (initial || sl.editSig == null) { sl.dataSig = sig; if (!hasUserText(sl)) sl.editSig = null; }
      if (hasUserText(sl) && sl.editSig != null && sl.editSig !== sig) sl.stale = true;
      sl.dataSig = sig;
    });
  };
  // Called when the user edits text on a slide.
  D.markEdited = function (sl) { sl.editSig = sl.dataSig; sl.stale = false; };
  D.markReviewed = function (sl) { sl.editSig = sl.dataSig; sl.stale = false; };

  function sourceLine(state, res, lang) {
    var files = [];
    res.joined.tables.forEach(function (tid) {
      var t = state.tablesById[tid];
      (t.appended ? t.appended.map(function (id) { return state.tablesById[id]; }) : [t]).forEach(function (x) { files.push(x.file + ' › ' + x.sheet); });
    });
    return I.t(lang, 'sourceLine', { s: files.join('؛ '.replace('؛', lang === 'ar' ? '؛' : ';')) });
  }
  D.filtersText = function (state, res, lang) {
    var parts = [];
    Object.keys(res.cfg.filters || {}).forEach(function (fid) {
      var vals = res.cfg.filters[fid]; if (!vals || !vals.length || !res.byId[fid]) return;
      parts.push(I.fieldLabel(state, fid, lang) + ': ' + vals.map(function (v) { return I.valueLabel(state, fid, v, lang); }).join(lang === 'ar' ? '، ' : ', '));
    });
    if (res.cfg.dateFrom != null || res.cfg.dateTo != null) parts.push(I.fmtRange(res.cfg.dateFrom != null ? res.cfg.dateFrom : res.range && res.range.from, res.cfg.dateTo != null ? res.cfg.dateTo : res.range && res.range.to, lang));
    if (res.currencies && res.currencies.length > 1) parts.push(I.t(lang, 'currency') + ': ' + res.cfg.currency);
    return parts.length ? I.t(lang, 'filtersLine', { f: parts.join(lang === 'ar' ? ' · ' : ' · ') }) : '';
  };

  function measureLabel(state, res, lang) {
    return res.measure.field ? I.fieldLabel(state, res.measure.field.id, lang) : I.t(lang, 'rowsWord');
  }
  function rangeText(res, lang) { return res.range ? I.fmtRange(res.range.from, res.range.to, lang) : ''; }

  // Visual data, language specific. Shared by preview, PPTX and PDF.
  D.visualData = function (kind, state, res, lang, page) {
    var unit = res.unit;
    var caption = [I.unitLabel(unit, lang), rangeText(res, lang)].filter(Boolean).join(' · ');
    if (kind === 'trend' && res.series) {
      return { type: 'line', labels: res.series.points.map(function (p) { return A.bucketLabel(p.bucket, res.series.gran, lang); }), values: res.series.points.map(function (p) { return p.value; }), unit: unit,
        caption: caption + ' · ' + I.t(lang, 'gran_' + res.series.gran), seriesName: measureLabel(state, res, lang) };
    }
    if ((kind === 'byDim') && res.byDim) {
      var items = res.byDim.items.slice(0, 10).map(function (i) { return { label: I.valueLabel(state, res.dimField.id, i.value, lang), value: i.v }; });
      if (res.byDim.items.length > 10) items.push({ label: I.t(lang, 'others') + ' (' + (res.byDim.items.length - 10) + ')', value: res.byDim.items.slice(10).reduce(function (s, i) { return s + (i.v || 0); }, 0) });
      return { type: 'bars', items: items, unit: unit, caption: caption, seriesName: measureLabel(state, res, lang), dimLabel: I.fieldLabel(state, res.dimField.id, lang) };
    }
    if (kind === 'byDimChange' && res.byDim && res.comparison) {
      var c = res.comparison;
      var its = res.byDim.items.filter(function (i) { return i.cur != null; }).slice().sort(function (a, b) { return Math.abs(b.cur - b.prev) - Math.abs(a.cur - a.prev); }).slice(0, 8)
        .map(function (i) { return { label: I.valueLabel(state, res.dimField.id, i.value, lang), cur: i.cur, prev: i.prev }; });
      return { type: 'pairs', items: its, unit: unit, curLabel: I.fmtRange(c.cur.from, c.cur.to, lang), prevLabel: I.fmtRange(c.prev.from, c.prev.to, lang),
        caption: I.unitLabel(unit, lang) + ' · ' + I.fmtRange(c.prev.from, c.prev.to, lang) + ' / ' + I.fmtRange(c.cur.from, c.cur.to, lang) };
    }
    if (kind === 'table' && res.byDim) {
      var p0 = (page || 0) * TABLE_ROWS;
      var head = [I.fieldLabel(state, res.dimField.id, lang), I.t(lang, 'value'), I.t(lang, 'share')];
      var withCmp = !!res.comparison;
      if (withCmp) head.push(I.fmtRange(res.comparison.prev.from, res.comparison.prev.to, lang), I.fmtRange(res.comparison.cur.from, res.comparison.cur.to, lang), I.t(lang, 'change'));
      var rows = res.byDim.items.slice(p0, p0 + TABLE_ROWS).map(function (i) {
        var r = [I.valueLabel(state, res.dimField.id, i.value, lang), I.fmtValue(i.v, unit, lang), i.share == null ? '–' : U.fmtPct(i.share)];
        if (withCmp) r.push(I.fmtValue(i.prev, unit, lang), I.fmtValue(i.cur, unit, lang), i.prev ? (i.cur - i.prev >= 0 ? '+' : '') + U.fmtPct((i.cur - i.prev) / Math.abs(i.prev)) : (i.cur ? I.fmtValue(i.cur - i.prev, unit, lang) : '–'));
        return r;
      });
      return { type: 'table', header: head, rows: rows, numeric: head.map(function (h, k) { return k > 0; }), caption: caption, page: page || 0, pages: Math.ceil(res.byDim.items.length / TABLE_ROWS) };
    }
    if (kind === 'kpis') {
      return { type: 'kpis', cards: res.kpis.slice(0, 4).map(function (k) { return { label: I.render(state, k.label, lang), value: I.fmtValue(k.value, k.unit, lang), sub: k.period ? I.fmtRange(k.period.from, k.period.to, lang) : '' }; }), caption: caption };
    }
    if (kind === 'quality') {
      return { type: 'list', items: D.exclusionTexts(state, res, lang).slice(0, 8) };
    }
    return null;
  };

  D.exclusionTexts = function (state, res, lang) {
    return (res.exclusions || []).map(function (e) {
      var p = Object.assign({}, e);
      p.rows = (e.rows || []).join(lang === 'ar' ? '، ' : ', ');
      p.keys = (e.keys || []).join(lang === 'ar' ? '، ' : ', ');
      p.list = (e.list || []).join(', ');
      p.ex = (e.examples || []).map(function (x) { return '«' + x + '»'; }).join(lang === 'ar' ? '، ' : ', ');
      var s = I.t(lang, e.code, Object.keys(p).reduce(function (o, k) { o[k] = typeof p[k] === 'number' ? U.fmtNum(p[k]) : p[k]; return o; }, {}));
      if (e.code === 'xTotalRows' && e.value && e.affects) s += ' ' + I.t(lang, 'xTotalRowsVal', { v: I.fmtValue(e.value, res.unit, lang) });
      if (e.code === 'xUnmatched' && e.value) s += ' ' + I.t(lang, 'xUnmatchedVal', { v: I.fmtValue(e.value, res.unit, lang) });
      return s;
    });
  };

  // Text content of a slide in one language: user text wins over generated text.
  D.content = function (sl, state, res, lang) {
    var gen = D.generated(sl, state, res, lang);
    var title = (sl.user.title[lang] || '').trim() ? sl.user.title[lang] : gen.title;
    var body = (sl.user.body[lang] || '').trim() ? sl.user.body[lang] : gen.body;
    var vis = sl.visual && sl.visual !== 'none' ? D.visualData(sl.visual, state, res, lang, sl.page) : null;
    var notes = D.notesFor(state, sl, lang);
    return { title: title, body: body, gen: gen, visual: vis, notes: notes, footnote: [sourceLine(state, res, lang), D.filtersText(state, res, lang)].filter(Boolean).join(' · '), edited: { title: !!(sl.user.title[lang] || '').trim(), body: !!(sl.user.body[lang] || '').trim() } };
  };

  D.generated = function (sl, state, res, lang) {
    var m = measureLabel(state, res, lang);
    if (sl.kind === 'title') return { title: I.t(lang, 'coverTitle') + ': ' + m, body: [rangeText(res, lang), I.t(lang, 'preparedOn', { d: U.fmtDay(Math.floor(Date.now() / 86400000), lang) })].filter(Boolean).join('\n') };
    if (sl.kind === 'kpis') {
      var g = (res.insights || []).filter(function (i) { return i.id === 'grain'; })[0];
      return { title: I.t(lang, 'kpiSlideTitle'), body: g ? I.render(state, g, lang) : '' };
    }
    if (sl.kind === 'insight') {
      var ins = (res.insights || []).filter(function (i) { return i.id === sl.ref; })[0];
      if (!ins) return { title: res.dimField ? I.t(lang, 'tableSlideTitle', { m: m, d: I.fieldLabel(state, res.dimField.id, lang) }) : m, body: '' };
      var body = ins.partial ? I.t(lang, 'iPartial', { days: ins.params.days }) : '';
      return { title: I.render(state, ins, lang), body: body };
    }
    if (sl.kind === 'table') {
      var t = res.dimField ? I.t(lang, 'tableSlideTitle', { m: m, d: I.fieldLabel(state, res.dimField.id, lang) }) : m;
      return { title: sl.page ? t + ' ' + I.t(lang, 'contd') : t, body: '' };
    }
    if (sl.kind === 'quality') return { title: I.t(lang, 'qualitySlideTitle'), body: res.kpis[0] ? I.render(state, res.kpis[0].method, lang) : '' };
    if (sl.kind === 'notes') return { title: I.t(lang, 'notesSlideTitle'), body: '' };
    return { title: '', body: '' };
  };

  // Notes for a slide in a given export language, honouring the per-note decision for missing translations.
  D.notesFor = function (state, sl, lang) {
    var other = lang === 'ar' ? 'en' : 'ar';
    return state.notes.filter(function (n) { return n.slide === sl.id; }).map(function (n) {
      if ((n.text[lang] || '').trim()) return { text: n.text[lang], lang: lang };
      if ((n.text[other] || '').trim()) {
        var d = (n.decision || {})[lang];
        if (d === 'keep') return { text: n.text[other], lang: other };
        if (d === 'exclude') return null;
        return { text: n.text[other], lang: other, undecided: true };
      }
      return null;
    }).filter(Boolean);
  };

  // Notes that need a decision before exporting in `lang`.
  D.missingTranslations = function (state, lang) {
    var other = lang === 'ar' ? 'en' : 'ar';
    return state.notes.filter(function (n) {
      return !(n.text[lang] || '').trim() && (n.text[other] || '').trim() && !((n.decision || {})[lang]);
    });
  };

  root.MM = root.MM || {};
  root.MM.D = D;
})(typeof window !== 'undefined' ? window : globalThis);
