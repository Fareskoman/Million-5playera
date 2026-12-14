/*
 * One calculation feeds everything: KPIs, sentences, charts, tables, slides and exports.
 * Rule: a measure is summed once per source row of its own table, whatever the join did.
 */
(function (root) {
  var U = root.MM.U, M = root.MM.M;
  var A = {};
  var CONFLICT = '\u0000conflict';
  var NOMATCH = '\u0000nomatch';
  A.CONFLICT = CONFLICT; A.NOMATCH = NOMATCH;

  // ---------- periods ----------
  A.bucketOf = function (day, gran) {
    if (day == null) return null;
    if (gran === 'day') return day;
    var p = U.ymd(day);
    if (gran === 'month') return p.y * 12 + (p.m - 1);
    if (gran === 'quarter') return p.y * 4 + Math.floor((p.m - 1) / 3);
    return p.y;
  };
  A.bucketStart = function (b, gran) {
    if (gran === 'day') return b;
    if (gran === 'month') return U.dayFromYMD(Math.floor(b / 12), (b % 12) + 1, 1);
    if (gran === 'quarter') return U.dayFromYMD(Math.floor(b / 4), (b % 4) * 3 + 1, 1);
    return U.dayFromYMD(b, 1, 1);
  };
  A.bucketEnd = function (b, gran) { return gran === 'day' ? b : A.bucketStart(b + 1, gran) - 1; };
  A.bucketLabel = function (b, gran, lang) {
    if (gran === 'day') return U.fmtDay(b, lang);
    if (gran === 'month') return U.monthName((b % 12) + 1, lang) + ' ' + Math.floor(b / 12);
    if (gran === 'quarter') return (lang === 'ar' ? 'الربع ' + ((b % 4) + 1) : 'Q' + ((b % 4) + 1)) + ' ' + Math.floor(b / 4);
    return String(b);
  };

  // ---------- value access ----------
  function makeGetter(state) {
    return function (row, f) {
      var i = row.s[f.table];
      if (i == null) return null;
      if (i === -2) return f.numeric ? null : CONFLICT;
      if (i < 0) return f.numeric ? null : NOMATCH;
      var v = state.tablesById[f.table].records[i].v[f.key];
      return v === undefined ? null : v;
    };
  }

  // Sum/avg/... over rows, counting each source record of the measure's table once.
  function aggregate(rows, measure, get, ctx) {
    var f = measure.field, agg = measure.agg;
    if (agg === 'count') {
      var tid = ctx.countTable, seen = {}, n = 0;
      rows.forEach(function (r) { var i = r.s[tid]; if (i == null || i < 0 || seen[i]) return; seen[i] = 1; n++; });
      return { value: n, n: n };
    }
    if (agg === 'distinct') {
      var s2 = {}, c2 = 0;
      rows.forEach(function (r) { var v = get(r, f); if (v == null || v === NOMATCH || v === CONFLICT) return; if (!s2[v]) { s2[v] = 1; c2++; } });
      return { value: c2, n: c2 };
    }
    if (f.isBalance && ctx.dateField && agg === 'sum') return balanceAgg(rows, f, get, ctx);
    var seen3 = {}, sum = 0, cnt = 0, min = null, max = null;
    rows.forEach(function (r) {
      var i = r.s[f.table]; if (i == null || i < 0 || seen3[i]) return;
      seen3[i] = 1;
      var v = get(r, f); if (v == null || typeof v !== 'number') return;
      sum += v; cnt++;
      if (min == null || v < min) min = v; if (max == null || v > max) max = v;
    });
    var value = agg === 'sum' ? sum : agg === 'avg' ? (cnt ? sum / cnt : null) : agg === 'min' ? min : agg === 'max' ? max : sum;
    return { value: cnt || agg === 'sum' ? U.round(value, 9) : null, n: cnt, sum: sum };
  }
  // End-of-period balance: latest value per entity in the window, then summed across entities.
  function balanceAgg(rows, f, get, ctx) {
    var latest = {};
    rows.forEach(function (r) {
      var i = r.s[f.table]; if (i == null || i < 0) return;
      var v = get(r, f), d = get(r, ctx.dateField); if (v == null || d == null || typeof d !== 'number') return;
      var ent = ctx.entityField ? String(get(r, ctx.entityField)) : '_';
      var cur = latest[ent];
      if (!cur || d > cur.d || (d === cur.d && i > cur.i)) latest[ent] = { d: d, v: v, i: i };
    });
    var sum = 0, n = 0; Object.keys(latest).forEach(function (k) { sum += latest[k].v; n++; });
    return { value: U.round(sum, 9), n: n, balance: true };
  }

  // ---------- configuration defaults ----------
  function pick(fields, test) { for (var i = 0; i < fields.length; i++) if (test(fields[i])) return fields[i]; return null; }
  function has(f, c) { return f.concepts.indexOf(c) >= 0; }

  A.defaults = function (fields, base, cfg) {
    cfg = Object.assign({}, cfg || {});
    var userSet = cfg.userSet || {};
    // Settings the user has not chosen follow the data (e.g. a newly linked branch name becomes the dimension).
    if (!userSet.measure) delete cfg.measure;
    if (!userSet.dim) delete cfg.dim;
    if (!userSet.dateField && !cfg.noDate) delete cfg.dateField;
    var byId = {}; fields.forEach(function (f) { byId[f.id] = f; });
    var status = pick(fields, function (f) { return f.role === 'category' && has(f, 'status'); });
    var dates = fields.filter(function (f) { return f.role === 'date'; });
    var openD = pick(dates, function (f) { return has(f, 'open'); }), closeD = pick(dates, function (f) { return has(f, 'close'); });
    var amount = pick(fields, function (f) { return f.role === 'amount' && f.table === base && !f.isBalance; }) || pick(fields, function (f) { return f.role === 'amount'; });
    var domain = status && (closeD || pick(fields, function (f) { return has(f, 'ticket'); })) ? 'tickets' : amount ? 'sales' : 'generic';
    cfg.domain = domain;
    if (!cfg.measure || (cfg.measure.field && !byId[cfg.measure.field])) {
      if (domain === 'sales') cfg.measure = { field: amount.id, agg: 'sum' };
      else { var num = pick(fields, function (f) { return f.numeric; }); cfg.measure = domain === 'generic' && num ? { field: num.id, agg: 'sum' } : { field: null, agg: 'count' }; }
    }
    var mf = cfg.measure.field ? byId[cfg.measure.field] : null;
    if (cfg.noDate) cfg.dateField = null;
    else if (!cfg.dateField || !byId[cfg.dateField]) {
      var d = (mf && pick(dates, function (f) { return f.table === mf.table && !has(f, 'close'); })) || openD || pick(dates, function (f) { return f.table === base && !has(f, 'close'); }) || dates[0];
      cfg.dateField = d ? d.id : null;
    }
    if (cfg.dim === undefined || (cfg.dim && !byId[cfg.dim])) {
      var cats = fields.filter(function (f) { return f.role === 'category'; });
      var dim = domain === 'tickets' ? status
        : pick(cats, function (f) { return has(f, 'branch') && has(f, 'name'); }) || pick(cats, function (f) { return has(f, 'branch'); }) || pick(cats, function (f) { return has(f, 'product'); }) || pick(cats, function (f) { return has(f, 'region'); }) || cats[0];
      cfg.dim = dim ? dim.id : null;
    }
    if (domain === 'tickets') { cfg.openField = openD ? openD.id : null; cfg.closeField = closeD ? closeD.id : null; }
    cfg.gran = cfg.gran || 'auto';
    cfg.filters = cfg.filters || {};
    return cfg;
  };

  // Filterable fields: categories with a manageable number of values, plus currency.
  A.filterFields = function (fields, state, joined) {
    var get = makeGetter(state);
    return fields.filter(function (f) { return f.role === 'category' || f.role === 'currency' || (f.role === 'id' && f.concepts.indexOf('branch') >= 0); }).map(function (f) {
      var counts = {};
      joined.rows.forEach(function (r) { var v = get(r, f); if (v == null) v = ''; counts[v] = (counts[v] || 0) + 1; });
      var vals = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
      return { field: f, values: vals.map(function (v) { return { value: v, count: counts[v] }; }) };
    }).filter(function (x) { return x.values.length >= 2 && x.values.length <= 80; });
  };

  // ---------- main ----------
  A.compute = function (state) {
    var joined = M.buildJoined(state);
    if (!joined.base) return null;
    var fields = M.fieldsOf(state, joined);
    var byId = {}; fields.forEach(function (f) { byId[f.id] = f; });
    var cfg = A.defaults(fields, joined.base, state.analysis);
    state.analysis = cfg;
    var get = makeGetter(state);
    var measure = { field: cfg.measure.field ? byId[cfg.measure.field] : null, agg: cfg.measure.agg };
    var mTable = measure.field ? measure.field.table : joined.base;
    var dateField = cfg.dateField ? byId[cfg.dateField] : null;
    var dimField = cfg.dim ? byId[cfg.dim] : null;
    var currencyField = pick(fields, function (f) { return f.role === 'currency' && f.table === mTable; }) || pick(fields, function (f) { return f.role === 'currency'; });
    var entityKey = state.tablesById[mTable].entityCol;
    var entityField = entityKey ? byId[mTable + '.' + entityKey] : null;
    var ctx = { countTable: measure.field ? mTable : joined.base, dateField: dateField, entityField: entityField };

    // Filters (one pass, every output uses filtered rows)
    var activeFilters = Object.keys(cfg.filters).filter(function (k) { return byId[k] && cfg.filters[k] && cfg.filters[k].length; });
    var dateFrom = cfg.dateFrom != null ? cfg.dateFrom : null, dateTo = cfg.dateTo != null ? cfg.dateTo : null;
    var rows = joined.rows.filter(function (r) {
      for (var i = 0; i < activeFilters.length; i++) {
        var v = get(r, byId[activeFilters[i]]); if (v == null) v = '';
        if (cfg.filters[activeFilters[i]].indexOf(String(v)) < 0) return false;
      }
      if (dateField && (dateFrom != null || dateTo != null)) {
        var d = get(r, dateField);
        if (d == null) return false;
        if (dateFrom != null && d < dateFrom) return false;
        if (dateTo != null && d > dateTo) return false;
      }
      return true;
    });
    var filteredOut = joined.rows.length - rows.length;

    // Currencies are never added together.
    var currencies = [], currencyRows = rows, otherCurrency = null;
    if (currencyField) {
      var cc = {};
      rows.forEach(function (r) { var v = get(r, currencyField); if (v == null || v === NOMATCH || v === CONFLICT) v = ''; cc[v] = (cc[v] || 0) + 1; });
      currencies = Object.keys(cc).sort(function (a, b) { return cc[b] - cc[a]; });
      if (!cfg.currency || currencies.indexOf(cfg.currency) < 0) cfg.currency = currencies[0];
      if (currencies.length > 1) {
        currencyRows = rows.filter(function (r) { var v = get(r, currencyField); if (v == null || v === NOMATCH || v === CONFLICT) v = ''; return v === cfg.currency; });
        otherCurrency = { rows: rows.length - currencyRows.length, list: currencies.filter(function (c) { return c !== cfg.currency; }) };
      }
    }
    var unit = measure.agg === 'count' || measure.agg === 'distinct' ? { kind: 'count' }
      : measure.field.role === 'amount' ? { kind: 'money', code: currencyField ? cfg.currency : (state.currencyLabel || '') }
      : measure.field.role === 'percent' ? { kind: 'percent' } : measure.field.role === 'quantity' ? { kind: 'qty' } : { kind: 'number' };
    var work = currencyRows;

    var result = {
      cfg: cfg, fields: fields, byId: byId, joined: joined, rows: work, allRows: rows, measure: measure, unit: unit,
      dateField: dateField, dimField: dimField, currencyField: currencyField, currencies: currencies, domain: cfg.domain,
      kpis: [], insights: [], exclusions: [], series: null, byDim: null, comparison: null, filtersActive: activeFilters.length + (dateFrom != null || dateTo != null ? 1 : 0)
    };
    var total = aggregate(work, measure, get, ctx);
    result.total = total;

    // Date range of filtered rows
    var minD = null, maxD = null, noDate = 0;
    if (dateField) work.forEach(function (r) { var d = get(r, dateField); if (d == null || typeof d !== 'number') { noDate++; return; } if (minD == null || d < minD) minD = d; if (maxD == null || d > maxD) maxD = d; });
    result.range = minD != null ? { from: minD, to: maxD } : null;

    // ---- KPIs
    result.kpis.push({ id: 'total', label: measure.agg === 'count' ? { code: 'kpiRows', params: {} } : { code: 'kpiTotal', params: { m: fieldP(measure), agg: measure.agg } }, value: total.value, unit: unit, period: result.range,
      method: { code: measure.agg === 'count' ? 'mCount' : measure.field && measure.field.isBalance && dateField ? 'mBalance' : 'mSumOnce', params: { m: fieldP(measure), table: state.tableLabel(mTable), agg: measure.agg } },
      sources: sourcesOf(state, joined, mTable), n: total.n });
    if (currencies.length > 1 && measure.field && measure.field.role === 'amount') {
      result.perCurrency = currencies.map(function (c) {
        var rr = rows.filter(function (r) { var v = get(r, currencyField); if (v == null || v === NOMATCH || v === CONFLICT) v = ''; return v === c; });
        return { code: c, value: aggregate(rr, measure, get, ctx).value };
      });
    }
    if (entityField && measure.field) {
      var dc = aggregate(work, { field: entityField, agg: 'distinct' }, get, ctx).value;
      var recCount = aggregate(work, { field: null, agg: 'count' }, get, { countTable: mTable }).value;
      result.kpis.push({ id: 'entities', label: { code: 'kpiDistinct', params: { f: { t: 'field', id: entityField.id } } }, value: dc, unit: { kind: 'count' }, period: result.range,
        method: { code: 'mDistinct', params: { f: { t: 'field', id: entityField.id }, rows: recCount } }, sources: sourcesOf(state, joined, mTable), n: dc });
      if (measure.agg === 'sum' && !measure.field.isBalance && dc > 0 && measure.field.role === 'amount') {
        result.kpis.push({ id: 'avg', label: { code: 'kpiAvgPer', params: { m: fieldP(measure), f: { t: 'field', id: entityField.id } } }, value: total.value / dc, unit: unit, period: result.range,
          method: { code: 'mAvgPer', params: { total: total.value, n: dc } }, sources: sourcesOf(state, joined, mTable) });
      }
    } else if (measure.field) {
      result.kpis.push({ id: 'rows', label: { code: 'kpiRows', params: { t: state.tableLabel(joined.base) } }, value: aggregate(work, { field: null, agg: 'count' }, get, { countTable: joined.base }).value, unit: { kind: 'count' }, period: result.range,
        method: { code: 'mCount', params: {} }, sources: sourcesOf(state, joined, joined.base) });
    }
    // Ratio KPI from numerator and denominator (never averaging percentages)
    if (cfg.ratio && cfg.ratio.num && cfg.ratio.den && byId[cfg.ratio.num] && byId[cfg.ratio.den]) {
      var nu = aggregate(work, { field: byId[cfg.ratio.num], agg: 'sum' }, get, ctx).value, de = aggregate(work, { field: byId[cfg.ratio.den], agg: 'sum' }, get, ctx).value;
      result.kpis.push({ id: 'ratio', label: { code: 'kpiRatio', params: { a: { t: 'field', id: cfg.ratio.num }, b: { t: 'field', id: cfg.ratio.den } } }, value: de ? nu / de : null, unit: { kind: 'percent' }, period: result.range,
        method: { code: de ? 'mRatio' : 'mRatioZero', params: { num: nu, den: de } }, sources: sourcesOf(state, joined, byId[cfg.ratio.num].table) });
    }
    // Tickets: closing time
    if (cfg.domain === 'tickets' && cfg.openField && cfg.closeField && byId[cfg.openField] && byId[cfg.closeField]) {
      var durs = [], invalid = 0, open = 0;
      var seenT = {};
      work.forEach(function (r) {
        var ti = r.s[byId[cfg.openField].table]; if (ti == null || ti < 0 || seenT[ti]) return; seenT[ti] = 1;
        var o = get(r, byId[cfg.openField]), c = get(r, byId[cfg.closeField]);
        if (c == null) { open++; return; }
        if (o == null || c < o) { invalid++; return; }
        durs.push(c - o);
      });
      durs.sort(function (a, b) { return a - b; });
      var med = durs.length ? (durs.length % 2 ? durs[(durs.length - 1) / 2] : (durs[durs.length / 2 - 1] + durs[durs.length / 2]) / 2) : null;
      var avg = durs.length ? durs.reduce(function (a, b) { return a + b; }, 0) / durs.length : null;
      result.tickets = { closed: durs.length, open: open, invalid: invalid, median: med, avg: avg };
      result.kpis.push({ id: 'closeDays', label: { code: 'kpiCloseDays', params: {} }, value: med, unit: { kind: 'days' }, period: result.range,
        method: { code: 'mCloseDays', params: { closed: durs.length, invalid: invalid, open: open, avg: avg } }, sources: sourcesOf(state, joined, byId[cfg.openField].table) });
    }

    // ---- Time series and comparison
    var gran = cfg.gran;
    if (dateField && result.range) {
      if (gran === 'auto') { var span = maxD - minD; gran = span <= 31 ? 'day' : span <= 1100 ? 'month' : 'quarter'; }
      var groups = {};
      work.forEach(function (r) { var d = get(r, dateField); if (d == null || typeof d !== 'number') return; var b = A.bucketOf(d, gran); (groups[b] = groups[b] || []).push(r); });
      var b0 = A.bucketOf(minD, gran), b1 = A.bucketOf(maxD, gran), pts = [];
      for (var b = b0; b <= b1 && pts.length < 400; b++) {
        var g = groups[b] || [];
        pts.push({ bucket: b, value: g.length ? aggregate(g, measure, get, ctx).value : 0, rows: g.length });
      }
      result.series = { gran: gran, points: pts, unit: unit, noDate: noDate };
      if (gran !== 'day' && pts.length >= 2) result.comparison = comparePeriods(work, measure, get, ctx, dateField, gran, b1, maxD);
    }
    result.gran = gran;

    // ---- By dimension
    if (dimField) {
      var dg = {};
      work.forEach(function (r) { var v = get(r, dimField); if (v == null || v === '') v = ''; (dg[v] = dg[v] || []).push(r); });
      var items = Object.keys(dg).map(function (k) { return { value: k, rows: dg[k], v: aggregate(dg[k], measure, get, ctx).value }; });
      items.sort(function (a, b) { return (b.v || 0) - (a.v || 0); });
      var sumParts = items.reduce(function (s, it) { return s + (it.v || 0); }, 0);
      var overlap = measure.agg === 'sum' && total.value != null && Math.abs(sumParts - total.value) > 1e-6 * Math.max(1, Math.abs(total.value));
      // per-member change between the same two windows
      items.forEach(function (it) {
        if (result.comparison) {
          var w = result.comparison;
          it.cur = aggregate(inRange(it.rows, get, dateField, w.cur.from, w.cur.to), measure, get, ctx).value;
          it.prev = aggregate(inRange(it.rows, get, dateField, w.prev.from, w.prev.to), measure, get, ctx).value;
        }
        it.share = total.value ? (it.v || 0) / total.value : null;
        it.count = it.rows.length;
        delete it.rows;
      });
      result.byDim = { field: dimField, items: items, overlap: overlap, sumParts: sumParts };
    }

    // ---- Exclusions that affect the numbers
    result.exclusions = exclusionsOf(state, joined, result, get, filteredOut, otherCurrency, noDate);
    result.insights = insightsOf(result, state);
    result.profile = profileOf(state, joined, fields, get);
    result.sig = {
      total: U.hash([total.value, unit, result.range]),
      trend: U.hash(result.series ? result.series.points.map(function (p) { return [p.bucket, p.value]; }) : null),
      byDim: U.hash(result.byDim ? result.byDim.items.map(function (i) { return [i.value, i.v]; }) : null),
      comparison: U.hash(result.comparison ? [result.comparison.cur.value, result.comparison.prev.value] : null),
      quality: U.hash(result.exclusions.map(function (e) { return [e.code, e.count]; }))
    };
    return result;
  };

  function fieldP(measure) { return measure.field ? { t: 'field', id: measure.field.id } : { t: 'rows' }; }
  function inRange(rows, get, f, from, to) { return rows.filter(function (r) { var d = get(r, f); return d != null && d >= from && d <= to; }); }

  // Last period vs previous; when the last period is incomplete, compare the same number of days.
  function comparePeriods(rows, measure, get, ctx, dateField, gran, lastB, maxD) {
    var curFrom = A.bucketStart(lastB, gran), curEnd = A.bucketEnd(lastB, gran);
    var prevFrom = A.bucketStart(lastB - 1, gran), prevEnd = A.bucketEnd(lastB - 1, gran);
    var partial = maxD < curEnd;
    var curTo = partial ? maxD : curEnd;
    var days = curTo - curFrom + 1;
    var prevTo = partial ? Math.min(prevFrom + days - 1, prevEnd) : prevEnd;
    var cur = aggregate(inRange(rows, get, dateField, curFrom, curTo), measure, get, ctx).value || 0;
    var prev = aggregate(inRange(rows, get, dateField, prevFrom, prevTo), measure, get, ctx).value || 0;
    return {
      gran: gran, partial: partial, days: days, prevDays: prevTo - prevFrom + 1,
      cur: { bucket: lastB, from: curFrom, to: curTo, value: cur },
      prev: { bucket: lastB - 1, from: prevFrom, to: prevTo, value: prev },
      diff: cur - prev, pct: prev !== 0 ? (cur - prev) / Math.abs(prev) : null
    };
  }

  function sourcesOf(state, joined, tid) {
    var t = state.tablesById[tid];
    var files = t.appended ? t.appended.map(function (id) { var x = state.tablesById[id]; return x.file + ' › ' + x.sheet; }) : [t.file + ' › ' + t.sheet];
    return { files: files, rows: t.records.length, headerRow: t.headerRow };
  }

  function exclusionsOf(state, joined, res, get, filteredOut, otherCurrency, noDate) {
    var out = [];
    var mf = res.measure.field;
    joined.tables.forEach(function (tid) {
      var t = state.tablesById[tid];
      var parts = t.appended ? t.appended.map(function (id) { return state.tablesById[id]; }) : [t];
      parts.forEach(function (p) {
        var label = p.file + ' › ' + p.sheet;
        if (p.issues.totalRows.length) {
          var amt = mf && mf.table === tid ? p.columns.filter(function (c) { return U.normName(c.name) === U.normName(mf.name); })[0] : null;
          var val = amt ? p.issues.totalRows.reduce(function (s, x) { return s + (x.values[amt.key] || 0); }, 0) : null;
          out.push({ code: 'xTotalRows', count: p.issues.totalRows.length, source: label, rows: p.issues.totalRows.map(function (x) { return x.row; }).slice(0, 8), value: val, affects: !!amt });
        }
        if (p.issues.repeatedHeaders.length) out.push({ code: 'xRepeatedHeaders', count: p.issues.repeatedHeaders.length, source: label, rows: p.issues.repeatedHeaders.map(function (x) { return x.row; }).slice(0, 8) });
        p.columns.forEach(function (c) {
          if (c.unreadable && c.unreadable.length) out.push({ code: 'xUnreadable', count: c.unreadable.length, source: label, col: c.name, rows: c.unreadable.map(function (x) { return x.row; }).slice(0, 8), examples: c.unreadable.slice(0, 3).map(function (x) { return x.text; }), affects: !!(mf && U.normName(mf.name) === U.normName(c.name)) });
          if (c.needsDateOrder) out.push({ code: 'xAmbiguousDates', source: label, col: c.name, count: p.records.filter(function (r) { return r.bad[c.key] && r.bad[c.key][0] === '?'; }).length, decision: true, affects: true });
        });
      });
    });
    // Rows without a match in a looked-up table
    state.relations.forEach(function (rel) {
      if (rel.status !== 'accepted' || joined.tables.indexOf(rel.parentTable) < 0 || !rel.check) return;
      if (rel.check.unmatchedCount) {
        var val = null;
        if (mf && mf.table === rel.childTable) {
          val = 0; var seen = {};
          res.rows.forEach(function (r) { if (r.s[rel.parentTable] === -1) { var i = r.s[rel.childTable]; if (i != null && i >= 0 && !seen[i]) { seen[i] = 1; var v = get(r, mf); if (typeof v === 'number') val += v; } } });
        }
        out.push({ code: 'xUnmatched', count: rel.check.unmatchedCount, source: state.tableLabel(rel.childTable), target: state.tableLabel(rel.parentTable), rows: rel.check.unmatched.slice(0, 8).map(function (x) { return x.row; }), keys: rel.check.unmatched.slice(0, 5).map(function (x) { return x.key; }), value: val, kept: true, relId: rel.id });
      }
      if (rel.check.unresolved) out.push({ code: 'xConflicts', count: rel.check.unresolved, source: state.tableLabel(rel.parentTable), keys: rel.check.conflicts.filter(function (c) { return rel.resolutions[c.key] == null; }).map(function (c) { return c.label; }), decision: true, relId: rel.id });
    });
    if (filteredOut) out.push({ code: 'xFiltered', count: filteredOut });
    if (otherCurrency) out.push({ code: 'xOtherCurrency', count: otherCurrency.rows, list: otherCurrency.list, shown: res.cfg.currency });
    if (noDate && res.series) out.push({ code: 'xNoDate', count: noDate, col: res.dateField.name });
    return out;
  }

  // Sentences worth presenting, strongest first. Each carries numbers, period and basis.
  function insightsOf(res, state) {
    var out = [], unitP = res.unit;
    var m = fieldP(res.measure);
    if (res.comparison) {
      var c = res.comparison;
      var rangeP = { t: 'range', from: c.cur.from, to: c.cur.to }, prevP = { t: 'range', from: c.prev.from, to: c.prev.to };
      var code = c.prev.value === 0 ? (c.cur.value === 0 ? 'iFlat' : 'iPrevZero') : c.diff > 0 ? 'iUp' : c.diff < 0 ? 'iDown' : 'iFlat';
      out.push({ id: 'cmp', code: code, weight: c.pct == null ? 50 : 60 + Math.min(40, Math.abs(c.pct) * 100), visual: 'trend',
        params: { m: m, cur: { t: 'num', v: c.cur.value, u: unitP }, prev: { t: 'num', v: c.prev.value, u: unitP }, diff: { t: 'num', v: Math.abs(c.diff), u: unitP }, pct: { t: 'pct', v: c.pct == null ? null : Math.abs(c.pct) }, range: rangeP, prevRange: prevP, days: c.days },
        partial: c.partial });
    } else if (res.series && res.series.points.length >= 2) {
      var pts = res.series.points; var peak = pts.slice().sort(function (a, b) { return b.value - a.value; })[0];
      out.push({ id: 'peak', code: 'iPeak', weight: 40, visual: 'trend', params: { m: m, v: { t: 'num', v: peak.value, u: unitP }, period: { t: 'bucket', b: peak.bucket, g: res.series.gran } } });
    }
    if (res.byDim && res.byDim.items.length >= 2 && res.total.value) {
      var top = res.byDim.items[0];
      out.push({ id: 'top', code: 'iTopShare', weight: 55 + (top.share || 0) * 30, visual: 'byDim',
        params: { m: m, dim: { t: 'field', id: res.dimField.id }, val: { t: 'val', f: res.dimField.id, v: top.value }, v: { t: 'num', v: top.v, u: unitP }, share: { t: 'pct', v: top.share }, total: { t: 'num', v: res.total.value, u: unitP }, range: res.range ? { t: 'range', from: res.range.from, to: res.range.to } : null, n: res.byDim.items.length } });
      if (res.comparison) {
        var movers = res.byDim.items.filter(function (i) { return i.prev != null && i.cur != null && i.prev !== i.cur; }).map(function (i) { return { i: i, d: i.cur - i.prev }; });
        movers.sort(function (a, b) { return a.d - b.d; });
        if (movers.length && movers[0].d < 0) {
          var mv = movers[0].i;
          out.push({ id: 'drop', code: mv.prev ? 'iMemberDown' : 'iMemberDownZero', weight: 50 + Math.min(30, Math.abs(movers[0].d / (mv.prev || 1)) * 30), visual: 'byDimChange',
            params: { val: { t: 'val', f: res.dimField.id, v: mv.value }, dim: { t: 'field', id: res.dimField.id }, diff: { t: 'num', v: Math.abs(movers[0].d), u: unitP }, cur: { t: 'num', v: mv.cur, u: unitP }, prev: { t: 'num', v: mv.prev, u: unitP }, pct: { t: 'pct', v: mv.prev ? Math.abs(movers[0].d / mv.prev) : null }, range: { t: 'range', from: res.comparison.cur.from, to: res.comparison.cur.to }, prevRange: { t: 'range', from: res.comparison.prev.from, to: res.comparison.prev.to } } });
        }
        var ups = movers.filter(function (x) { return x.d > 0; }).sort(function (a, b) { return b.d - a.d; });
        if (ups.length) {
          var u = ups[0].i;
          out.push({ id: 'rise', code: u.prev ? 'iMemberUp' : 'iMemberUpZero', weight: 45, visual: 'byDimChange',
            params: { val: { t: 'val', f: res.dimField.id, v: u.value }, dim: { t: 'field', id: res.dimField.id }, diff: { t: 'num', v: ups[0].d, u: unitP }, cur: { t: 'num', v: u.cur, u: unitP }, prev: { t: 'num', v: u.prev, u: unitP }, pct: { t: 'pct', v: u.prev ? ups[0].d / u.prev : null }, range: { t: 'range', from: res.comparison.cur.from, to: res.comparison.cur.to }, prevRange: { t: 'range', from: res.comparison.prev.from, to: res.comparison.prev.to } } });
        }
      }
    }
    var ent = res.kpis.filter(function (k) { return k.id === 'entities'; })[0];
    if (ent && ent.method.params.rows > ent.value) {
      out.push({ id: 'grain', code: 'iGrain', weight: 30, visual: 'kpis', params: { f: ent.method.params.f, n: ent.value, rows: ent.method.params.rows } });
    }
    if (res.tickets) out.push({ id: 'tickets', code: 'iTickets', weight: 58, visual: 'byDim', params: { med: { t: 'num', v: res.tickets.median, u: { kind: 'days' } }, closed: res.tickets.closed, open: res.tickets.open, invalid: res.tickets.invalid } });
    var unmatched = res.exclusions.filter(function (e) { return e.code === 'xUnmatched' && e.value; })[0];
    if (unmatched) out.push({ id: 'unmatched', code: 'iUnmatched', weight: 35, visual: 'quality', params: { n: unmatched.count, v: { t: 'num', v: unmatched.value, u: unitP }, target: unmatched.target } });
    out.sort(function (a, b) { return b.weight - a.weight; });
    return out;
  }

  // Field profile for files whose purpose is not clear.
  function profileOf(state, joined, fields, get) {
    return fields.map(function (f) {
      var t = state.tablesById[f.table];
      var blank = 0, zero = 0, vals = {}, min = null, max = null, n = 0;
      t.records.forEach(function (r) {
        var v = r.v[f.key];
        if (v == null || v === '') { blank++; return; }
        n++;
        if (v === 0) zero++;
        if (typeof v === 'number') { if (min == null || v < min) min = v; if (max == null || v > max) max = v; }
        vals[v] = (vals[v] || 0) + 1;
      });
      var top = Object.keys(vals).sort(function (a, b) { return vals[b] - vals[a]; }).slice(0, 3).map(function (k) { return { v: k, n: vals[k] }; });
      return { field: f, filled: n, blank: blank, zero: zero, distinct: Object.keys(vals).length, min: min, max: max, top: top, unreadable: (t.columns.filter(function (c) { return c.key === f.key; })[0].unreadable || []).length };
    });
  }

  root.MM = root.MM || {};
  root.MM.A = A;
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
