/*
 * PowerPoint export (PptxGenJS): editable text boxes and tables, native PowerPoint charts,
 * 16:9, fixed margins, paragraph direction per language (RTL + right aligned for Arabic).
 */
(function (root) {
  var B = root.MM.BRAND, U = root.MM.U, I = root.MM.I, D = root.MM.D;
  var X = {};
  var hex = function (c) { return c.replace('#', ''); };

  var canvas = null;
  // pt-sized text measured in px at 96dpi -> inches = px/96
  // Text width in inches. Takes the larger of a canvas measurement and a per-character estimate,
  // because the font on the viewing computer may be wider than the one measured here.
  function widthIn(text, font, pt, bold) {
    var est = 0;
    String(text).split('').forEach(function (ch) {
      est += /[\u0600-\u06ff]/.test(ch) ? 0.56 : /[0-9]/.test(ch) ? 0.56 : /[A-Z]/.test(ch) ? 0.68 : /\s/.test(ch) ? 0.28 : 0.54;
    });
    est = est * pt * (bold ? 1.06 : 1) / 72;
    try {
      canvas = canvas || document.createElement('canvas');
      var ctx = canvas.getContext('2d');
      ctx.font = (bold ? 'bold ' : '') + (pt * 96 / 72) + 'px ' + font;
      return Math.max(est, ctx.measureText(text).width / 96);
    } catch (e) { return est; }
  }
  function linesFor(text, font, pt, bold, boxW) {
    var words = String(text).split(/\s+/), lines = 1, cur = '';
    words.forEach(function (w) {
      var t = cur ? cur + ' ' + w : w;
      if (widthIn(t, font, pt, bold) > boxW * 0.9 && cur) { lines++; cur = w; } else cur = t;
    });
    return String(text).split('\n').length - 1 + lines;
  }
  // Largest size (from the brand size down) that keeps the title within two lines.
  function fitTitle(text, font, size, boxW, maxLines) {
    var s = size;
    while (s > 20 && linesFor(text, font, s, true, boxW) > (maxLines || 2)) s -= 2;
    return s;
  }
  X.fitTitle = fitTitle;

  X.fonts = function (lang, policy) {
    var avail = root.MM.fontAvailability || {};
    var useBrand = policy === 'brand' || (policy !== 'fallback' && (lang === 'ar' ? avail.coHeadline : avail.gotham));
    if (lang === 'ar') return { head: useBrand ? B.fonts.ar.headline : B.fonts.ar.fallbackHeadline, body: B.fonts.ar.body, sizes: B.slide.ar, measure: 'Tahoma, Arial', brand: useBrand };
    return { head: useBrand ? B.fonts.en.headline : B.fonts.en.fallbackHeadline, body: B.fonts.en.body, sizes: B.slide.en, measure: 'Arial', brand: useBrand };
  };

  // Paragraph options for a run of text: direction follows the text itself (an Arabic note inside an English deck stays RTL).
  function para(text, lang, base) {
    var rtl = lang === 'ar';
    return Object.assign({ rtlMode: rtl, align: rtl ? 'right' : 'left', lang: rtl ? 'ar-SA' : 'en-US' }, base || {});
  }

  X.build = function (state, res, lang) {
    var pptx = new root.PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.author = 'Modern Mills';
    pptx.company = 'Modern Mills';
    pptx.title = I.t(lang, 'coverTitle');
    pptx.rtlMode = lang === 'ar';
    var F = X.fonts(lang, state.fontPolicy);
    var W = B.slide.widthIn, H = B.slide.heightIn, M = B.slide.marginIn, CW = W - 2 * M;
    var rtl = lang === 'ar';
    var col = B.role;
    var lineSp = F.sizes.lineSpacing;
    var total = state.deck.slides.length;

    state.deck.slides.forEach(function (sl, idx) {
      var c = D.content(sl, state, res, lang);
      var s = pptx.addSlide();
      s.background = { color: sl.kind === 'title' ? hex(B.c('cream')) : 'FFFFFF' };

      if (sl.kind === 'title') {
        s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: rtl ? 0.18 : 0.18, h: H, fill: { color: hex(B.c('brown')) }, line: { type: 'none' } });
        if (rtl) s.addShape(pptx.ShapeType.rect, { x: W - 0.18, y: 0, w: 0.18, h: H, fill: { color: hex(B.c('brown')) }, line: { type: 'none' } });
        var lw = 2.6, lh = lw * root.MM.ASSETS.logoH / root.MM.ASSETS.logoW;
        s.addImage({ data: root.MM.ASSETS.logo, x: rtl ? W - M - lw : M, y: 0.6, w: lw, h: lh });
        var hs = fitTitle(c.title, F.measure, F.sizes.headline, CW, 3);
        s.addText(c.title, para(c.title, lang, { x: M, y: 2.5, w: CW, h: 2.0, fontFace: F.head, fontSize: hs, bold: true, color: hex(col.title), valign: 'bottom', lineSpacingMultiple: rtl ? 1.2 : 1.0, fit: 'none' }));
        s.addShape(pptx.ShapeType.rect, { x: rtl ? W - M - 1.6 : M, y: 4.7, w: 1.6, h: 0.06, fill: { color: hex(B.c('gold')) }, line: { type: 'none' } });
        s.addText(c.body, para(c.body, lang, { x: M, y: 4.9, w: CW, h: 1.0, fontFace: F.body, fontSize: F.sizes.sub, bold: true, color: hex(col.secondary), valign: 'top', lineSpacingMultiple: lineSp }));
        var fl = D.filtersText(state, res, lang);
        if (fl) s.addText(fl, para(fl, lang, { x: M, y: 6.3, w: CW, h: 0.45, fontFace: F.body, fontSize: F.sizes.footnote, color: hex(col.secondary) }));
        return;
      }

      // Title: brand size, a second line when needed; very long titles step down in size (min 20 pt)
      // and may take a third line. Everything below moves down with it, so nothing overlaps.
      var tSize = fitTitle(c.title, F.measure, F.sizes.heading, CW, 2);
      var tLines = Math.min(3, linesFor(c.title, F.measure, tSize, true, CW));
      var tLineH = tSize * (rtl ? 1.5 : 1.22) / 72;
      var titleH = Math.max(0.62, tLines * tLineH + 0.06);
      s.addText(c.title, para(c.title, lang, { x: M, y: 0.32, w: CW, h: titleH, fontFace: F.head, fontSize: tSize, bold: true, color: hex(col.title), valign: 'top', lineSpacingMultiple: rtl ? 1.2 : 1.0, margin: 0, fit: 'shrink' }));
      var barY = 0.32 + titleH + 0.06;
      s.addShape(pptx.ShapeType.rect, { x: rtl ? W - M - 0.9 : M, y: barY, w: 0.9, h: 0.045, fill: { color: hex(B.c('gold')) }, line: { type: 'none' } });

      var top = barY + 0.2, bottom = H - 0.78;
      var bodyH = 0;
      var bodyText = c.body || '';
      var noteRuns = c.notes;
      if (bodyText) {
        var bl = linesFor(bodyText, F.measure, F.sizes.body, false, CW);
        bodyH = Math.min(1.4, 0.12 + bl * F.sizes.body * lineSp * 1.25 / 72);
        s.addText(bodyText, para(bodyText, lang, { x: M, y: top, w: CW, h: bodyH, fontFace: F.body, fontSize: F.sizes.body, color: hex(col.body), valign: 'top', lineSpacingMultiple: lineSp, margin: 0 }));
        top += bodyH + 0.12;
      }
      var notesH = 0;
      if (noteRuns.length && sl.kind !== 'notes') {
        notesH = Math.min(1.5, 0.2 + noteRuns.reduce(function (a, n) { return a + linesFor(n.text, F.measure, F.sizes.body, false, CW - 0.3); }, 0) * F.sizes.body * lineSp * 1.25 / 72);
      }
      var visBottom = bottom - (notesH ? notesH + 0.12 : 0);
      var v = c.visual;
      if (sl.kind === 'notes') {
        var runs = noteRuns.map(function (n) { return { text: n.text, options: para(n.text, n.lang, { bullet: { code: '25AA' }, breakLine: true, paraSpaceAfter: 6 }) }; });
        if (runs.length) s.addText(runs, { x: M, y: top, w: CW, h: bottom - top, fontFace: F.body, fontSize: F.sizes.body, color: hex(col.body), valign: 'top', lineSpacingMultiple: lineSp });
      } else if (v) addVisual(pptx, s, v, F, lang, { x: M, y: top, w: CW, h: visBottom - top });

      if (notesH) {
        var nr = noteRuns.map(function (n) { return { text: n.text, options: para(n.text, n.lang, { bullet: { code: '25AA' }, breakLine: true }) }; });
        s.addShape(pptx.ShapeType.rect, { x: M, y: visBottom + 0.06, w: CW, h: notesH, fill: { color: hex(B.c('ivory')) }, line: { color: hex(B.c('sand')), width: 0.75 } });
        s.addText(nr, { x: M + 0.12, y: visBottom + 0.08, w: CW - 0.24, h: notesH - 0.04, fontFace: F.body, fontSize: F.sizes.body - 1, color: hex(col.body), valign: 'top', lineSpacingMultiple: lineSp });
      }

      // Footer: italic source line, slide number, logo
      s.addShape(pptx.ShapeType.line, { x: M, y: H - 0.62, w: CW, h: 0, line: { color: hex(B.c('sand')), width: 0.75 } });
      var lw2 = 0.95, lh2 = lw2 * root.MM.ASSETS.logoH / root.MM.ASSETS.logoW;
      s.addImage({ data: root.MM.ASSETS.logo, x: rtl ? M : W - M - lw2, y: H - 0.52, w: lw2, h: lh2 });
      s.addText(c.footnote, para(c.footnote, lang, { x: rtl ? M + lw2 + 0.2 : M + 0.5, y: H - 0.56, w: CW - lw2 - 0.7, h: 0.4, fontFace: F.body, fontSize: F.sizes.footnote, italic: true, color: hex(col.secondary), valign: 'top', margin: 0 }));
      s.addText(String(idx + 1) + ' / ' + total, { x: rtl ? W - M - 0.45 : M, y: H - 0.56, w: 0.45, h: 0.3, fontFace: F.body, fontSize: F.sizes.footnote, color: hex(col.secondary), align: rtl ? 'right' : 'left', margin: 0 });
    });
    return pptx;
  };

  function addVisual(pptx, s, v, F, lang, box) {
    var rtl = lang === 'ar', col = B.role;
    var axisFont = F.body;
    // unit and period next to the chart
    if (v.caption && v.type !== 'list') {
      s.addText(v.caption, para(v.caption, lang, { x: box.x, y: box.y, w: box.w, h: 0.3, fontFace: F.body, fontSize: 10, color: hex(col.secondary), margin: 0 }));
      box = { x: box.x, y: box.y + 0.32, w: box.w, h: box.h - 0.32 };
    }
    if (v.type === 'line') {
      s.addChart(pptx.ChartType.line, [{ name: v.seriesName, labels: v.labels, values: v.values }], {
        x: box.x, y: box.y, w: box.w, h: box.h, chartColors: [hex(B.chartSeries[0])], lineSize: 2.5, lineDataSymbol: v.values.length > 30 ? 'none' : 'circle', lineDataSymbolSize: 6,
        showLegend: false, showValue: v.values.length <= 12, dataLabelPosition: 't', dataLabelFontFace: axisFont, dataLabelFontSize: 10, dataLabelColor: hex(col.title), dataLabelFormatCode: '#,##0',
        catAxisLabelFontFace: axisFont, catAxisLabelFontSize: 10, catAxisLabelColor: hex(col.secondary), valAxisLabelFontFace: axisFont, valAxisLabelFontSize: 10, valAxisLabelColor: hex(col.secondary),
        valAxisLabelFormatCode: '#,##0', valGridLine: { color: hex(B.c('sand')), size: 0.75 }, catGridLine: { style: 'none' }, catAxisLineShow: true, valAxisLineShow: false,
        lang: rtl ? 'ar-SA' : 'en-US'
      });
    } else if (v.type === 'bars') {
      var items = v.items.slice().reverse(); // horizontal bars draw bottom-up
      s.addChart(pptx.ChartType.bar, [{ name: v.seriesName, labels: items.map(function (i) { return i.label; }), values: items.map(function (i) { return i.value || 0; }) }], {
        x: box.x, y: box.y, w: box.w, h: box.h, barDir: 'bar', barGapWidthPct: 45,
        chartColors: items.map(function (i, k) { return k === items.length - 1 ? hex(B.chartSeries[0]) : hex(B.c('brown', 80)); }),
        showLegend: false, showValue: true, dataLabelPosition: 'outEnd', dataLabelFontFace: axisFont, dataLabelFontSize: 10, dataLabelColor: hex(col.title), dataLabelFormatCode: '#,##0',
        catAxisLabelFontFace: axisFont, catAxisLabelFontSize: 10.5, catAxisLabelColor: hex(col.body), valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
        catAxisOrientation: 'minMax', valAxisOrientation: rtl ? 'maxMin' : 'minMax', lang: rtl ? 'ar-SA' : 'en-US'
      });
    } else if (v.type === 'pairs') {
      var it = v.items.slice().reverse();
      s.addChart(pptx.ChartType.bar, [
        { name: v.curLabel, labels: it.map(function (i) { return i.label; }), values: it.map(function (i) { return i.cur || 0; }) },
        { name: v.prevLabel, labels: it.map(function (i) { return i.label; }), values: it.map(function (i) { return i.prev || 0; }) }
      ], {
        x: box.x, y: box.y, w: box.w, h: box.h, barDir: 'bar', barGrouping: 'clustered', barGapWidthPct: 40,
        chartColors: [hex(B.chartSeries[0]), hex(B.chartSeries[1])], showLegend: true, legendPos: 't', legendFontFace: axisFont, legendFontSize: 10.5, legendColor: hex(col.body),
        showValue: true, dataLabelPosition: 'outEnd', dataLabelFontFace: axisFont, dataLabelFontSize: 9.5, dataLabelColor: hex(col.title), dataLabelFormatCode: '#,##0',
        catAxisLabelFontFace: axisFont, catAxisLabelFontSize: 10.5, catAxisLabelColor: hex(col.body), valAxisHidden: true, valGridLine: { style: 'none' },
        valAxisOrientation: rtl ? 'maxMin' : 'minMax', lang: rtl ? 'ar-SA' : 'en-US'
      });
    } else if (v.type === 'table') {
      addTable(s, v, F, lang, box);
    } else if (v.type === 'kpis') {
      var n = v.cards.length, gap = 0.25, cw = (box.w - gap * (n - 1)) / n, ch = Math.min(2.3, box.h);
      v.cards.forEach(function (card, k) {
        var x = rtl ? box.x + box.w - (k + 1) * cw - k * gap : box.x + k * (cw + gap);
        s.addShape(pptx.ShapeType.rect, { x: x, y: box.y + 0.1, w: cw, h: ch, fill: { color: hex(B.c('ivory')) }, line: { color: hex(B.c('sand')), width: 0.75 } });
        s.addShape(pptx.ShapeType.rect, { x: rtl ? x + cw - 0.07 : x, y: box.y + 0.1, w: 0.07, h: ch, fill: { color: hex(k === 0 ? B.c('gold') : B.c('brown', 80)) }, line: { type: 'none' } });
        s.addText(card.label, para(card.label, lang, { x: x + 0.2, y: box.y + 0.22, w: cw - 0.4, h: 0.62, fontFace: F.body, fontSize: 12, bold: true, color: hex(col.secondary), valign: 'top', margin: 0, lineSpacingMultiple: lang === 'ar' ? 1.2 : 1 }));
        var vs = 26; while (vs > 14 && widthIn(card.value, F.measure, vs, true) > cw - 0.4) vs -= 2;
        s.addText(card.value, { x: x + 0.2, y: box.y + 0.9, w: cw - 0.4, h: 0.7, fontFace: F.head, fontSize: vs, bold: true, color: hex(col.title), align: rtl ? 'right' : 'left', rtlMode: rtl, valign: 'middle', margin: 0 });
        s.addText(card.sub, para(card.sub, lang, { x: x + 0.2, y: box.y + 1.65, w: cw - 0.4, h: 0.45, fontFace: F.body, fontSize: 10, color: hex(col.secondary), valign: 'top', margin: 0 }));
      });
    } else if (v.type === 'list') {
      var runs = v.items.map(function (t) { return { text: t, options: para(t, lang, { bullet: { code: '25AA' }, breakLine: true, paraSpaceAfter: 6 }) }; });
      if (runs.length) s.addText(runs, { x: box.x, y: box.y, w: box.w, h: box.h, fontFace: F.body, fontSize: 12, color: hex(col.body), valign: 'top', lineSpacingMultiple: F.sizes.lineSpacing, fit: 'shrink' });
    }
  }

  // Native table; Arabic tables run right to left (first column on the right). Numbers right-aligned.
  function addTable(s, v, F, lang, box) {
    var rtl = lang === 'ar';
    var head = v.header.slice(), rows = v.rows.map(function (r) { return r.slice(); }), numeric = v.numeric.slice();
    var ncol = head.length;
    var firstW = Math.min(4.6, box.w * (ncol > 3 ? 0.34 : 0.5));
    var restW = (box.w - firstW) / (ncol - 1);
    var colW = [firstW]; for (var k = 1; k < ncol; k++) colW.push(restW);
    if (rtl) { head.reverse(); rows.forEach(function (r) { r.reverse(); }); numeric.reverse(); colW.reverse(); }
    var hdr = head.map(function (h) { return { text: h, options: { bold: true, color: 'FFFFFF', fill: { color: hex(B.c('brown')) }, align: rtl ? 'right' : 'left', rtlMode: rtl, fontFace: F.body, fontSize: 11 } }; });
    hdr.forEach(function (h, i) { if (numeric[i]) h.options.align = 'right'; });
    var body = rows.map(function (r, ri) {
      return r.map(function (cell, i) {
        return { text: cell, options: { align: numeric[i] ? 'right' : (rtl ? 'right' : 'left'), rtlMode: rtl && !numeric[i], fontFace: F.body, fontSize: 11, color: hex(B.role.body), fill: { color: ri % 2 ? 'FFFFFF' : hex(B.c('ivory')) } } };
      });
    });
    s.addTable([hdr].concat(body), { x: box.x, y: box.y + 0.05, w: box.w, colW: colW, rowH: 0.36, border: { type: 'solid', pt: 0.5, color: hex(B.c('sand')) }, valign: 'middle', margin: [0.04, 0.08, 0.04, 0.08], autoPage: false });
  }

  X.fileName = function (lang, ext) {
    var d = U.isoDay(Math.floor(Date.now() / 86400000));
    return 'ModernMills_' + (ext === 'pptx' ? 'Deck' : ext === 'xlsx' ? 'Data' : 'Report') + '_' + lang.toUpperCase() + '_' + d + '.' + ext;
  };
  X.download = function (state, res, lang) {
    var pptx = X.build(state, res, lang);
    var name = X.fileName(lang, 'pptx');
    return pptx.writeFile({ fileName: name, compression: true }).then(function () { return name; });
  };
  X.blob = function (state, res, lang) { return X.build(state, res, lang).write({ outputType: 'blob', compression: true }); };

  root.MM = root.MM || {};
  root.MM.X = X;
})(typeof window !== 'undefined' ? window : globalThis);
