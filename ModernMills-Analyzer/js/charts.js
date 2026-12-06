/* SVG charts for the app and the PDF report. Colours come from brand.js in the fixed order. */
(function (root) {
  var B = root.MM.BRAND, U = root.MM.U, I = root.MM.I;
  var C = {};
  var esc = U.escapeHtml;

  function niceTicks(min, max, count) {
    if (min === max) { max = min + 1; }
    var span = max - min, step = Math.pow(10, Math.floor(Math.log10(span / count)));
    var err = span / count / step;
    if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    var lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, out = [];
    for (var v = lo; v <= hi + step / 2; v += step) out.push(U.round(v, 9));
    return out;
  }
  function fontFor(lang) { return lang === 'ar' ? B.fonts.uiStackArabic : B.fonts.uiStackLatin; }
  function txt(x, y, s, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" font-size="' + (o.size || 12) + '" fill="' + (o.fill || B.role.secondary) + '"' +
      (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') + (o.weight ? ' font-weight="' + o.weight + '"' : '') + (o.dir ? ' direction="' + o.dir + '" unicode-bidi="plaintext"' : '') + '>' + esc(s) + '</text>';
  }
  function shorten(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  // Line chart for a time trend. opts: {labels, values, unit, lang, width, height, caption}
  C.line = function (o) {
    var W = o.width || 720, H = o.height || 280, lang = o.lang;
    var padL = 64, padR = 28, padT = 24, padB = 42;
    var vals = o.values, n = vals.length;
    if (!n) return '';
    var mn = Math.min(0, Math.min.apply(null, vals)), mx = Math.max.apply(null, vals);
    var ticks = niceTicks(mn, mx, 4), lo = ticks[0], hi = ticks[ticks.length - 1];
    var x = function (i) { return padL + (n === 1 ? (W - padL - padR) / 2 : i * (W - padL - padR) / (n - 1)); };
    var y = function (v) { return padT + (H - padT - padB) * (1 - (v - lo) / (hi - lo || 1)); };
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" style="font-family:' + esc(fontFor(lang)) + '" direction="ltr">';
    ticks.forEach(function (t) {
      s += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(t) + '" y2="' + y(t) + '" stroke="' + B.c('sand') + '" stroke-width="1"/>';
      s += txt(padL - 8, y(t) + 4, U.fmtCompact(t, lang), { anchor: 'end', size: 11 });
    });
    var maxLen = Math.max.apply(null, o.labels.map(function (l) { return Math.min(14, String(l).length); }));
    var fit = Math.max(2, Math.floor((W - padL - padR) / (maxLen * 6.6 + 14)));
    var every = Math.ceil(n / fit);
    o.labels.forEach(function (l, i) { if (i % every === 0 || i === n - 1) s += txt(x(i), H - padB + 18, shorten(l, 14), { anchor: 'middle', size: 11, dir: lang === 'ar' ? 'rtl' : null }); });
    var d = vals.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
    s += '<path d="' + d + '" fill="none" stroke="' + B.chartSeries[0] + '" stroke-width="3" stroke-linejoin="round"/>';
    vals.forEach(function (v, i) { if (n <= 40) s += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="3.5" fill="' + B.chartSeries[0] + '"/>'; });
    // direct labels: last point and peak
    var peak = vals.indexOf(mx);
    [peak, n - 1].filter(function (v, i, a) { return a.indexOf(v) === i; }).forEach(function (i) {
      var lx = Math.min(Math.max(x(i), padL + 30), W - padR - 30);
      s += txt(lx, y(vals[i]) - 10, I.fmtValue(vals[i], o.unit, lang, true), { anchor: 'middle', size: 12, weight: 700, fill: B.role.title, dir: lang === 'ar' ? 'rtl' : null });
    });
    s += '</svg>';
    return s;
  };

  // Horizontal bars: names stay readable. items: [{label, value}] . First bar gold, others brown (10% gold).
  C.bars = function (o) {
    var lang = o.lang, rtl = lang === 'ar';
    var items = o.items, n = items.length;
    if (!n) return '';
    var W = o.width || 720, rowH = 30, padT = 10, H = padT * 2 + n * rowH;
    var labelW = o.labelWidth || 210, valueW = 110;
    var mx = Math.max.apply(null, items.map(function (i) { return Math.abs(i.value || 0); })) || 1;
    var barMax = W - labelW - valueW - 16;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" style="font-family:' + esc(fontFor(lang)) + '">';
    items.forEach(function (it, i) {
      var yy = padT + i * rowH, w = Math.max(2, barMax * Math.abs(it.value || 0) / mx);
      var col = i === 0 && o.highlightFirst !== false ? B.chartSeries[0] : B.c('brown', 80);
      var label = shorten(it.label, 34), val = I.fmtValue(it.value, o.unit, lang, true);
      if (!rtl) {
        s += txt(labelW - 10, yy + 19, label, { anchor: 'end', size: 12, fill: B.role.body });
        s += '<rect x="' + labelW + '" y="' + (yy + 5) + '" width="' + w + '" height="' + (rowH - 10) + '" rx="2" fill="' + col + '"/>';
        s += txt(labelW + w + 8, yy + 19, val, { size: 12, fill: B.role.title, weight: 700 });
      } else {
        s += txt(W - 6, yy + 19, label, { anchor: 'start', size: 12, fill: B.role.body, dir: 'rtl' });
        s += '<rect x="' + (W - labelW - w) + '" y="' + (yy + 5) + '" width="' + w + '" height="' + (rowH - 10) + '" rx="2" fill="' + col + '"/>';
        s += txt(W - labelW - w - 8, yy + 19, val, { anchor: 'start', size: 12, fill: B.role.title, weight: 700, dir: 'rtl' });
      }
    });
    s += '</svg>';
    return s;
  };

  // Current vs previous per member: two bars, Gold (current) then Brown (previous), labelled directly.
  C.pairs = function (o) {
    var lang = o.lang, rtl = lang === 'ar';
    var items = o.items, n = items.length;
    if (!n) return '';
    var W = o.width || 720, rowH = 46, padT = 30, H = padT + n * rowH + 6;
    var labelW = o.labelWidth || 210, valueW = 110, barMax = W - labelW - valueW - 16;
    var mx = Math.max.apply(null, items.map(function (i) { return Math.max(Math.abs(i.cur || 0), Math.abs(i.prev || 0)); })) || 1;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" style="font-family:' + esc(fontFor(lang)) + '">';
    // legend
    var lg = [[B.chartSeries[0], o.curLabel], [B.chartSeries[1], o.prevLabel]];
    lg.forEach(function (l, i) {
      var lx = rtl ? W - 10 - i * 220 : 10 + i * 220;
      s += '<rect x="' + (rtl ? lx - 12 : lx) + '" y="8" width="12" height="12" fill="' + l[0] + '"/>';
      s += txt(rtl ? lx - 18 : lx + 18, 18, l[1], { size: 12, anchor: 'start', fill: B.role.body, dir: rtl ? 'rtl' : null });
    });
    items.forEach(function (it, i) {
      var yy = padT + i * rowH;
      var label = shorten(it.label, 34);
      s += rtl ? txt(W - 6, yy + 24, label, { anchor: 'start', size: 12, fill: B.role.body, dir: 'rtl' }) : txt(labelW - 10, yy + 24, label, { anchor: 'end', size: 12, fill: B.role.body });
      [['cur', 0], ['prev', 1]].forEach(function (p, k) {
        var v = it[p[0]] || 0, w = Math.max(2, barMax * Math.abs(v) / mx), by = yy + 4 + k * 19;
        var x0 = rtl ? W - labelW - w : labelW;
        s += '<rect x="' + x0 + '" y="' + by + '" width="' + w + '" height="16" rx="2" fill="' + B.chartSeries[p[1]] + '"/>';
        var tv = I.fmtValue(v, o.unit, lang, true);
        s += rtl ? txt(x0 - 6, by + 13, tv, { anchor: 'start', size: 11, fill: B.role.title, dir: 'rtl' }) : txt(x0 + w + 6, by + 13, tv, { size: 11, fill: B.role.title });
      });
    });
    s += '</svg>';
    return s;
  };

  root.MM = root.MM || {};
  root.MM.C = C;
})(typeof window !== 'undefined' ? window : globalThis);
